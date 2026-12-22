import { EventEmitter } from 'node:events'
import { beforeEach, expect, it, vi } from 'vitest'
vi.mock('electron', () => ({ app: { getVersion: () => '1.0.0', isPackaged: false }, BrowserWindow: {} }))
vi.mock('../logging/logger', () => ({ logger: { info: vi.fn(), warn: vi.fn() } }))
vi.mock('electron-updater', async () => { const { EventEmitter: E } = await import('node:events'); return { NsisUpdater: class {}, CancellationToken: class extends E { cancel() { this.emit('cancel') } } } })
import { UpdateController } from './updater'

const MB = 1048576
class Fake extends EventEmitter {
  available = true; size = 12 * MB; fail = false; installed: unknown[] = []; autoDownload = true
  async checkForUpdates() { if (this.fail) throw Error('offline'); return { isUpdateAvailable: this.available, updateInfo: { version: '1.0.1' } } }
  downloadUpdate(token: EventEmitter) { return new Promise((done, reject) => { token.on('cancel', () => reject(Error('cancelled'))); setTimeout(() => { this.emit('download-progress', { total: this.size, percent: 40 }); setTimeout(done, 5) }, 5) }) }
  quitAndInstall(...a: unknown[]) { this.installed = a }
}
let fake: Fake, seen: string[], c: UpdateController
beforeEach(() => { fake = new Fake(); seen = []; c = new UpdateController(fake as never, '1.0.0', s => seen.push(s.phase)) })
const settle = () => new Promise(r => setTimeout(r, 40))

it('télécharge en arrière-plan, puis annonce la version prête', async () => {
  await c.check(); await settle()
  expect(c.value).toMatchObject({ phase: 'prete', next: '1.0.1', megabytes: 12 })
  c.install(); expect(fake.installed).toEqual([true, true])
})
it('ne lance pas un gros téléchargement sans accord', async () => {
  fake.size = 580 * MB
  await c.check(); await settle()
  expect(c.value).toMatchObject({ phase: 'a-demander', megabytes: 580 })
  await c.check(true); await settle()
  expect(c.value.phase).toBe('a-demander')
  void c.download(true); await settle()
  expect(c.value.phase).toBe('prete')
})
it('reste silencieux sans Internet, sauf demande', async () => {
  fake.fail = true
  await c.check(); expect(seen).toEqual([])
  await c.check(true); expect(c.value.phase).toBe('erreur')
})
it('dit quand la version est à jour', async () => { fake.available = false; await c.check(true); expect(c.value).toEqual({ phase: 'a-jour', version: '1.0.0' }) })
