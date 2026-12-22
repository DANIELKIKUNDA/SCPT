import { blue, Canvas, ease, exact, fail, fmt, gold, grid, mint, panel, rowsOf, sub, violet, white, type Box, type Model, type Step } from './canvas'

/** Fonction de x écrite comme au tableau : 2x² − 3x + 1, ln(x), log₂(x), √x, |x|, 1/(x−2). Aucune évaluation de code. */
export function compile(source: string): (x: number) => number {
  const superscript = '⁰¹²³⁴⁵⁶⁷⁸⁹', subscript = '₀₁₂₃₄₅₆₇₈₉'
  const s = source.toLowerCase().replace(/−/gu, '-').replace(/[×·]/gu, '*').replace(/÷/gu, '/').replace(/(\d),(\d)/gu, '$1.$2')
    .replace(/⁻/gu, '^-').replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/gu, p => '^' + [...p].map(c => superscript.indexOf(c)).join('')).replace(/\^-\^/gu, '^-')
    .replace(/[₀₁₂₃₄₅₆₇₈₉]+/gu, p => '_' + [...p].map(c => subscript.indexOf(c)).join('')).replace(/√/gu, 'sqrt').replace(/π/gu, 'pi').replace(/\s+/gu, '')
  if (!s || s.length > 120) fail('Expression vide ou trop longue.')
  let i = 0
  type Fn = (x: number) => number
  const eat = (c: string): boolean => { if (s.startsWith(c, i)) { i += c.length; return true } return false }
  const sum = (): Fn => {
    let left = product()
    for (;;) {
      const a = left
      if (eat('+')) { const b = product(); left = x => a(x) + b(x) }
      else if (eat('-')) { const b = product(); left = x => a(x) - b(x) }
      else return left
    }
  }
  const product = (): Fn => {
    let left = unary()
    for (;;) {
      const a = left
      if (eat('*')) { const b = unary(); left = x => a(x) * b(x) }
      else if (eat('/')) { const b = unary(); left = x => a(x) / b(x) }
      else if (i < s.length && /[a-z(|]/u.test(s[i]) && !(s[i] === '|' && inside)) { const b = power(); left = x => a(x) * b(x) }
      else return left
    }
  }
  const unary = (): Fn => { if (eat('-')) { const a = unary(); return x => -a(x) } eat('+'); return power() }
  const power = (): Fn => {
    const base = atom()
    if (!eat('^')) return base
    const exponent = eat('-') ? ((f: Fn): Fn => x => -f(x))(atom()) : atom()
    return x => Math.pow(base(x), exponent(x))
  }
  let inside = false
  const atom = (): Fn => {
    if (eat('(')) { const keep = inside; inside = false; const a = sum(); inside = keep; if (!eat(')')) fail('Parenthèse non fermée.'); return a }
    if (s[i] === '|' && !inside) { i++; inside = true; const a = sum(); inside = false; if (!eat('|')) fail('Valeur absolue non fermée.'); return x => Math.abs(a(x)) }
    const number = /^\d+(?:\.\d+)?/u.exec(s.slice(i))
    if (number) { i += number[0].length; const v = Number(number[0]); return () => v }
    const log = /^log_(\d+)/u.exec(s.slice(i))
    if (log) { i += log[0].length; const base = Math.log(Number(log[1])); const a = atom(); if (!(base > 0)) fail('La base du logarithme doit dépasser 1.'); return x => Math.log(a(x)) / base }
    for (const [name, fn] of [['sqrt', Math.sqrt], ['sin', Math.sin], ['cos', Math.cos], ['tan', Math.tan], ['exp', Math.exp], ['abs', Math.abs], ['log', Math.log10], ['ln', Math.log]] as const) {
      if (eat(name)) { const a = power(); return x => fn(a(x)) }
    }
    if (eat('pi')) return () => Math.PI
    if (eat('x')) return x => x
    if (eat('e')) return () => Math.E
    return fail(`Symbole non reconnu : « ${s.slice(i, i + 6) || 'fin de l’expression'} ».`)
  }
  const result = sum()
  if (i !== s.length) fail(`Symbole non reconnu : « ${s.slice(i, i + 6)} ».`)
  return result
}

