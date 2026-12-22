import type { Shape } from '../atelier'

export const ink = '#071827', panel = '#102b43', panel2 = '#19435a', grid = '#2b4d68', sub = '#abc6da', white = '#f4faff'
export const mint = '#58efcf', gold = '#ffbf66', blue = '#6eb9ff', red = '#ff8a7a', violet = '#c7afff'
export interface Box { x: number; y: number; w: number; h: number }

/** Dessin vectoriel commun à tous les visuels. Un texte trop long est réduit pour rester dans son cadre. */
export class Canvas {
  readonly shapes: Shape[] = []
  readonly W: number
  readonly H: number
  alpha = 1
  constructor(readonly portrait: boolean) { this.W = portrait ? 720 : 1280; this.H = portrait ? 1180 : 680 }
  get area(): Box { return { x: 32, y: 112, w: this.W - 64, h: this.H - 112 - 92 } }
  private push(tag: string, props: Shape['props'], content?: string): void {
    this.shapes.push({ tag, props: this.alpha < 1 ? { ...props, opacity: this.alpha } : props, content })
  }
  rect(x: number, y: number, width: number, height: number, fill: string, rx = 10, stroke = 'none', strokeWidth = 2): void { this.push('rect', { x, y, width: Math.max(0, width), height: Math.max(0, height), fill, rx, stroke, strokeWidth }) }
  line(x1: number, y1: number, x2: number, y2: number, stroke = sub, strokeWidth = 3, dash = ''): void { this.push('line', { x1, y1, x2, y2, stroke, strokeWidth, strokeLinecap: 'round', ...(dash ? { strokeDasharray: dash } : {}) }) }
  dot(cx: number, cy: number, r: number, fill: string, stroke = 'none', strokeWidth = 2): void { this.push('circle', { cx, cy, r, fill, stroke, strokeWidth }) }
  oval(cx: number, cy: number, rx: number, ry: number, fill: string, stroke = 'none', strokeWidth = 3): void { this.push('ellipse', { cx, cy, rx, ry, fill, stroke, strokeWidth }) }
  path(d: string, stroke: string, strokeWidth = 4, fill = 'none', dash = ''): void { this.push('path', { d, stroke, strokeWidth, fill, strokeLinecap: 'round', strokeLinejoin: 'round', ...(dash ? { strokeDasharray: dash } : {}) }) }
  poly(points: number[][], fill: string, stroke = 'none', strokeWidth = 3): void { this.push('polygon', { points: points.map(p => p.map(v => Math.round(v * 10) / 10).join(',')).join(' '), fill, stroke, strokeWidth, strokeLinejoin: 'round' }) }
  text(x: number, y: number, content: string, size: number, fill = white, limit = 600, anchor: 'start' | 'middle' | 'end' = 'start', mono = false): void {
    this.push('text', { x, y, fontSize: Math.round(Math.min(size, limit / (Math.max(1, content.length) * (mono ? 0.62 : 0.57))) * 10) / 10, fill, textAnchor: anchor, fontWeight: mono ? 500 : 600, fontFamily: mono ? 'Consolas, monospace' : 'Segoe UI, Arial, sans-serif' }, content.replace(/ {2,}/gu, run => '\u00a0'.repeat(run.length)))
  }
  arrow(x1: number, y1: number, x2: number, y2: number, color = mint, width = 4, dash = ''): void {
    this.line(x1, y1, x2, y2, color, width, dash)
    this.head(x1, y1, x2, y2, color)
  }
  head(x1: number, y1: number, x2: number, y2: number, color: string, size = 16, hollow = false): void {
    const t = Math.atan2(y2 - y1, x2 - x1)
    this.poly([[x2, y2], ...[0.42, -0.42].map(k => [x2 - size * Math.cos(t + k), y2 - size * Math.sin(t + k)])], hollow ? ink : color, color, 3)
  }
  /** Paragraphe coupé entre les mots. Renvoie l’ordonnée suivante. */
  paragraph(x: number, y: number, content: string, size: number, fill: string, width: number, max = 8): number {
    const capacity = Math.max(8, Math.floor(width / (size * 0.53)))
    const lines = wrapText(content, capacity)
    const fit = lines.length > max ? size * max / lines.length : size
    const rows = fit < size ? wrapText(content, Math.floor(width / (fit * 0.53))) : lines
    for (const row of rows) { this.text(x, y, row, fit, fill, width); y += fit * 1.35 }
    return y
  }
  fade(value: number, work: () => void): void { const before = this.alpha; this.alpha = before * Math.max(0, Math.min(1, value)); if (this.alpha > 0.01) work(); this.alpha = before }
}

export function wrapText(content: string, capacity: number): string[] {
  const out: string[] = []
  for (const line of content.split('\n')) {
    let row = ''
    for (const word of line.split(/\s+/u)) {
      if (row && row.length + 1 + word.length > capacity) { out.push(row); row = '' }
      row += (row ? ' ' : '') + word
    }
    out.push(row)
  }
  return out
}
export const ease = (u: number): number => 1 - (1 - Math.max(0, Math.min(1, u))) ** 3
export const fmt = (value: number, digits = 2): string => {
  const rounded = Number(value.toFixed(digits))
  return String(Object.is(rounded, -0) ? 0 : rounded).replace('.', ',').replace('-', '−')
}
export const exact = (value: number, digits = 2): string => (Math.abs(value - Number(value.toFixed(digits))) < 1e-9 ? '' : '≈ ') + fmt(value, digits)

export interface Step { label: string; say: string }
export interface Model {
  title: string
  subject: string
  steps: Step[]
  /** step : étape courante ; u : avancement dans l’étape, de 0 à 1. */
  draw: (c: Canvas, step: number, u: number) => void
}
/** Erreur destinée à l’enseignant. */
export class VisuelError extends Error {}
export const fail = (message: string): never => { throw new VisuelError(message) }
export const rowsOf = (source: string): string[] => source.replace(/\r\n?/gu, '\n').split('\n').map(line => line.trim()).filter(Boolean)
export const afterColon = (line: string): string => line.slice(line.indexOf(':') + 1).trim()
export const num = (text: string): number => Number(text.replace(/[ \u00a0\u202f]/gu, '').replace('−', '-').replace(',', '.'))
