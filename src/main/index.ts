import { app, BrowserWindow, Menu, screen, dialog } from 'electron'
import { pathToFileURL } from 'node:url'
import { join } from 'path'
import { logger } from './logging/logger'
import { configureCSP } from './security/csp'
import { registerIpcHandlers } from './ipc/handlers'
import { registerMediaProtocol, registerMediaScheme } from './protocols/media-protocol'

registerMediaScheme()

const WINDOWS_APP_USER_MODEL_ID = 'com.scpt.app'

const rendererFile = join(__dirname, '../renderer/index.html')
function rendererLocation(): string {
  const devUrl = !app.isPackaged && process.env.ELECTRON_RENDERER_URL
  if (devUrl) {
    const url = new URL(devUrl)
    if (url.protocol !== 'http:' || !['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname)) {
      throw new Error('Adresse locale de développement invalide')
    }
    return url.href
  }
  return pathToFileURL(rendererFile).href
}

// The public feed contains version metadata only. No private installer URL or token.
async function checkPersonalUpdate(): Promise<void> {
  const current = app.getVersion()
  const parseVersion = (value: string): number[] | null => {
    const match = /^(\d+)\.(\d+)\.(\d+)(?:-rc\.(\d+))?$/.exec(value)
    return match ? [Number(match[1]), Number(match[2]), Number(match[3]), match[4] ? Number(match[4]) : Number.MAX_SAFE_INTEGER] : null
  }
  try {
    const response = await fetch('https://raw.githubusercontent.com/DANIELKIKUNDA/SCPT/release/phase14-rc/docs/releases/personal-channel.json', { redirect: 'error', signal: AbortSignal.timeout(8000) })
    if (!response.ok) throw new Error('Canal indisponible')
    const raw = await response.text()
    if (raw.length > 2048) throw new Error('Réponse invalide')
    const feed = JSON.parse(raw) as { version?: unknown; channel?: unknown; delivery?: unknown }
    const installed = parseVersion(current)
    const available = typeof feed.version === 'string' ? parseVersion(feed.version) : null
    if (!installed || !available || feed.channel !== 'personal' || feed.delivery !== 'private') throw new Error('Version invalide')
    const index = available.findIndex((value, i) => value !== installed[i])
    const newer = index >= 0 && available[index]! > installed[index]!
    await dialog.showMessageBox({
      type: 'info', title: 'Mises à jour SCPT',
      message: newer ? 'Une nouvelle version est disponible' : 'Votre version est à jour',
      detail: newer ? `Version installée : ${current}\nVersion disponible : ${feed.version}\nRécupérez votre installateur privé par le canal de livraison SCPT. Fermez le logiciel avant de lancer le Setup.` : `Version installée : ${current}\nCanal personnel : ${feed.version}`
    })
  } catch {
    await dialog.showMessageBox({ type: 'info', title: 'Mises à jour SCPT', message: 'Vérification indisponible', detail: 'Vérifiez votre connexion Internet et réessayez. SCPT reste utilisable hors ligne.' })
  }
}

function createWindow(): void {
  const { width, height } = screen.getPrimaryDisplay().workAreaSize
  const mainWindow = new BrowserWindow({
    width: Math.min(1280, width),
    height: Math.min(820, height),
    minWidth: Math.min(900, width),
    minHeight: Math.min(540, height),
    title: 'SCPT — Studio de Création Pédagogique et Technique',
    icon: app.isPackaged
      ? join(process.resourcesPath, 'branding', 'scpt-icon.png')
      : join(__dirname, '../../build/icon.png'),
    show: false,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true
    }
  })

  mainWindow.on('ready-to-show', () => {
    mainWindow.show()
    logger.info('Main window shown')
  })

  mainWindow.webContents.on('before-input-event', (event, input) => {
    if (input.type !== 'keyDown') return
    if ((input.key === 'Escape' && mainWindow.isFullScreen()) || (input.control && input.key === '0')) {
      event.preventDefault()
      mainWindow.setFullScreen(false)
      mainWindow.webContents.setZoomFactor(1)
    }
  })
  mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  mainWindow.webContents.on('will-navigate', (event) => event.preventDefault())
  mainWindow.webContents.on('will-redirect', (event) => event.preventDefault())
  void mainWindow.loadURL(rendererLocation())

  logger.info({ isDev: !app.isPackaged }, 'Window created')
}