export interface Study { zeros: number[]; extrema: { x: number; y: number; max: boolean }[]; low: number; high: number }
export function study(f: (x: number) => number, a: number, b: number): Study {
  const n = 1200, step = (b - a) / n, zeros: number[] = [], extrema: Study['extrema'] = []
  const ys = Array.from({ length: n + 1 }, (_, i) => f(a + i * step))
  const near = (list: number[], x: number): boolean => list.some(v => Math.abs(v - x) < step * 2)
  const tidy = (x: number): number => { const r = Math.round(x * 1000) / 1000; return Math.abs(r - x) < 1e-6 ? r : x }
  for (let i = 0; i <= n; i++) {
    const x = a + i * step, y = ys[i]
    if (!Number.isFinite(y)) continue
    if (Math.abs(y) < 1e-10 && !near(zeros, x)) zeros.push(tidy(x))
    if (i < n && Number.isFinite(ys[i + 1]) && y * ys[i + 1] < 0 && Math.abs(ys[i + 1] - y) < 50) {
      let lo = x, hi = x + step
      for (let k = 0; k < 60; k++) { const mid = (lo + hi) / 2; if (f(lo) * f(mid) <= 0) hi = mid; else lo = mid }
      if (!near(zeros, lo)) zeros.push(tidy(lo))
    }
    if (i > 0 && i < n && [ys[i - 1], ys[i + 1]].every(Number.isFinite)) {
      const sign = y > ys[i - 1] && y >= ys[i + 1] ? 1 : y < ys[i - 1] && y <= ys[i + 1] ? -1 : 0
      if (sign && Math.abs(ys[i + 1] - ys[i - 1]) < 5) {
        let lo = x - step, hi = x + step
        for (let k = 0; k < 80; k++) { const p = lo + (hi - lo) / 3, q = hi - (hi - lo) / 3; if (sign * f(p) < sign * f(q)) lo = p; else hi = q }
        const at = Math.round((lo + hi) / 2 * 1e4) / 1e4
        const value = f(at)
        if (Math.abs(value - y) < 1) {
          extrema.push({ x: at, y: value, max: sign > 0 })
          // Racine double : la courbe touche l’axe sans le traverser.
          if (Math.abs(value) < 1e-7 && !near(zeros, at)) zeros.push(at)
        }
      }
    }
  }
  const finite = ys.filter(Number.isFinite).sort((p, q) => p - q)
  if (finite.length < 20) fail('La fonction n’est pas définie sur cet intervalle.')
  const pick = (q: number): number => finite[Math.floor(q * (finite.length - 1))]
  let low = Math.min(0, finite[0]), high = Math.max(0, finite[finite.length - 1])
  if (high - low > 6 * (pick(0.95) - pick(0.05) + 1)) { low = Math.min(0, pick(0.04)); high = Math.max(0, pick(0.96)) }
  const margin = (high - low || 2) * 0.1
  return { zeros: zeros.sort((p, q) => p - q), extrema, low: low - margin, high: high + margin }
}

