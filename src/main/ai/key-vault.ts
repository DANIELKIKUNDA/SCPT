import { existsSync, readFileSync, writeFileSync, renameSync, rmSync, mkdirSync } from 'node:fs'
import { dirname } from 'node:path'

// Injectable secure storage allows deterministic tests without Electron.
interface SecureStorage {
  isEncryptionAvailable(): boolean
  getSelectedStorageBackend?: () => string
  encryptString(value: string): Buffer
  decryptString(value: Buffer): string
}
export class AiKeyVault {
  private sessionKey: string | undefined
  constructor(private readonly path: string, private readonly storage: SecureStorage, private readonly platform: NodeJS.Platform = process.platform) {}
  get secure(): boolean {
    try { return this.storage.isEncryptionAvailable() && (this.platform !== 'linux' || this.storage.getSelectedStorageBackend?.() !== 'basic_text') } catch { return false }
  }
  get persisted(): boolean { return existsSync(this.path) }
  get key(): string | undefined {
    if (this.sessionKey) return this.sessionKey
    if (!this.secure || !this.persisted) return undefined
    try { return this.storage.decryptString(readFileSync(this.path)) } catch { return undefined }
  }
  set(key: string, remember: boolean): void {
    if (remember && !this.secure) throw new Error('Secure storage unavailable')
    const temporary = this.path + '.tmp'
    if (remember) {
      mkdirSync(dirname(this.path), { recursive: true })
      try {
        writeFileSync(temporary, this.storage.encryptString(key), { mode: 0o600 })
        renameSync(temporary, this.path)
      } finally { rmSync(temporary, { force: true }) }
    } else rmSync(this.path, { force: true })
    this.sessionKey = key
  }
  clear(): void {
    this.sessionKey = undefined
    rmSync(this.path, { force: true })
    rmSync(this.path + '.tmp', { force: true })
  }
}
