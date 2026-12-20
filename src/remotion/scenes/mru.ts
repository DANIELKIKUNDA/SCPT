export interface Motion {
  origin: number
  kmh: number
  seconds: number
}

export function motion(origin: number, kmh: number, seconds: number): Motion | null {
  if (![origin, kmh, seconds].every(Number.isFinite)) return null
  if (Math.abs(origin) > 10000 || Math.abs(kmh) > 360 || seconds < 1 || seconds > 300) return null
  if (![origin, kmh, seconds].every(n => Number.isInteger(n * 10))) return null
  return { origin, kmh, seconds }
}

export function encodeMotion(m: Motion): string {
  return 'MRU · ' + m.origin + ' m · ' + m.kmh + ' km/h · ' + m.seconds + ' s'
}

export function readMotion(text?: string | null): Motion | null {
  const parts = /^MRU · (-?\d+(?:\.\d)?) m · (-?\d+(?:\.\d)?) km\/h · (\d+(?:\.\d)?) s$/u.exec(text ?? '')
  return parts ? motion(Number(parts[1]), Number(parts[2]), Number(parts[3])) : null
}

export function sample(m: Motion, fraction: number) {
  const progress = Math.min(1, Math.max(0, fraction))
  const t = progress * m.seconds
  const velocity = m.kmh / 3.6
  const x = m.origin + velocity * t
  const end = m.origin + velocity * m.seconds
  const min = Math.min(m.origin, end)
  const span = Math.abs(end - m.origin)
  const relative = (value: number) => span ? (value - min) / span : 0.5
  return { t, velocity, x, end, distance: Math.abs(velocity * t),
    position: relative(x), initial: relative(m.origin), progress }
}

export function fmt(n: number) {
  return String(Number(n.toFixed(2))).replace('.', ',')
}
