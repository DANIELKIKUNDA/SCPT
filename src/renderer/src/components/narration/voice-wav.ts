export interface VoiceCheck { samples: Float32Array; seconds: number; issue: string }
/** Coupe les silences du début et de la fin, règle le niveau et signale une prise inutilisable. */
export function prepareVoice(input: Float32Array, rate: number): VoiceCheck {
  const size = Math.round(rate * 0.02), levels: number[] = []
  let clipped = 0
  for (let i = 0; i + size <= input.length; i += size) { let sum = 0; for (let k = i; k < i + size; k++) { sum += input[k] ** 2; if (Math.abs(input[k]) > 0.985) clipped++ } levels.push(Math.sqrt(sum / size)) }
  const sorted = [...levels].sort((a, b) => a - b), noise = sorted[Math.floor(sorted.length * 0.08)] ?? 0, loud = sorted[Math.floor(sorted.length * 0.9)] ?? 0
  const threshold = Math.max(loud * 0.12, noise * 1.5), first = levels.findIndex(v => v > threshold), last = levels.length - 1 - [...levels].reverse().findIndex(v => v > threshold)
  const empty = { samples: new Float32Array(0), seconds: 0 }
  if (first < 0 || loud < 0.006) return { ...empty, issue: 'La voix est trop faible. Approchez-vous du micro.' }
  const samples = input.slice(Math.max(0, (first - 8) * size), Math.min(input.length, (last + 10) * size)), seconds = samples.length / rate
  let peak = 0
  for (const v of samples) peak = Math.max(peak, Math.abs(v))
  for (let i = 0; i < samples.length; i++) samples[i] *= 0.8 / peak
  const issue = seconds < 8 ? 'Continuez un peu : il faut au moins 8 secondes de voix.' : clipped > input.length * 0.002 ? 'Le son sature. Éloignez-vous un peu du micro et recommencez.' : loud / Math.max(noise, 1e-6) < 5 ? 'Il y a trop de bruit autour de vous. Cherchez un endroit calme et recommencez.' : ''
  return { samples, seconds, issue }
}
export function encodeWav(samples: Float32Array, rate = 24000): Uint8Array {
  const bytes = new Uint8Array(44 + samples.length * 2), view = new DataView(bytes.buffer), write = (at: number, s: string): void => { for (let i = 0; i < s.length; i++) bytes[at + i] = s.charCodeAt(i) }
  write(0, 'RIFF'); view.setUint32(4, bytes.length - 8, true); write(8, 'WAVEfmt '); view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true)
  view.setUint32(24, rate, true); view.setUint32(28, rate * 2, true); view.setUint16(32, 2, true); view.setUint16(34, 16, true); write(36, 'data'); view.setUint32(40, samples.length * 2, true)
  samples.forEach((v, i) => view.setInt16(44 + i * 2, Math.round(Math.max(-1, Math.min(1, v)) * 32767), true))
  return bytes
}
