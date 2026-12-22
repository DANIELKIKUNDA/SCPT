import { PREVIEW_APP_ID } from './preview-profile'
import { app, BrowserWindow, Menu, screen, dialog, shell } from 'electron'
import { pathToFileURL } from 'node:url'
import { join } from 'path'
import { logger } from './logging/logger'
import { configureCSP } from './security/csp'
import { configurePermissions } from './security/permissions'
import { registerIpcHandlers } from './ipc/handlers'
import { registerMediaProtocol, registerMediaScheme } from './protocols/media-protocol'

registerMediaScheme()

const WINDOWS_APP_USER_MODEL_ID = PREVIEW_APP_ID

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

async function showVersion(): Promise<void> {
  const folder = app.getPath('userData')
  const { response } = await dialog.showMessageBox({
    type: 'info',
    title: 'SCPT V2 Preview',
    message: 'SCPT V2 Preview · ' + app.getVersion(),
    detail: [
      'Cette préversion conserve son propre catalogue, séparé de SCPT V1.',
      'SCPT cherche les nouvelles versions quand Internet est disponible et télécharge seulement ce qui change. Un bandeau propose ensuite « Mettre à jour ». Vous pouvez aussi lancer la recherche dans Préférences.',
      'Dossier des données de la V2 : ' + folder
    ].join('\n\n'),
    buttons: ['Fermer', 'Ouvrir le dossier des données'],
    defaultId: 0,
    cancelId: 0
  })
  if (response === 1) {
    const error = await shell.openPath(folder)
    if (error) dialog.showErrorBox('Dossier inaccessible', error)
  }
}

function createWindow(): void {
  const { width, height } = screen.getPrimaryDisplay().workAreaSize
  const mainWindow = new BrowserWindow({
    width: Math.min(1280, width),
    height: Math.min(820, height),
    minWidth: Math.min(900, width),
    minHeight: Math.min(540, height),
    title: 'SCPT V2 Preview · ' + app.getVersion(),
    icon: app.isPackaged
      ? join(process.resourcesPath, 'branding', 'scpt-icon.png')
      : join(__dirname, '../../build/icon.png'),
    backgroundColor: '#051222',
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

// Les messages du navigateur intégré (champ à remplir, par exemple) suivent la langue de l’application.
app.commandLine.appendSwitch('lang', 'fr')
app.whenReady().then(() => {
  if (process.platform === 'win32') app.setAppUserModelId(WINDOWS_APP_USER_MODEL_ID)
  logger.info('Electron app ready')
  configureCSP(!app.isPackaged)
  configurePermissions()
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
    { label: 'Aide', submenu: [{ label: 'Premiers pas', click: () => { void dialog.showMessageBox({ type: 'info', title: 'Premiers pas avec SCPT', message: 'Créer votre première vidéo', detail: 'Créez un projet ou ouvrez l’exemple des logarithmes. Ajoutez et organisez les scènes. Utilisez ensuite l’assistant dans l’atelier de production : voix, sous-titres, formats, préparation et export MP4.' }) } }, { label: 'Version et mise à jour', click: () => { void showVersion() } }, { label: 'À propos de SCPT', click: () => { void dialog.showMessageBox({ type: 'info', title: 'À propos de SCPT', message: 'SCPT V2 Preview ' + app.getVersion(), detail: 'Studio de Création Pédagogique et Technique — fonctionne localement.' }) } }] }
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
