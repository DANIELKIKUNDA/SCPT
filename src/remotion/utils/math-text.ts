/**
 * Écriture mathématique de classe : « (−b ± √Δ) / 2a » devient une vraie fraction, avec une barre horizontale.
 * Le texte saisi ne change pas. Des repères invisibles entourent les parties à dessiner, chacune sans espace,
 * pour que la coupure des lignes ne sépare jamais un numérateur de son dénominateur.
 */
const GAP = '\uE000', OPEN = '\uE001', OVER = '\uE002', CLOSE = '\uE003', ROOT = '\uE004', END = '\uE005'
const marks = /[\uE001-\uE005]/u
export const hasMath = (text: string): boolean => marks.test(text)
/** Texte brut, sans repère. */
export const plainMath = (text: string): string => text.replace(/\uE001([^\uE001-\uE003]*)\uE002([^\uE001-\uE003]*)\uE003/gu, '$1/$2').replace(/\uE004/gu, '√').replace(/[\uE001-\uE005]/gu, '').replace(/\uE000/gu, ' ')

// Un seul signe de lettre : « et/ou » ou « km/h » restent sur la ligne.
const atom = /(?:\d+(?:[.,]\d+)?)?(?:[A-Za-zΔΩθλπα-ω][₀-₉]?[²³⁰-⁹]*)|\d+(?:[.,]\d+)?[²³⁰-⁹]*/uy
const power = /[²³⁰-⁹]+/uy
// « π D² C / 4 » : tout le produit se place au-dessus de la barre.
const product = /(?:(?:[A-ZΔΩθλπα-ω][₀-₉]?[²³⁰-⁹]*|\d+(?:[.,]\d+)?) )+[A-Za-zΔΩθλπα-ω][₀-₉]?[²³⁰-⁹]*(?=\s?\/)/uy
interface Piece { from: number; to: number; body: string }