app.whenReady().then(() => {
  if (process.platform === 'win32') app.setAppUserModelId(WINDOWS_APP_USER_MODEL_ID)
  logger.info('Electron app ready')
  configureCSP(!app.isPackaged)
  registerMediaProtocol()
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { label: 'Fichier', submenu: [
      { label: 'Nouveau projet', click: () => BrowserWindow.getFocusedWindow()?.webContents.send('scpt:menu-command', 'new-project') },
      { label: 'Mes projets', accelerator: 'CmdOrCtrl+Shift+O', click: (_item, win) => (win instanceof BrowserWindow ? win : BrowserWindow.getFocusedWindow())?.webContents.send('scpt:menu-command', 'projects') },
      { label: 'Sauvegarder le projet', click: () => BrowserWindow.getFocusedWindow()?.webContents.send('scpt:menu-command', 'save') },
      { type: 'separator' }, { role: 'quit', label: 'Quitter SCPT' }
    ] },
    { label: 'Édition', submenu: [
      { role: 'undo', label: 'Annuler' }, { role: 'redo', label: 'Rétablir' },
      { type: 'separator' }, { role: 'cut', label: 'Couper' }, { role: 'copy', label: 'Copier' },
      { role: 'paste', label: 'Coller' }, { role: 'selectAll', label: 'Tout sélectionner' }
    ] },
    { label: 'Affichage', submenu: [{ label: 'Taille normale (Ctrl+0)', accelerator: 'CmdOrCtrl+0', click: () => { const win = BrowserWindow.getFocusedWindow(); win?.setFullScreen(false); win?.webContents.setZoomFactor(1) } }, { role: 'zoomIn', label: 'Zoom avant' }, { role: 'zoomOut', label: 'Zoom arrière' }, { type: 'separator' }, { label: 'Agrandir / restaurer la fenêtre', click: () => { const win = BrowserWindow.getFocusedWindow(); if (win?.isMaximized()) win.unmaximize(); else win?.maximize() } }, { role: 'togglefullscreen', label: 'Plein écran (Échap pour quitter)', accelerator: 'F11' }] },
    { label: 'Aide', submenu: [{ label: 'Premiers pas', click: () => { void dialog.showMessageBox({ type: 'info', title: 'Premiers pas avec SCPT', message: 'Créer votre première vidéo', detail: 'Créez un projet ou ouvrez l’exemple des logarithmes. Ajoutez et organisez les scènes. Utilisez ensuite l’assistant dans l’atelier de production : voix, sous-titres, formats, préparation et export MP4.' }) } }, { label: 'Vérifier les mises à jour', click: () => { void checkPersonalUpdate() } }, { label: 'À propos de SCPT', click: () => { void dialog.showMessageBox({ type: 'info', title: 'À propos de SCPT', message: 'SCPT ' + app.getVersion(), detail: 'Studio de Création Pédagogique et Technique — fonctionne localement.' }) } }] }
  ]))
  registerIpcHandlers((event) => {
    const frame = event.senderFrame
    return Boolean(frame && frame === event.sender.mainFrame &&
      BrowserWindow.fromWebContents(event.sender) && frame.url === rendererLocation())
  })

  createWindow()

  app.on('activate', function () {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  logger.info('All windows closed')
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

app.on('before-quit', () => {
  logger.info('App before-quit')
})

process.on('uncaughtException', (error) => {
  logger.fatal({ err: error }, 'Uncaught exception')
  app.quit()
})

process.on('unhandledRejection', (reason) => {
  logger.fatal({ err: reason }, 'Unhandled rejection')
})
