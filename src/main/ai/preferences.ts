import { existsSync, readFileSync, writeFileSync, mkdirSync, renameSync, rmSync } from 'node:fs'
import { dirname } from 'node:path'
import type { AiPreferences } from '../../shared/types/ai'
import { AiPreferencesSchema } from '../../shared/validation/ai-schema'
const defaults: AiPreferences = { provider: 'gemini', model: '', profile: 'eco' }
export class AiPreferencesStore {
  constructor(private readonly path: string) {}
  get(): AiPreferences {
    try {
      if (!existsSync(this.path)) return { ...defaults }
      return AiPreferencesSchema.parse(JSON.parse(readFileSync(this.path, 'utf8')))
    } catch { return { ...defaults } }
  }
  save(value: unknown): AiPreferences {
    const valid = AiPreferencesSchema.parse(value)
    const tmp = this.path + '.tmp'
    mkdirSync(dirname(this.path), { recursive: true })
    try {
      writeFileSync(tmp, JSON.stringify(valid), { mode: 0o600 })
      renameSync(tmp, this.path)
    } finally { rmSync(tmp, { force: true }) }
    return valid
  }
}
