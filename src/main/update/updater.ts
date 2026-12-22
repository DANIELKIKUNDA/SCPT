import { app, BrowserWindow, type IpcMain } from 'electron'
import { CancellationToken, NsisUpdater, type AppUpdater } from 'electron-updater'
import { IPC_CHANNELS } from '../../shared/ipc/channels'
import { ipcFailure, ipcSuccess } from '../../shared/types/ipc'
import type { UpdateState } from '../../shared/types/update'
import { logger } from '../logging/logger'

/** Au-delà, l’enseignant décide : une connexion mobile coûte cher. */
export const askAboveBytes = 90 * 1024 * 1024
const HOURS = 4 * 60 * 60 * 1000
const megabytes = (bytes: number): number => Math.max(1, Math.round(bytes / 1048576))

/**
 * Mise à jour comme dans EduSync : la nouvelle version se télécharge pendant le travail, puis un bandeau propose de l’appliquer.
 * Seuls les blocs qui changent sont téléchargés. Si ce calcul est impossible, le téléchargement complet attend un accord.
 */
export class UpdateController {
  private state: UpdateState
  private accepted = false
  private token: CancellationToken | null = null
  private next = ''
  private total = 0
  private lastCheck = 0
  constructor(private readonly updater: AppUpdater, private readonly current: string, private readonly notify: (state: UpdateState) => void) {
    this.state = { phase: 'a-jour', version: current }
    updater.autoDownload = false
    updater.autoInstallOnAppQuit = true
    updater.allowPrerelease = true
    updater.allowDowngrade = false
    updater.on('download-progress', progress => {
      this.total = progress.total
      if (!this.accepted && progress.total > askAboveBytes) { this.token?.cancel(); this.set({ phase: 'a-demander', version: current, next: this.next, megabytes: megabytes(progress.total) }); return }
      this.set({ phase: 'telechargement', version: current, next: this.next, percent: Math.round(progress.percent), megabytes: megabytes(progress.total) })
    })
    updater.on('error', error => logger.warn({ err: error }, 'Update error'))
  }
  get value(): UpdateState { return this.state }
  private set(state: UpdateState): void { this.state = state; this.notify(state) }

  async check(asked = false): Promise<UpdateState> {
    if (['recherche', 'telechargement', 'prete'].includes(this.state.phase) || (!asked && Date.now() - this.lastCheck < 60_000)) return this.state
    this.lastCheck = Date.now()
    const waiting = this.state.phase === 'a-demander' ? this.state : null
    if (asked) this.set({ phase: 'recherche', version: this.current })
    try {
      const result = await this.updater.checkForUpdates()
      if (!result?.isUpdateAvailable) this.set({ phase: 'a-jour', version: this.current })
      else if (waiting?.next === result.updateInfo.version) this.set(waiting)
      else { this.next = result.updateInfo.version; void this.download() }
    } catch (error) {
      logger.info({ err: error }, 'Update check unavailable')
      // Sans Internet, SCPT reste pleinement utilisable : rien n’est affiché sauf si l’enseignant a demandé.
      if (asked) this.set({ phase: 'erreur', version: this.current, message: 'Vérification impossible. Contrôlez Internet, puis recommencez.' })
    }
    return this.state
  }
  async download(accepted = false): Promise<void> {
    if (this.state.phase === 'telechargement' || this.state.phase === 'prete' || !this.next) return
    this.accepted = accepted
    this.token = new CancellationToken()
    this.set({ phase: 'telechargement', version: this.current, next: this.next, percent: 0, megabytes: 1 })
    try {
      await this.updater.downloadUpdate(this.token)
      this.set({ phase: 'prete', version: this.current, next: this.next, megabytes: megabytes(this.total) })
    } catch (error) {
      if (this.state.phase as string === 'a-demander') return
      logger.warn({ err: error }, 'Update download failed')
      this.set({ phase: 'erreur', version: this.current, message: 'Téléchargement interrompu. Il reprendra à la prochaine ouverture.' })
    } finally { this.token = null }
  }
  /** Appelé après la fermeture propre des projets. */
  install(): void { this.updater.quitAndInstall(true, true) }
}

let restart = false
let controller: UpdateController | null = null
/** Vrai si l’application doit s’installer puis se rouvrir après la fermeture propre. */
export function finishUpdate(): boolean {
  if (!restart || !controller) return false
  controller.install()
  return true
}
export function registerUpdateHandlers(handle: IpcMain['handle'], busy: () => boolean): void {
  const version = app.getVersion()
  if (app.isPackaged && process.platform === 'win32') {
    controller = new UpdateController(new NsisUpdater(), version, state => { for (const win of BrowserWindow.getAllWindows()) win.webContents.send('scpt:update', state) })
    const quick = process.env.SCPT_UPDATE_TEST === '1' ? 1500 : 20_000
    setTimeout(() => void controller?.check(), quick).unref()
    setInterval(() => void controller?.check(), HOURS).unref()
  }
  const value = (): UpdateState => controller?.value ?? { phase: 'indisponible', version }
  handle(IPC_CHANNELS.UPDATE_GET, () => ipcSuccess(value()))
  handle(IPC_CHANNELS.UPDATE_CHECK, async () => ipcSuccess(controller ? await controller.check(true) : value()))
  handle(IPC_CHANNELS.UPDATE_DOWNLOAD, () => { void controller?.download(true); return ipcSuccess(value()) })
  handle(IPC_CHANNELS.UPDATE_INSTALL, () => {
    if (value().phase !== 'prete') return ipcFailure('UPDATE_NOT_READY', 'La mise à jour n’est pas encore téléchargée.')
    if (busy()) return ipcFailure('UPDATE_BUSY', 'Une voix ou une vidéo est en préparation. Attendez la fin, ou fermez SCPT plus tard : la mise à jour se fera à la fermeture.')
    restart = true
    app.quit()
    return ipcSuccess(value())
  })
}
