// @vitest-environment node
import { describe, expect, it, beforeEach, afterEach } from 'vitest'
import { mkdtempSync, rmSync, existsSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { AiKeyVault } from './key-vault'
let dir: string
const codec = {
  isEncryptionAvailable: () => true,
  encryptString: (s: string) => Buffer.from(s.split('').reverse().join('')),
  decryptString: (b: Buffer) => b.toString().split('').reverse().join('')
}
beforeEach(() => { dir = mkdtempSync(join(tmpdir(), 'scpt-vault-')) })
afterEach(() => { rmSync(dir, { recursive: true, force: true }) })
describe('Phase 15 — coffre (codec simulé)', () => {
  it('conserve uniquement les octets chiffrés et permet la suppression', () => {
    const path = join(dir, 'ai.enc')
    const vault = new AiKeyVault(path, codec)
    vault.set('personal-secret', true)
    expect(readFileSync(path).toString()).not.toContain('personal-secret')
    expect(new AiKeyVault(path, codec).key).toBe('personal-secret')
    vault.clear()
    expect(existsSync(path)).toBe(false)
    expect(vault.key).toBeUndefined()
  })
  it('ne crée pas de fichier en mode session et retire une ancienne clé', () => {
    const path = join(dir, 'ai.enc')
    const vault = new AiKeyVault(path, codec)
    vault.set('old-secret', true)
    vault.set('new-secret', false)
    expect(existsSync(path)).toBe(false)
    expect(vault.key).toBe('new-secret')
    expect(new AiKeyVault(path, codec).key).toBeUndefined()
  })
  it('autorise la suppression du fichier même si le coffre est devenu indisponible', () => {
    const path = join(dir, 'ai.enc')
    new AiKeyVault(path, codec).set('personal-secret', true)
    const unavailable = new AiKeyVault(path, { ...codec, isEncryptionAvailable: () => false })
    expect(unavailable.persisted).toBe(true)
    expect(unavailable.key).toBeUndefined()
    unavailable.clear()
    expect(existsSync(path)).toBe(false)
  })
  it('refuse un coffre basic_text ou indisponible', () => {
    for (const storage of [{ ...codec, getSelectedStorageBackend: () => 'basic_text' }, { ...codec, isEncryptionAvailable: () => false }]) {
      const path = join(dir, 'ai.enc')
      const vault = new AiKeyVault(path, storage, 'linux')
      expect(() => vault.set('personal-secret', true)).toThrow()
      expect(existsSync(path)).toBe(false)
      vault.set('personal-secret', false)
      expect(vault.key).toBe('personal-secret')
    }
  })
  it('utilise la disponibilité DPAPI sans appeler le sélecteur de backend Linux sur Windows', () => {
    const vault = new AiKeyVault(join(dir, 'ai.enc'), { ...codec, getSelectedStorageBackend: () => { throw new Error('Linux only') } }, 'win32')
    expect(vault.secure).toBe(true)
    vault.set('synthetic-windows-key', true)
    expect(vault.key).toBe('synthetic-windows-key')
  })

})