function tick(range: number): number {
  const raw = range / 8, power = 10 ** Math.floor(Math.log10(raw))
  return [1, 2, 5, 10].map(k => k * power).find(v => v >= raw)!
}
export function plot(c: Canvas, box: Box, curves: { f: (x: number) => number; color: string }[], a: number, b: number, low: number, high: number, progress: number): { X: (x: number) => number; Y: (y: number) => number } {
  c.rect(box.x, box.y, box.w, box.h, panel, 18)
  const pad = 34, X = (x: number): number => box.x + pad + (x - a) / (b - a) * (box.w - 2 * pad), Y = (y: number): number => box.y + box.h - pad - (y - low) / (high - low) * (box.h - 2 * pad)
  const dx = tick(b - a), dy = tick(high - low), ax = Math.max(a, Math.min(b, 0)), ay = Math.max(low, Math.min(high, 0))
  for (let x = Math.ceil(a / dx) * dx; x <= b + 1e-9; x += dx) { c.line(X(x), Y(low), X(x), Y(high), grid, 1); if (Math.abs(x) > 1e-9) c.text(X(x), Math.min(Y(ay) + 24, box.y + box.h - 8), fmt(x), 17, sub, 60, 'middle') }
  for (let y = Math.ceil(low / dy) * dy; y <= high + 1e-9; y += dy) { c.line(X(a), Y(y), X(b), Y(y), grid, 1); if (Math.abs(y) > 1e-9) c.text(Math.max(X(ax) - 10, box.x + 38), Y(y) + 6, fmt(y), 17, sub, 60, 'end') }
  c.arrow(X(a), Y(ay), X(b) + 14, Y(ay), sub, 2); c.arrow(X(ax), Y(low), X(ax), Y(high) - 14, sub, 2)
  c.text(X(b) + 12, Y(ay) - 14, 'x', 22, white, 30, 'end'); c.text(X(ax) + 14, Y(high) - 2, 'y', 22, white, 30)
  for (const { f, color } of curves) {
    const n = 320, last = Math.max(1, Math.round(n * progress))
    let d = '', open = false, before = NaN, point: number[] | null = null
    for (let i = 0; i <= last; i++) {
      const x = a + i / n * (b - a), y = f(x)
      const visible: boolean = Number.isFinite(y) && y >= low - (high - low) * 0.02 && y <= high + (high - low) * 0.02 && !(open && Math.abs(y - before) > (high - low) * 0.6)
      if (visible) { d += (open ? 'L' : 'M') + X(x).toFixed(1) + ' ' + Y(y).toFixed(1); point = [X(x), Y(y)] }
      open = visible; before = y
    }
    if (d) c.path(d, color, 6)
    if (point && progress < 1) c.dot(point[0], point[1], 9, gold)
  }
  return { X, Y }
}

