import { describe, expect, it } from 'vitest'
import { DEFAULT_PREVIEW_DECLINATION, metricsForDeclination, safeZoneForFormat } from '../declination-layout'
import { bodySize, formulaSize } from '../fit-text'

const wide = DEFAULT_PREVIEW_DECLINATION
const tall = { ...wide, format: 'VERTICAL_9_16' as const, resolution: { width: 1080, height: 1920 }, safeZone: safeZoneForFormat('VERTICAL_9_16') }
describe('Taille du texte dans la vidéo', () => {
  it.each([['horizontale', wide], ['verticale', tall]])('agrandit un texte court en vidéo %s et garde la taille des textes longs', (_name, format) => {
    const metrics = metricsForDeclination(format)
    expect(bodySize('log₂(32) = 5\nlog₃(81) = 4', metrics, format)).toBeGreaterThan(metrics.bodyFontSize * 1.6)
    expect(bodySize('mot '.repeat(400), metrics, format)).toBe(metrics.bodyFontSize)
    expect(bodySize(null, metrics, format)).toBe(metrics.bodyFontSize)
  })
  it('diminue la taille quand le texte s’allonge', () => {
    const metrics = metricsForDeclination(wide)
    const sizes = [10, 40, 80, 120, 200].map(n => bodySize('mot '.repeat(n), metrics, wide))
    expect([...sizes].sort((a, b) => b - a)).toEqual(sizes)
  })
  it('agrandit une formule courte et réduit une formule longue', () => {
    const metrics = metricsForDeclination(wide)
    expect(formulaSize('x^2', metrics)).toBeGreaterThan(80)
    expect(formulaSize('a+'.repeat(60) + 'b', metrics)).toBe(30)
  })
})
