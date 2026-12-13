// @vitest-environment node
import { describe, expect, it, beforeEach, afterEach } from 'vitest'
import { mkdtempSync, rmSync, writeFileSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { AiPreferencesStore } from './preferences'
let dir: string
beforeEach(() => { dir = mkdtempSync(join(tmpdir(), 'scpt-ai-prefs-')) })
afterEach(() => rmSync(dir, { recursive: true, force: true }))
describe('Préférences IA non sensibles', () => {
  it('default économique, conserve uniquement le choix', () => {
    const path = join(dir, 'prefs.json')
    expect(new AiPreferencesStore(path).get()).toEqual({ provider: 'gemini', model: '', profile: 'eco' })
    const choice = { provider: 'ollama', model: 'qwen:1b', profile: 'eco' }
    new AiPreferencesStore(path).save(choice)
    expect(new AiPreferencesStore(path).get()).toEqual(choice)
    expect(JSON.parse(readFileSync(path, 'utf8'))).toEqual(choice)
  })
  it('refuse tout secret, prompt, URL ou modèle non autorisé', () => {
    const store = new AiPreferencesStore(join(dir, 'prefs.json'))
    expect(() => store.save({ provider: 'gemini', model: 'm', profile: 'eco', key: 'private' })).toThrow()
    expect(() => store.save({ provider: 'groq', model: 'https://evil.test', profile: 'eco' })).toThrow()
    expect(() => store.save({ provider: 'openrouter', model: 'org/paid', profile: 'eco' })).toThrow()
  })
  it('revient au manuel sans appel réseau si le fichier est corrompu', () => {
    const path = join(dir, 'prefs.json'); writeFileSync(path, '{oops')
    expect(new AiPreferencesStore(path).get()).toEqual({ provider: 'gemini', model: '', profile: 'eco' })
  })
})
