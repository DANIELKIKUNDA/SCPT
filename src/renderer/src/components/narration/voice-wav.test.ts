import { expect, it } from 'vitest'
import { encodeWav, prepareVoice } from './voice-wav'
const rate = 24000
const take = (seconds: number, level: number, hiss: number): Float32Array => Float32Array.from({ length: seconds * rate }, (_, i) => {
  const t = i / rate, talking = t > 1 && t < seconds - 1 && t % 1 < .8
  return (talking ? level * Math.sin(2 * Math.PI * 180 * t) : 0) + hiss * Math.sin(i * 12.9898)
})
it('garde une prise claire, sans les silences du début et de la fin', () => {
  const v = prepareVoice(take(14, .3, .001), rate)
  expect(v.issue).toBe(''); expect(v.seconds).toBeGreaterThan(11); expect(v.seconds).toBeLessThan(13)
  expect(Math.max(...v.samples.slice(0, 200000))).toBeCloseTo(.8, 1)
})
it('explique pourquoi une prise ne convient pas', () => {
  expect(prepareVoice(new Float32Array(rate * 10), rate).issue).toContain('trop faible')
  expect(prepareVoice(take(6, .3, .001), rate).issue).toContain('8 secondes')
  expect(prepareVoice(take(14, .1, .05), rate).issue).toContain('bruit')
  expect(prepareVoice(take(14, 1.4, .001).map(v => Math.max(-1, Math.min(1, v))), rate).issue).toContain('sature')
})
it('écrit un WAV mono de 24 kHz', () => {
  const w = encodeWav(new Float32Array([0, 1, -1])), d = new DataView(w.buffer)
  expect(w.length).toBe(50); expect(d.getUint32(24, true)).toBe(24000); expect(d.getInt16(46, true)).toBe(32767); expect(d.getInt16(48, true)).toBe(-32767)
})
