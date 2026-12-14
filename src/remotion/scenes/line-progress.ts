export interface Reveal { frame: number; fps: number; durationInFrames: number }

export function lineProgress({ frame, fps, durationInFrames }: Reveal, index: number, count: number, ms: number): number {
  if (durationInFrames < 8) return 1
  const end = Math.floor(durationInFrames * 0.45)
  const rise = Math.max(1, Math.min(Math.round(ms * fps / 1000), end / count))
  const start = index * Math.min(1.4 * fps, (end - rise) / Math.max(1, count - 1))
  return 1 - (1 - Math.min(1, Math.max(0, (frame - start) / rise))) ** 3
}