/** « Courbe : y = x² − 4x + 3 ; x de −1 à 5 » — deux fonctions au plus, une par ligne. */
export function courbe(source: string): Model {
  const lines = rowsOf(source)
  const head = /^(?:courbes?|fonctions?)\s*(?:de la fonction)?\s*:?\s*/iu
  const interval = /(?:;|,|\s)\s*(?:pour\s+)?x\s+(?:de|entre)\s+([−-]?\d+(?:[.,]\d+)?)\s+(?:à|et)\s+([−-]?\d+(?:[.,]\d+)?)\s*\.?$/iu
  let range: [number, number] | null = null
  const names: string[] = []
  for (const line of lines) {
    let text = line.replace(head, '')
    const found = interval.exec(text)
    if (found) { range = [found[1], found[2]].map(v => Number(v.replace('−', '-').replace(',', '.'))) as [number, number]; text = text.slice(0, found.index) }
    for (const part of text.split(';')) { const body = part.trim().replace(/^(?:y|[fgh]\s*\(\s*x\s*\))\s*=\s*/iu, '').replace(/\.$/u, ''); if (body) names.push(body) }
  }
  if (!names.length) fail('Écrivez par exemple : Courbe : y = x² − 4x + 3 ; x de −1 à 5')
  if (names.length > 2) fail('Deux fonctions au maximum.')
  const functions = names.map(compile)
  if (!range) range = /l(?:n|og)|√/iu.test(names.join()) ? [0, 10] : [-5, 5]
  const [a, b] = range
  if (!(b > a) || b - a > 10000) fail('Vérifiez l’intervalle de x.')
  const studies = functions.map(f => study(f, a, b)), first = studies[0]
  const low = Math.min(...studies.map(s => s.low)), high = Math.max(...studies.map(s => s.high))
  const colors = [mint, violet]
  const steps: Step[] = [{ label: 'Tracé', say: `Traçons ${names.length > 1 ? 'les courbes' : 'la courbe'} de y = ${names.join(', puis de y = ')}, pour x compris entre ${fmt(a)} et ${fmt(b)}.` }]
  const actions: ('trace' | 'zeros' | 'sommet' | 'origine')[] = ['trace']
  const list = (values: string[]): string => values.length > 1 ? values.slice(0, -1).join(', ') + ' et ' + values[values.length - 1] : values[0]
  if (names.length === 1) {
    const zeros = first.zeros.slice(0, 4), extremum = first.extrema.slice(0, 2)
    if (zeros.length) { actions.push('zeros'); steps.push({ label: 'Zéros', say: `Elle rencontre l’axe horizontal ${first.zeros.length > 4 ? 'plusieurs fois, notamment ' : ''}en x ${zeros.some(z => exact(z).startsWith('≈')) ? 'environ égal à' : 'égale'} ${list(zeros.map(z => fmt(z)))}. L’image y vaut zéro.` }) }
    if (extremum.length) { actions.push('sommet'); steps.push({ label: extremum.length > 1 ? 'Sommets' : 'Sommet', say: extremum.map(e => `Pour x ${exact(e.x).startsWith('≈') ? 'environ égal à' : 'égale'} ${fmt(e.x)}, la courbe présente un ${e.max ? 'maximum' : 'minimum'} de valeur ${fmt(e.y)}.`).join(' ') }) }
    const zero = functions[0](0)
    if (a <= 0 && b >= 0 && Number.isFinite(zero) && !zeros.includes(0)) { actions.push('origine'); steps.push({ label: 'Ordonnée à l’origine', say: `Quand x vaut zéro, y vaut ${Math.abs(zero - Number(zero.toFixed(2))) < 1e-9 ? '' : 'environ '}${fmt(zero)}.` }) }
    if (steps.length === 1) { actions.push('trace'); steps.push({ label: 'Lecture', say: functions[0](b) > functions[0](a + (b - a) * 0.01) ? 'De gauche à droite, comparez les hauteurs de départ et d’arrivée. Que remarquez-vous ?' : 'Observez comment y évolue quand x augmente. Que remarquez-vous ?' }) }
  } else { actions.push('trace'); steps.push({ label: 'Comparaison', say: 'Comparez les deux courbes. Où se rencontrent-elles, et laquelle est au-dessus de l’autre ?' }) }
  return { title: names.length > 1 ? 'Deux fonctions' : 'y = ' + names[0], subject: 'MATHÉMATIQUES', steps, draw(c, step, u) {
    const { x, y, w, h } = c.area, box = c.portrait ? { x, y, w, h: h * 0.72 } : { x, y, w: w * 0.68, h }
    const { X, Y } = plot(c, box, functions.map((f, i) => ({ f, color: colors[i] })), a, b, low, high, step === 0 ? Math.max(0.02, u) : 1)
    const side = c.portrait ? { x, y: y + h * 0.76, w } : { x: x + w * 0.71, y, w: w * 0.29 }
    names.forEach((name, i) => { c.rect(side.x, side.y + i * 74, side.w, 62, panel, 12); c.rect(side.x, side.y + i * 74, 7, 62, colors[i], 3); c.text(side.x + 22, side.y + 41 + i * 74, 'y = ' + name, 30, colors[i], side.w - 36) })
    let row = side.y + names.length * 74 + 34
    const note = (index: number, texts: string[]): void => { if (step >= index) c.fade(step === index ? ease(u * 4) : 1, () => { for (const t of texts) { c.text(side.x + 4, row, t, 26, step === index ? gold : sub, side.w - 8); row += c.portrait ? 32 : 40 } }) }
    actions.forEach((action, i) => {
      if (step < i) return
      if (action === 'zeros') { first.zeros.slice(0, 4).forEach(z => c.dot(X(z), Y(0), step === i ? 11 : 8, gold, white)); note(i, first.zeros.slice(0, 4).map(z => 'x ' + (exact(z).startsWith('≈') ? '' : '= ') + exact(z))) }
      if (action === 'sommet') { first.extrema.slice(0, 2).forEach(e => { c.line(X(e.x), Y(0), X(e.x), Y(e.y), violet, 2, '7 7'); c.dot(X(e.x), Y(e.y), step === i ? 11 : 8, violet, white) }); note(i, first.extrema.slice(0, 2).map(e => `S (${fmt(e.x)} ; ${fmt(e.y)})`)) }
      if (action === 'origine') { c.dot(X(0), Y(functions[0](0)), step === i ? 11 : 8, blue, white); note(i, ['f(0) ' + (exact(functions[0](0)).startsWith('≈') ? '' : '= ') + exact(functions[0](0))]) }
    })
  } }
}