function group(text: string, at: number): Piece | null {
  if (text[at] !== '(') return null
  let depth = 0
  for (let i = at; i < text.length && i < at + 90; i++) {
    if (text[i] === '(') depth++
    if (text[i] === ')' && --depth === 0) { power.lastIndex = i + 1; const exponent = power.exec(text)?.[0] ?? ''; return { from: at, to: i + 1 + exponent.length, body: exponent ? text.slice(at, i + 1 + exponent.length) : text.slice(at + 1, i) } }
  }
  return null
}
function operand(text: string, at: number): Piece | null {
  if (text[at] === '√') { const inner = group(text, at + 1) ?? operand(text, at + 1); return inner && { from: at, to: inner.to, body: text.slice(at, inner.to) } }
  const grouped = group(text, at)
  if (grouped) return grouped
  atom.lastIndex = at
  const found = atom.exec(text)?.[0]
  return found ? { from: at, to: at + found.length, body: found } : null
}
const inner = (body: string): string => compile(body).replace(/ /gu, GAP)
function compile(text: string): string {
  let out = '', i = 0
  while (i < text.length) {
    const before = text[i - 1] ?? ' ', starts = !/[\p{L}\p{N}_/.,]/u.test(before)
    product.lastIndex = i
    const found = starts ? product.exec(text)?.[0] : undefined
    // « 5 m/s » est une unité, « 60 f / 2 » est un produit divisé par un nombre.
    const chain = found && (!/^\d/u.test(found) || /^\s?\/\s?\d/u.test(text.slice(i + found.length))) ? found : undefined
    const left = chain ? { from: i, to: i + chain.length, body: chain } : starts || text[i] === '√' ? operand(text, i) : null
    if (left && left.to > i) {
      const slash = /^\s?\/\s?/u.exec(text.slice(left.to)), right = slash && operand(text, left.to + slash[0].length)
      if (slash && right) {
        const after = text[right.to] ?? ' ', whole = text.slice(left.from, right.to), prior = text.slice(Math.max(0, i - 12), i)
        // Dates, années scolaires, unités (« 5 m/s ») et mots collés ne sont pas des fractions.
        const date = /^\s*\//u.test(text.slice(right.to)) || /^\d{4}\s?\/\s?\d{4}$/u.test(whole), unit = /^[A-Za-z]\/[A-Za-z][²³]?$/u.test(whole) && /\d\s?$/u.test(prior)
        if (!date && !unit && !/[\p{L}\p{N}_]/u.test(after)) { out += OPEN + inner(left.body) + OVER + inner(right.body) + CLOSE; i = right.to; continue }
      }
      if (text[i] === '√') { const body = text.slice(i + 1, left.to), bare = group(text, i + 1); out += ROOT + inner(bare && bare.to === left.to ? bare.body : body) + END; i = left.to; continue }
      if (text[i] === '(') { out += '('; i++; continue }
      out += text.slice(i, left.to); i = left.to; continue
    }
    out += text[i++]
  }
  return out
}
/** Repère les fractions et les racines d’un texte ordinaire. */
export function markMath(text: string): string {
  if (hasMath(text) || !/[/√]/u.test(text) || text.length > 6000 || /:\/\//u.test(text)) return text
  return compile(text)
}

export type MathNode = { kind: 'text'; value: string } | { kind: 'fraction'; top: MathNode[]; bottom: MathNode[] } | { kind: 'root'; body: MathNode[] }
export function mathNodes(marked: string): MathNode[] {
  let i = 0
  const read = (stops: string): MathNode[] => {
    const list: MathNode[] = []
    let value = ''
    const flush = (): void => { if (value) list.push({ kind: 'text', value }); value = '' }
    while (i < marked.length && !stops.includes(marked[i])) {
      const ch = marked[i++]
      if (ch === OPEN) { flush(); const top = read(OVER); i++; const bottom = read(CLOSE); i++; list.push({ kind: 'fraction', top, bottom }) }
      else if (ch === ROOT) { flush(); const body = read(END); i++; list.push({ kind: 'root', body }) }
      else value += ch === GAP ? ' ' : ch
    }
    flush()
    return list
  }
  return read('')
}

/** Largeur moyenne prudente des lettres, en part de la taille. */
function advance(ch: string): number {
  if (/[ \u00a0]/u.test(ch)) return 0.29
  if (/[.,;:'’|!iljI()[\]]/u.test(ch)) return 0.33
  if (/[₀-₉⁰-⁹²³¹]/u.test(ch)) return 0.42
  if (/[MWmwΩ]/u.test(ch)) return 0.88
  if (/[A-ZÀ-ÖΔ]/u.test(ch)) return 0.69
  if (/[+−=<>±×÷≈≤≥-]/u.test(ch)) return 0.66
  return 0.585
}
export type MathMark = { kind: 'text'; x: number; y: number; size: number; width: number; value: string } | { kind: 'line'; x1: number; y1: number; x2: number; y2: number; width: number } | { kind: 'path'; d: string; width: number }
export interface MathLayout { width: number; up: number; down: number; marks: MathMark[] }
function shift(marks: MathMark[], dx: number, dy: number): MathMark[] {
  return marks.map(m => m.kind === 'text' ? { ...m, x: m.x + dx, y: m.y + dy } : m.kind === 'line' ? { ...m, x1: m.x1 + dx, x2: m.x2 + dx, y1: m.y1 + dy, y2: m.y2 + dy } : { ...m, d: m.d.replace(/(-?[\d.]+) (-?[\d.]+)/gu, (_, a: string, b: string) => `${(+a + dx).toFixed(1)} ${(+b + dy).toFixed(1)}`) })
}
function arrange(nodes: MathNode[], size: number): MathLayout {
  let x = 0, up = size * 0.76, down = size * 0.22
  const marks: MathMark[] = []
  for (const node of nodes) {
    if (node.kind === 'text') { const width = [...node.value].reduce((n, ch) => n + advance(ch), 0) * size; marks.push({ kind: 'text', x, y: 0, size, width, value: node.value }); x += width; continue }
    const stroke = Math.max(1.5, size * 0.06)
    if (node.kind === 'fraction') {
      const small = size * 0.84, top = arrange(node.top, small), bottom = arrange(node.bottom, small), width = Math.max(top.width, bottom.width) + size * 0.3, axis = -size * 0.3, pad = size * 0.12
      const topY = axis - pad - top.down, bottomY = axis + pad + bottom.up
      x += size * 0.08
      marks.push(...shift(top.marks, x + (width - top.width) / 2, topY), ...shift(bottom.marks, x + (width - bottom.width) / 2, bottomY), { kind: 'line', x1: x, y1: axis, x2: x + width, y2: axis, width: stroke })
      up = Math.max(up, -topY + top.up); down = Math.max(down, bottomY + bottom.down); x += width + size * 0.08
    } else {
      const body = arrange(node.body, size), lead = size * 0.5, roof = -body.up - size * 0.1
      marks.push(...shift(body.marks, x + lead, 0), { kind: 'path', width: stroke, d: `M${x.toFixed(1)} ${(-size * 0.28).toFixed(1)} L${(x + size * 0.13).toFixed(1)} ${(-size * 0.36).toFixed(1)} L${(x + size * 0.27).toFixed(1)} ${(body.down * 0.6).toFixed(1)} L${(x + size * 0.43).toFixed(1)} ${roof.toFixed(1)} L${(x + lead + body.width + size * 0.05).toFixed(1)} ${roof.toFixed(1)}` })
      up = Math.max(up, -roof + stroke); down = Math.max(down, body.down); x += lead + body.width + size * 0.1
    }
  }
  return { width: x, up, down, marks }
}
export const layoutMath = (marked: string, size: number): MathLayout => arrange(mathNodes(marked), size)
/** Taille réduite si nécessaire pour tenir dans la largeur, et au besoin dans la hauteur. */
export function fitMath(marked: string, size: number, width: number, height = Infinity): MathLayout & { size: number } {
  const first = layoutMath(marked, size), k = Math.min(1, width / first.width, height / (first.up + first.down))
  return { ...(k < 1 ? layoutMath(marked, size * k) : first), size: size * k }
}

/** Formes SVG d’une formule, ou null si le texte n’a ni fraction ni racine. */
export function mathShapes(text: string, x: number, y: number, size: number, fill: string, width: number, anchor = 'start', height = Infinity): { tag: string; props: Record<string, string | number>; content?: string }[] | null {
  const marked = markMath(text)
  if (!hasMath(marked)) return null
  const m = fitMath(marked, size, width, height), left = x - (anchor === 'middle' ? m.width / 2 : anchor === 'end' ? m.width : 0), stroke = { stroke: fill, strokeLinecap: 'round', strokeLinejoin: 'round' }
  return shift(m.marks, left, y).flatMap((p): { tag: string; props: Record<string, string | number>; content?: string }[] => p.kind === 'text'
    ? p.value.trim() ? [{ tag: 'text', props: { x: p.x, y: p.y, fontSize: p.size, fill, fontWeight: 650, fontFamily: 'Segoe UI, Arial, sans-serif', textLength: p.width, lengthAdjust: 'spacing' }, content: p.value.replace(/ /gu, '\u00a0') }] : []
    : p.kind === 'line' ? [{ tag: 'line', props: { x1: p.x1, y1: p.y1, x2: p.x2, y2: p.y2, strokeWidth: p.width, ...stroke } }] : [{ tag: 'path', props: { d: p.d, fill: 'none', strokeWidth: p.width, ...stroke } }])
}
