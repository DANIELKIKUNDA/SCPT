import { app, BrowserWindow, Menu } from 'electron'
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

function createWindow(): void {
  const mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 1024,
    minHeight: 700,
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
    { label: 'Édition', submenu: [
      { role: 'undo', label: 'Annuler' }, { role: 'redo', label: 'Rétablir' },
      { type: 'separator' }, { role: 'cut', label: 'Couper' }, { role: 'copy', label: 'Copier' },
      { role: 'paste', label: 'Coller' }, { role: 'selectAll', label: 'Tout sélectionner' }
    ] }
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