const gcd = (a: number, b: number): number => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1 }
export function fraction(p: number, q: number): string {
  const g = gcd(p, q) * (q < 0 ? -1 : 1), n = p / g, d = q / g
  return (n < 0 ? '−' : '') + Math.abs(n) + (d === 1 ? '' : '/' + d)
}
/** « Équation : x² − 5x + 6 = 0 », coefficients entiers. */
export function quadratique(source: string): Model {
  const text = rowsOf(source).join(' ').replace(/^(?:résoudre|résolvons|équation(?: du second degré)?)(?:\s+dans\s+ℝ)?\s*(?:l['’]équation)?\s*:?\s*/iu, '').replace(/\.$/u, '').replace(/−/gu, '-').replace(/x\^2/giu, 'x²').replace(/\s+/gu, '')
  const found = /^([+-]?\d*)x²(?:([+-]\d*)x)?([+-]\d+)?=([+-]?\d+)$/iu.exec(text) ?? fail('Écrivez par exemple : Équation : x² − 5x + 6 = 0, avec des coefficients entiers.')
  const coefficient = (v: string | undefined): number => v === undefined ? 0 : v === '' || v === '+' ? 1 : v === '-' ? -1 : Number(v)
  const a = coefficient(found[1]), b = coefficient(found[2]), c0 = Number(found[3] ?? 0) - Number(found[4])
  if (!a || [a, b, c0].some(v => Math.abs(v) > 999)) fail('Coefficients entiers de −999 à 999, avec a différent de zéro.')
  const delta = b * b - 4 * a * c0, root = Math.sqrt(Math.max(0, delta)), whole = Number.isInteger(root)
  const signed = (v: number): string => (v < 0 ? ' − ' : ' + ') + Math.abs(v), par = (v: number): string => v < 0 ? `(${fmt(v)})` : fmt(v)
  const term = (v: number, x: string, lead = false): string => v === 0 ? '' : (lead ? (v < 0 ? '−' : '') : v < 0 ? ' − ' : ' + ') + (Math.abs(v) === 1 && x ? '' : Math.abs(v)) + x
  const equation = term(a, 'x²', true) + term(b, 'x') + term(c0, '') + ' = 0'
  const roots = delta < 0 ? [] : delta === 0 ? [-b / (2 * a)] : [(-b + root) / (2 * a), (-b - root) / (2 * a)]
  const names = delta < 0 ? [] : delta === 0 ? [fraction(-b, 2 * a)] : whole ? [fraction(-b + root, 2 * a), fraction(-b - root, 2 * a)] : roots.map(r => fmt(r))
  const same = delta === 0 || whole ? '=' : '≈', bottom = fmt(2 * a), radical = whole ? String(root) : `√${delta}`
  // Valeurs remplacées dans la formule, puis résultat. Une fraction déjà simple n’est pas répétée.
  const worked = (sign: string, i: number): string => `x${delta === 0 ? '₀' : i ? '₂' : '₁'} = (${b === 0 ? (sign === '−' ? '−' : '') + radical : fmt(-b) + (sign ? ` ${sign} ${radical}` : '')}) / ${2 * a < 0 ? `(${bottom})` : bottom} ${same} ${names[i]}`
  const lines: [string, string][] = [
    [`a = ${fmt(a)}     b = ${fmt(b)}     c = ${fmt(c0)}`, `Repérons les coefficients : a égale ${fmt(a)}, b égale ${fmt(b)} et c égale ${fmt(c0)}.`],
    [`Δ = b² − 4ac = ${par(b)}² − 4 × ${par(a)} × ${par(c0)} = ${fmt(delta)}`, `Calculons le discriminant, b carré moins quatre a c. Delta égale ${fmt(delta)}.`],
    delta < 0 ? ['Δ < 0 : pas de solution réelle', 'Delta est négatif. L’équation n’a pas de solution réelle.']
      : delta === 0 ? ['x₀ = (−b) / 2a', 'Delta est nul. L’équation admet une solution double, égale à moins b sur deux a.']
        : ['(−b ± √Δ) / 2a', 'Delta est positif. Il y a deux solutions réelles distinctes : moins b, plus ou moins racine carrée de delta, le tout divisé par deux a.']
  ]
  if (delta >= 0) lines.push([delta === 0 ? worked('', 0) : worked('+', 0) + '     ' + worked('−', 1), delta === 0 ? `La solution est x égale ${names[0]}.` : `Les solutions sont ${whole ? '' : 'environ '}${names.join(' et ')}.`])
  const ordered = names.map((name, i) => ({ name: same === '≈' ? `(${b === 0 ? (i ? '−' : '') + radical : fmt(-b) + (i ? ' − ' : ' + ') + radical})/${2 * a < 0 ? `(${bottom})` : bottom}` : name, value: roots[i] })).sort((p, q) => p.value - q.value).map(p => p.name)
  lines.push(delta < 0 ? ['S = ∅', 'La parabole ne coupe pas l’axe horizontal. L’ensemble des solutions est vide.'] : [`S = { ${ordered.join(' ; ')} }`, 'Sur le graphique, les solutions sont les points où la parabole rencontre l’axe horizontal.'])
  const labels = ['Coefficients', 'Discriminant', 'Signe de Δ', ...(delta < 0 ? [] : ['Solutions']), 'Conclusion']
  const signs = delta < 0 ? '' : delta === 0 ? 'Δ = 0 : une solution double' : `Δ > 0 : deux solutions${whole ? `, √Δ = ${root}` : ''}`
  const f = (x: number): number => a * x * x + b * x + c0, top = -b / (2 * a), spread = Math.max(3, delta > 0 ? root / Math.abs(2 * a) * 1.7 : 3)
  const s = study(f, top - spread, top + spread)
  void signed
  return { title: equation, subject: 'ÉQUATION DU SECOND DEGRÉ', steps: lines.map(([, say], i) => ({ label: labels[i], say })), draw(c, step, u) {
    const { x, y, w, h } = c.area, left = c.portrait ? w : w * 0.57
    // Les lignes qui portent une fraction sont plus hautes.
    const tall = (i: number): boolean => delta >= 0 && (i === 2 || i === 3 || i === 4 && ordered.some(v => v.includes('/'))), unit = Math.min(1, (c.portrait ? h * 0.56 : h) / lines.reduce((n, _, i) => n + (tall(i) ? 126 : 82), 0))
    let at = y
    lines.forEach(([text], i) => {
      const active = i === step, row = (tall(i) ? 126 : 82) * unit, color = active && i === lines.length - 1 ? gold : white, size = active ? 31 : 28, from = at
      c.rect(x, from, left, row - 9, active ? '#19435a' : i < step ? panel : '#0d2337', 12)
      c.text(x + 18, from + 23, labels[i].toUpperCase(), 15, i <= step ? mint : grid)
      if (i <= step) c.fade(active ? ease(u * 5) : 1, () => {
        const middle = from + 24 + (row - 33) / 2
        if (i === 2 && delta > 0) {
          // Écriture de classe : x₁ et x₂ réunis par une accolade devant la même fraction.
          const fx = x + 34, half = Math.min(27, row * 0.2), axis = middle + 2
          c.text(fx, axis - half + 9, 'x₁', 28, color, 50); c.text(fx, axis + half + 9, 'x₂', 28, color, 50)
          c.path(`M${fx + 44} ${axis - half} L${fx + 72} ${axis} L${fx + 44} ${axis + half}`, color, 3)
          c.text(fx + 84, axis + 10, '=', 30, color, 40)
          const m = c.formula(fx + 114, axis + 10, text, 32, color, left * 0.42, 'start', row - 30)
          c.text(fx + 114 + m.width + 26, axis + 8, signs, 22, sub, Math.max(60, left - (fx - x) - 114 - m.width - 44))
        } else if (i === 2 && delta === 0) {
          const m = c.formula(x + 34, middle + 11, text, 32, color, left * 0.4, 'start', row - 30); c.text(x + 34 + m.width + 30, middle + 9, signs, 22, sub, left - m.width - 90)
        } else c.text(x + 20, middle + 10, text, size, color, left - 40, 'start', false, row - 32)
      })
      at += row
    })
    const used = at - y, box = c.portrait ? { x, y: y + used + 6, w, h: h - used - 6 } : { x: x + w * 0.6, y, w: w * 0.4, h: h - 4 }
    const { X, Y } = plot(c, box, [{ f, color: mint }], top - spread, top + spread, s.low, s.high, step === 0 ? Math.max(0.02, u) : 1)
    if (step >= lines.length - 2) roots.forEach(r => c.dot(X(r), Y(0), 10, gold, white))
  } }
}
