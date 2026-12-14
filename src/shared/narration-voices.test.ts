// @vitest-environment node
import { createRequire } from 'node:module'
import { describe, expect, it } from 'vitest'
import { isKokoroVoice, kokoroIds, voiceIds } from './narration-voices'

const { profile, pauseSeconds } = createRequire(import.meta.url)('../../resources/kokoro/worker.cjs')
describe('Voix locales', () => {
  it('conserve la prise classique et son débit', () => {
    expect(profile()).toEqual({ sid: 30, speed: 0.94, classic: true })
    expect(pauseSeconds(true, 'Pourquoi ?', true)).toBe(0.18)
  })
  it('réserve trois couples de voix et de débit distincts au moteur', () => {
    expect(voiceIds.filter(isKokoroVoice)).toEqual([...kokoroIds])
    expect(kokoroIds.map(id => [profile(id).sid, profile(id).speed])).toEqual([[30, 0.94], [30, 0.99], [16, 0.99]])
    expect(() => profile('unknown')).toThrow()
  })
  it('laisse davantage de temps après une question ou une scène', () => {
    expect(pauseSeconds(false, 'Observons.', false)).toBe(0.25)
    expect(pauseSeconds(false, 'Observons.', true)).toBe(0.45)
    expect(pauseSeconds(false, 'Combien ? »', false)).toBe(0.65)
  })
})
