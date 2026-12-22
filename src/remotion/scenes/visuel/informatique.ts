import { afterColon, blue, Canvas, ease, fail, fmt, gold, grid, ink, mint, num, panel, panel2, red, rowsOf, sub, violet, white, wrapText, type Box, type Model, type Step } from './canvas'

type Cell = string
const numeric = (v: string): boolean => /^[−-]?\d+(?:[.,]\d+)?$/u.test(v.trim())
const list = (v: string[]): string => v.length > 1 ? v.slice(0, -1).join(', ') + ' et ' + v[v.length - 1] : v[0] ?? ''

/** Tableau avec lignes et colonnes mises en valeur. Taille de texte commune à toutes les cellules. */
function table(c: Canvas, box: Box, header: Cell[], rows: Cell[][], style: { row?: (i: number) => 'on' | 'off' | 'now' | undefined; col?: (j: number) => boolean; name?: string; cell?: (i: number, j: number) => string | undefined } = {}): void {
  const top = style.name ? 38 : 0, height = Math.min(52, (box.h - top) / (rows.length + 1))
  const weights = header.map((h, j) => Math.max(4, h.length, ...rows.map(r => (r[j] ?? '').length))), total = weights.reduce((s, v) => s + v, 0)
  const size = Math.min(24, height * 0.5, box.w / (total * 0.62 + header.length * 1.2))
  if (style.name) c.text(box.x + 4, box.y + 26, style.name, 24, mint, box.w)
  let x = box.x
  header.forEach((h, j) => {
    const w = box.w * weights[j] / total, dim = style.col && !style.col(j)
    c.rect(x + 1, box.y + top, w - 2, height - 3, dim ? '#0f2a40' : '#1d5567', 5); c.text(x + 10, box.y + top + height * 0.64, h, size, dim ? grid : white, w - 16)
    rows.forEach((row, i) => {
      const state = style.row?.(i), y = box.y + top + (i + 1) * height
      c.fade(state === 'off' ? 0.28 : 1, () => {
        c.rect(x + 1, y, w - 2, height - 3, state === 'now' ? '#5b4a26' : state === 'on' ? '#17504f' : panel, 5)
        c.text(x + 10, y + height * 0.62, row[j] ?? '', size, style.cell?.(i, j) ?? (dim ? grid : white), w - 16)
      })
    })
    x += w
  })
}

interface Query { columns: string[]; where: { column: string; op: string; value: string }[]; order?: { column: string; down: boolean }; count: boolean; group?: { fn: string; column: string } }
/** « Table Eleves : Id, Nom, Note », une ligne par enregistrement, puis « Requête : SELECT … ». */
export function sql(source: string): Model {
  const lines = rowsOf(source), at = lines.findIndex(l => /^(?:requête|sql)\s*:|^select\b/iu.test(l))
  const head = /^table\s+([\p{L}_][\p{L}\p{N}_]*)\s*[:(]\s*(.+?)\)?$/iu.exec(lines[0] ?? '') ?? fail('Première ligne attendue : Table Eleves : Id, Nom, Note')
  if (at < 0) fail('Ajoutez une ligne : Requête : SELECT Nom FROM ' + head[1])
  const split = (v: string): string[] => v.split(/\s*[|;,]\s*/u).map(s => s.trim())
  const header = split(head[2]), rows = lines.slice(1, at).map(split)
  if (header.length > 6 || !rows.length || rows.length > 8) fail('Un tableau de 6 colonnes et 1 à 8 lignes au maximum.')
  const bad = rows.findIndex(r => r.length !== header.length)
  if (bad >= 0) fail(`La ligne ${bad + 1} doit contenir ${header.length} valeurs.`)
  const query = lines.slice(at).join(' ').replace(/^(?:requête|sql)\s*:\s*/iu, '').replace(/;$/u, '').trim()
  const parsed = /^select\s+(.+?)\s+from\s+([\p{L}\p{N}_]+)(?:\s+where\s+(.+?))?(?:\s+order\s+by\s+([\p{L}\p{N}_]+)(?:\s+(asc|desc))?)?$/iu.exec(query) ?? fail('Requête prise en charge : SELECT … FROM … WHERE … ORDER BY …')
  if (parsed[2].toLowerCase() !== head[1].toLowerCase()) fail(`La table ${parsed[2]} n’est pas décrite.`)
  const column = (name: string): string => header.find(h => h.toLowerCase() === name.trim().toLowerCase()) ?? fail(`Colonne inconnue : ${name.trim()}.`)
  const aggregate = /^(count|avg|sum|max|min)\s*\(\s*(\*|[\p{L}\p{N}_]+)\s*\)$/iu.exec(parsed[1])
  const q: Query = { count: false, columns: aggregate ? [] : parsed[1].trim() === '*' ? header : parsed[1].split(',').map(column),
    where: parsed[3] ? parsed[3].split(/\s+and\s+/iu).map(part => { const m = /^([\p{L}\p{N}_]+)\s*(<=|>=|<>|!=|=|<|>)\s*(?:'([^']*)'|([−-]?\d+(?:[.,]\d+)?))$/u.exec(part.trim()) ?? fail(`Condition non prise en charge : ${part.trim()}`); return { column: column(m[1]), op: m[2], value: m[3] ?? m[4] } }) : [],
    order: parsed[4] ? { column: column(parsed[4]), down: /desc/iu.test(parsed[5] ?? '') } : undefined, group: aggregate ? { fn: aggregate[1].toUpperCase(), column: aggregate[2] === '*' ? '*' : column(aggregate[2]) } : undefined }
  const compare = (a: string, b: string): number => numeric(a) && numeric(b) ? num(a) - num(b) : a.localeCompare(b, 'fr')
  const keep = rows.map(row => q.where.every(({ column: name, op, value }) => { const d = compare(row[header.indexOf(name)], value); return op === '=' ? d === 0 : op === '<>' || op === '!=' ? d !== 0 : op === '<' ? d < 0 : op === '>' ? d > 0 : op === '<=' ? d <= 0 : d >= 0 }))
  let kept = rows.filter((_, i) => keep[i])
  const order = q.order
  if (order) kept = [...kept].sort((r, s) => compare(r[header.indexOf(order.column)], s[header.indexOf(order.column)]) * (order.down ? -1 : 1))
  let resultHead = q.columns, result = kept.map(r => q.columns.map(n => r[header.indexOf(n)]))
  if (q.group) {
    const { fn, column: name } = q.group, values = name === '*' ? [] : kept.map(r => r[header.indexOf(name)])
    if (fn !== 'COUNT' && (name === '*' || !values.every(numeric))) fail(`${fn} demande une colonne de nombres.`)
    const ns = fn === 'COUNT' ? [] : values.map(num), total = ns.reduce((s, v) => s + v, 0)
    const value = fn === 'COUNT' ? String(kept.length) : !ns.length ? 'NULL' : fmt(fn === 'SUM' ? total : fn === 'AVG' ? total / ns.length : fn === 'MAX' ? Math.max(...ns) : Math.min(...ns))
    resultHead = [`${fn}(${name})`]; result = [[value]]
  }
  const words: Record<string, string> = { '=': 'est égal à', '<>': 'est différent de', '!=': 'est différent de', '<': 'est inférieur à', '>': 'est supérieur à', '<=': 'est inférieur ou égal à', '>=': 'est supérieur ou égal à' }
  const steps: (Step & { kind: string })[] = [{ kind: 'from', label: 'FROM', say: `La requête lit la table ${head[1]}. Elle contient ${rows.length} enregistrements.` }]
  if (q.where.length) steps.push({ kind: 'where', label: 'WHERE', say: `Pour chaque ligne, la base vérifie que ${q.where.map(w => `${w.column} ${words[w.op]} ${w.value}`).join(' et que ')}. ${kept.length === 0 ? 'Aucune ligne n’est retenue.' : kept.length === 1 ? 'Une seule ligne est retenue.' : kept.length + ' lignes sont retenues.'}` })
  steps.push({ kind: 'select', label: 'SELECT', say: q.group ? `Le calcul ${({ COUNT: 'compte les lignes', AVG: 'fait la moyenne', SUM: 'fait la somme', MAX: 'cherche la plus grande valeur', MIN: 'cherche la plus petite valeur' } as Record<string, string>)[q.group.fn]}${q.group.column === '*' ? '' : ' de la colonne ' + q.group.column}.` : `SELECT conserve ${q.columns.length === header.length ? 'toutes les colonnes' : (q.columns.length > 1 ? 'les colonnes ' : 'la colonne ') + list(q.columns)}.` })
  steps.push({ kind: 'result', label: 'Résultat', say: q.group ? `Le résultat est ${result[0][0]}.` : `${order ? `Les lignes sont triées par ${order.column}, en ordre ${order.down ? 'décroissant' : 'croissant'}. ` : ''}Voici le résultat envoyé au client.` })
  return { title: 'Table ' + head[1], subject: 'BASE DE DONNÉES · SQL', steps, draw(c, step, u) {
    const { x, y, w, h } = c.area, kind = steps[step].kind
    const qh = c.portrait ? 118 : 66
    c.rect(x, y, w, qh - 10, '#0b2136', 12, mint, 2)
    const pieces = wrapText(query, c.portrait ? 44 : 86)
    pieces.slice(0, 3).forEach((p, i) => c.text(x + 18, y + (c.portrait ? 32 : pieces.length > 1 ? 24 : 36) + i * (c.portrait ? 30 : 24), p, c.portrait ? 24 : pieces.length > 1 ? 20 : 25, mint, w - 36, 'start', true))
    const scan = kind === 'where' ? Math.floor(Math.min(1, u * 1.15) * rows.length) : rows.length
    const order2 = steps.findIndex(s => s.kind === 'where')
    const source2 = { x, y: y + qh, w: c.portrait ? w : w * 0.54, h: c.portrait ? (h - qh) * 0.52 : h - qh }
    table(c, source2, header, rows, { name: 'Table ' + head[1], col: kind === 'select' || kind === 'result' ? j => q.group ? q.group.column === '*' || header[j] === q.group.column : q.columns.includes(header[j]) : undefined,
      row: i => order2 < 0 || step < order2 ? undefined : i < scan ? (keep[i] ? 'on' : 'off') : i === scan ? 'now' : undefined })
    if (kind === 'result') {
      const target = c.portrait ? { x, y: y + qh + (h - qh) * 0.56, w, h: (h - qh) * 0.44 } : { x: x + w * 0.6, y: y + qh, w: w * 0.4, h: h - qh }
      if (!c.portrait) c.arrow(x + w * 0.55, y + qh + 90, x + w * 0.59, y + qh + 90, gold)
      c.fade(ease(u * 4), () => result.length ? table(c, target, resultHead, result, { name: 'Résultat', row: () => 'on' }) : c.text(target.x + 8, target.y + 80, 'Aucune ligne', 28, gold, target.w))
    }
  } }
}

const links = { heritage: ['--|>', '<|--'], composition: ['--*', '*--'], agregation: ['--o', 'o--'], association: ['--'] } as const
interface Link { from: string; to: string; kind: keyof typeof links; a?: string; b?: string; label?: string }
/** Classes UML ou entités : « Classe Compte : - solde: double ; + deposer() » et « Client "1" -- "0..*" Compte : possède ». */
export function classes(source: string): Model {
  const boxes: { name: string; fields: string[]; methods: string[]; entity: boolean }[] = [], relations: Link[] = []
  for (const line of rowsOf(source)) {
    const box = /^(classe|entité|interface)\s+([\p{L}_][\p{L}\p{N}_]*)\s*(?::\s*(.*))?$/iu.exec(line)
    if (box) { const parts = (box[3] ?? '').split(';').map(s => s.trim()).filter(Boolean); boxes.push({ name: box[2], entity: /entité/iu.test(box[1]), fields: parts.filter(p => !p.includes('(')), methods: parts.filter(p => p.includes('(')) }); continue }
    const link = /^([\p{L}_][\p{L}\p{N}_]*)\s*(?:["(]([^")]{1,5})[")])?\s*(--\|>|<\|--|--\*|\*--|--o|o--|--|—)\s*(?:["(]([^")]{1,5})[")])?\s*([\p{L}_][\p{L}\p{N}_]*)\s*(?::\s*(.{1,28}))?$/u.exec(line)
    if (link) {
      const symbol = link[3] === '—' ? '--' : link[3], kind = (Object.keys(links) as (keyof typeof links)[]).find(k => (links[k] as readonly string[]).includes(symbol))!
      const reverse = symbol.startsWith('<') || symbol.startsWith('*') || symbol.startsWith('o')
      // « to » porte toujours le symbole : parent, tout ou agrégat.
      relations.push(reverse ? { from: link[5], to: link[1], a: link[4], b: link[2], kind, label: link[6] } : { from: link[1], to: link[5], a: link[2], b: link[4], kind, label: link[6] }); continue
    }
    if (/^(?:diagramme|schéma|modèle|mcd|uml|classes)\b/iu.test(line)) continue
    fail(`Ligne non reconnue : ${line.slice(0, 60)}`)
  }
  if (!boxes.length || boxes.length > 6) fail('Décrivez une à six classes ou entités.')
  const names = new Set(boxes.map(b => b.name))
  if (names.size !== boxes.length) fail('Deux classes portent le même nom.')
  for (const r of relations) for (const n of [r.from, r.to]) if (!names.has(n)) fail(`${n} est relié, mais sa classe n’est pas décrite.`)
  if (relations.length > 7) fail('Sept relations au maximum.')
  if (boxes.some(b => b.fields.length + b.methods.length > 7)) fail('Sept attributs et méthodes au maximum par classe.')
  const rank = new Map(boxes.map(b => [b.name, 0]))
  for (let k = 0; k < 5; k++) for (const r of relations) if (r.kind === 'heritage' && r.from !== r.to) rank.set(r.from, Math.min(3, Math.max(rank.get(r.from)!, rank.get(r.to)! + 1)))
  const entity = boxes.every(b => b.entity), what = entity ? 'entité' : 'classe'
  const verb: Record<Link['kind'], (r: Link) => string> = {
    heritage: r => `${r.from} hérite de ${r.to}. Elle reprend ses attributs et ses méthodes.`, composition: r => `${r.to} est composé de ${r.from}. Sans ${r.to}, ces parties disparaissent.`,
    agregation: r => `${r.to} regroupe des objets ${r.from}, qui peuvent exister séparément.`,
    association: r => `${r.from} et ${r.to} sont reliés${r.label ? ` par la relation « ${r.label} »` : ''}.${r.a || r.b ? ` Les cardinalités sont ${[r.a, r.b].filter(Boolean).map(card).join(' et ')}.` : ''}`
  }
  const groups: Link[][] = []
  relations.forEach((r, i) => { if (relations.length <= 4) groups.push([r]); else (groups[Math.floor(i / 2)] ??= []).push(r) })
  const steps: Step[] = [{ label: entity ? 'Entités' : 'Classes', say: `Ce schéma comporte ${boxes.length} ${what}${boxes.length > 1 ? 's' : ''} : ${list(boxes.map(b => b.name))}.` },
    { label: entity ? 'Attributs' : 'Attributs et méthodes', say: boxes.filter(b => b.fields.length || b.methods.length).slice(0, 3).map(b => `${b.name} possède ${list([...b.fields, ...b.methods].slice(0, 3).map(clean))}.`).join(' ') || `Chaque ${what} représente une notion du problème.` },
    ...groups.map(g => ({ label: ({ heritage: 'Héritage', composition: 'Composition', agregation: 'Agrégation', association: 'Association' })[g[0].kind], say: g.map(r => verb[r.kind](r)).join(' ') }))]
  return { title: entity ? 'Modèle de données' : 'Diagramme de classes', subject: entity ? 'BASE DE DONNÉES · CONCEPTION' : 'GÉNIE LOGICIEL · UML', steps, draw(c, step, u) {
    const { x, y, w, h } = c.area, columns = c.portrait ? boxes.length <= 3 ? 1 : 2 : 3
    const levels: string[][] = []
    for (let r = 0; r <= 3; r++) { const row = boxes.filter(b => rank.get(b.name) === r).map(b => b.name); for (let i = 0; i < row.length; i += columns) levels.push(row.slice(i, i + columns)) }
    const gapY = 64, rowH = (h - gapY * (levels.length - 1)) / levels.length, place = new Map<string, Box>()
    levels.forEach((row, r) => row.forEach((name, i) => {
      const bw = Math.min(320, w / row.length - (row.length > 1 ? 130 : 0)), item = boxes.find(b => b.name === name)!
      const bh = Math.min(rowH, 54 + (item.fields.length + item.methods.length) * 32 + 22)
      place.set(name, { x: x + w * (i + 0.5) / row.length - bw / 2, y: y + r * (rowH + gapY) + (rowH - bh) / 2, w: bw, h: bh })
    }))
    relations.forEach((r, i) => {
      const group = groups.findIndex(g => g.includes(r)) + 2
      if (step < group) return
      const A = place.get(r.from)!, B = place.get(r.to)!, active = step === group, color = active ? gold : sub
      const twins = relations.filter((o, k) => k < i && [o.from, o.to].sort().join() === [r.from, r.to].sort().join()).length
      if (r.from === r.to) { c.path(`M${A.x + A.w - 40} ${A.y} v-30 h70 v60 h-30`, color, 4); return }
      const ca = [A.x + A.w / 2, A.y + A.h / 2 + twins * 34], cb = [B.x + B.w / 2, B.y + B.h / 2 + twins * 34]
      const edge = (box: Box, from: number[], to: number[]): number[] => { const dx = to[0] - from[0], dy = to[1] - from[1]; const t = Math.min(dx ? ((dx > 0 ? box.x + box.w : box.x) - from[0]) / dx : 9, dy ? ((dy > 0 ? box.y + box.h : box.y) - from[1]) / dy : 9); return [from[0] + dx * t, from[1] + dy * t] }
      const t = active ? ease(u * 3) : 1
      let p = edge(A, ca, cb), q = edge(B, cb, ca), angle = Math.atan2(q[1] - p[1], q[0] - p[0]), start = angle, middle = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]
      // Une autre classe se trouve sur le trajet : le lien la contourne au lieu de passer derrière.
      const between = [...place].filter(([name, o]) => name !== r.from && name !== r.to && Array.from({ length: 41 }, (_, k) => [p[0] + (q[0] - p[0]) * k / 40, p[1] + (q[1] - p[1]) * k / 40]).some(([px, py]) => px > o.x - 6 && px < o.x + o.w + 6 && py > o.y - 6 && py < o.y + o.h + 6)).map(([, o]) => o)
      if (between.length) {
        const all = [A, B, ...between], upright = Math.abs(ca[0] - cb[0]) < Math.abs(ca[1] - cb[1])
        const lane = upright ? Math.min(x + w - 6, Math.max(...all.map(o => o.x + o.w)) + 54 + twins * 24) : Math.max(y + 6, Math.min(...all.map(o => o.y)) - 40 - twins * 24)
        p = upright ? [A.x + A.w, ca[1]] : [ca[0], A.y]; q = upright ? [B.x + B.w, cb[1]] : [cb[0], B.y]
        const a1 = upright ? [lane, p[1]] : [p[0], lane], a2 = upright ? [lane, q[1]] : [q[0], lane]
        start = upright ? 0 : -Math.PI / 2; angle = upright ? Math.PI : Math.PI / 2; middle = [(a1[0] + a2[0]) / 2, (a1[1] + a2[1]) / 2]
        c.fade(t, () => c.path('M' + [p, a1, a2, q].map(v => v.join(' ')).join(' L'), color, active ? 5 : 3))
      } else c.line(p[0], p[1], p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, color, active ? 5 : 3)
      if (t < 1) return
      if (r.kind === 'heritage') c.head(q[0] - 40 * Math.cos(angle), q[1] - 40 * Math.sin(angle), q[0], q[1], color, 24, true)
      else if (r.kind !== 'association') { const k = 14, m = [q[0] - k * Math.cos(angle), q[1] - k * Math.sin(angle)]; c.poly([[q[0], q[1]], [m[0] - 9 * Math.sin(angle), m[1] + 9 * Math.cos(angle)], [m[0] - k * Math.cos(angle), m[1] - k * Math.sin(angle)], [m[0] + 9 * Math.sin(angle), m[1] - 9 * Math.cos(angle)]], r.kind === 'composition' ? color : ink, color) }
      const flat = Math.abs(Math.cos(angle)) > 0.7, off = flat ? [0, -14] : [14, 6]
      if (r.a) c.text(p[0] + 26 * Math.cos(start) + off[0], p[1] + 26 * Math.sin(start) + off[1], r.a, 21, white, 80, flat ? 'middle' : 'start')
      if (r.b) c.text(q[0] - 34 * Math.cos(angle) + off[0], q[1] - 34 * Math.sin(angle) + off[1], r.b, 21, white, 80, flat ? 'middle' : 'start')
      if (r.label) { const side = between.length ? !flat : flat; c.text(middle[0] + (side ? 0 : between.length ? -10 : 14), middle[1] + (side ? 28 : 6), r.label, 20, color, side ? Math.max(70, Math.abs(q[0] - p[0]) - 10) : 200, side ? 'middle' : between.length ? 'end' : 'start') }
    })
    boxes.forEach((b, i) => {
      const p = place.get(b.name)!
      c.fade(step ? 1 : ease(u * (boxes.length + 1) - i), () => {
        c.rect(p.x, p.y, p.w, p.h, panel, 12, entity ? violet : blue, 3); c.rect(p.x, p.y, p.w, 44, entity ? '#3a2f63' : '#1c4a70', 12)
        c.text(p.x + p.w / 2, p.y + 31, b.name, 26, white, p.w - 20, 'middle')
        if (!step) return
        const items = [...b.fields, ...b.methods], size = Math.min(32, (p.h - 58) / Math.max(1, items.length))
        items.forEach((item, k) => { const key = /^#|\*$/u.test(item); c.text(p.x + 14, p.y + 70 + k * size, key ? item.replace(/^#\s*|\*$/gu, '') : item, Math.min(21, size * 0.72), key ? gold : k >= b.fields.length ? mint : white, p.w - 26, 'start', true); if (key) c.line(p.x + 14, p.y + 75 + k * size, p.x + 14 + Math.min(p.w - 28, item.length * 11), p.y + 75 + k * size, gold, 2) })
        if (b.methods.length && b.fields.length) c.line(p.x + 6, p.y + 70 + (b.fields.length - 0.68) * size, p.x + p.w - 6, p.y + 70 + (b.fields.length - 0.68) * size, grid, 2)
      })
    })
  } }
}
const clean = (item: string): string => item.replace(/^[-+#~]\s*|\*$/gu, '').replace(/\s*:.*$/u, '').replace(/\(.*\)/u, '').trim()
const card = (value: string | undefined): string => !value ? '' : value === '*' ? 'plusieurs' : /^(\d+)(?:\.\.|,)(\*|[nN])$/u.test(value) ? `${value[0]} à plusieurs` : /^\d(?:\.\.|,)\d$/u.test(value) ? `${value[0]} à ${value.at(-1)}` : value

/** « Acteurs : Client, Serveur » puis « Client -> Serveur : demande ». */
export function sequence(source: string): Model {
  const lines = rowsOf(source).filter(l => !/^(?:diagramme de )?séquence\s*:?$/iu.test(l)), first = lines.findIndex(l => /^acteurs?\s*:/iu.test(l))
  const messages = lines.filter((_, i) => i !== first).map(line => { const m = /^(.{1,24}?)\s*(-->|->|→)\s*(.{1,24}?)\s*:\s*(.{1,60})$/u.exec(line.replace(/^séquence\s*:\s*/iu, '')) ?? fail(`Message attendu sous la forme « Client -> Serveur : demande ». Ligne : ${line.slice(0, 50)}`); return { from: m[1].trim(), to: m[3].trim(), text: m[4].trim(), back: m[2] === '-->' } })
  const actors = first >= 0 ? afterColon(lines[first]).split(',').map(s => s.trim()).filter(Boolean) : [...new Set(messages.flatMap(m => [m.from, m.to]))]
  for (const m of messages) for (const n of [m.from, m.to]) if (!actors.includes(n)) fail(`${n} manque dans la ligne Acteurs.`)
  if (actors.length < 2 || actors.length > 5 || !messages.length || messages.length > 7) fail('Deux à cinq acteurs et sept messages au maximum.')
  return { title: 'Diagramme de séquence', subject: 'GÉNIE LOGICIEL · UML', steps: [{ label: 'Participants', say: `Les participants sont ${list(actors)}. Le temps s’écoule de haut en bas.` }, ...messages.map((m, i) => ({ label: `Message ${i + 1}`, say: m.from === m.to ? `${m.from} exécute : ${m.text}.` : `${m.from} ${m.back ? 'répond à' : 'envoie à'} ${m.to} : ${m.text}.` }))], draw(c, step, u) {
    const { x, y, w, h } = c.area, X = (n: string): number => x + w * (actors.indexOf(n) + 0.5) / actors.length, gap = (h - 100) / (messages.length + 0.4), bw = Math.min(210, w / actors.length - 16)
    actors.forEach(a => { c.line(X(a), y + 56, X(a), y + h, grid, 3, '8 9'); c.rect(X(a) - bw / 2, y, bw, 56, '#1c4a70', 12, blue); c.text(X(a), y + 36, a, 24, white, bw - 14, 'middle') })
    messages.forEach((m, i) => {
      if (step <= i) return
      const now = step === i + 1, color = now ? gold : m.back ? violet : mint, yy = y + 110 + i * gap, a = X(m.from), b = X(m.to)
      if (a === b) { c.path(`M${a} ${yy - 12} h54 v26 h-44`, color, 4); c.text(a + 64, yy + 8, m.text, 22, white, Math.min(300, x + w - a - 70)); return }
      const t = now ? ease(u * 2.4) : 1
      c.arrow(a, yy, a + (b - a) * t, yy, color, now ? 5 : 3, m.back ? '10 8' : '')
      c.fade(t, () => c.text((a + b) / 2, yy - 13, m.text, 23, white, Math.abs(b - a) - 24, 'middle'))
    })
  } }
}

const letter = (j: number): string => 'ABCDEFGH'[j]
/** « Tableur : Article | Prix | Quantité | Total » puis une ligne par rangée. « =B2*C2 », « =SOMME(D2:D4) ». */
export function tableur(source: string): Model {
  const lines = rowsOf(source).map((l, i) => i ? l : l.replace(/^(?:tableur|excel|feuille)\s*:\s*/iu, '')).filter(Boolean)
  const cells = lines.map(l => l.split('|').map(s => s.trim())), width = Math.max(...cells.map(r => r.length))
  if (cells.length < 2 || cells.length > 9 || width < 2 || width > 7) fail('Deux à neuf lignes et deux à sept colonnes, séparées par « | ».')
  const formulas: { r: number; c: number; refs: [number, number][]; text: string }[] = [], values = new Map<string, number | string>()
  const at = (ref: string): [number, number] => { const m = /^\$?([A-H])\$?(\d{1,2})$/iu.exec(ref) ?? fail(`Référence non reconnue : ${ref}`); return [Number(m[2]) - 1, 'ABCDEFGH'.indexOf(m[1].toUpperCase())] }
  const value = (r: number, j: number, trail: string[] = []): number | string => {
    const key = r + ',' + j, raw = cells[r]?.[j] ?? ''
    if (values.has(key)) return values.get(key)!
    if (trail.includes(key)) fail(`La formule ${letter(j)}${r + 1} fait référence à elle-même.`)
    if (!raw.startsWith('=')) { const v = numeric(raw.replace(/[ \u00a0]/gu, '')) ? num(raw) : raw; values.set(key, v); return v }
    const refs: [number, number][] = [], next = [...trail, key]
    const number = (cr: number, cj: number): number => { const v = value(cr, cj, next); return typeof v === 'number' ? v : v === '' ? 0 : fail(`${letter(cj)}${cr + 1} contient du texte, pas un nombre.`) }
    let text = raw.slice(1).replace(/\s/gu, '').toUpperCase().replace(/(SOMME|SUM|MOYENNE|AVERAGE|MAX|MIN|NB|COUNT)\(([A-H]\d{1,2}):([A-H]\d{1,2})\)/gu, (_a, fn: string, p: string, q: string) => {
      const [r1, c1] = at(p), [r2, c2] = at(q), ns: number[] = []
      for (let i = Math.min(r1, r2); i <= Math.max(r1, r2); i++) for (let k = Math.min(c1, c2); k <= Math.max(c1, c2); k++) { refs.push([i, k]); const v = value(i, k, next); if (typeof v === 'number') ns.push(v) }
      if (!ns.length) fail(`${fn} ne trouve aucun nombre.`)
      const total = ns.reduce((s, v) => s + v, 0)
      return `(${/SOMME|SUM/u.test(fn) ? total : /MOY|AVE/u.test(fn) ? total / ns.length : fn === 'MAX' ? Math.max(...ns) : fn === 'MIN' ? Math.min(...ns) : ns.length})`
    })
    text = text.replace(/(\d),(\d)/gu, '$1.$2').replace(/\$?[A-H]\$?\d{1,2}/gu, ref => { const [i, k] = at(ref); refs.push([i, k]); return `(${number(i, k)})` })
    const result = arithmetic(text) ?? fail(`Formule non prise en charge : ${raw}`)
    if (!Number.isFinite(result)) fail(`${letter(j)}${r + 1} : division par zéro.`)
    values.set(key, result); formulas.push({ r, c: j, refs, text: raw })
    return result
  }
  cells.forEach((row, r) => row.forEach((_, j) => value(r, j)))
  const shown = (r: number, j: number): string => { const v = values.get(r + ',' + j) ?? ''; return typeof v === 'number' ? fmt(v) : v }
  const steps: (Step & { items: typeof formulas })[] = [{ label: 'Données', say: 'Saisissons les données. Chaque cellule se repère par sa colonne et sa ligne.', items: [] }]
  const size = Math.max(1, Math.ceil(formulas.length / 6))
  for (let i = 0; i < formulas.length; i += size) {
    const items = formulas.slice(i, i + size), f = items[0], cell = letter(f.c) + (f.r + 1)
    const fn = /SOMME|SUM/iu.test(f.text) ? 'additionne la plage' : /MOY|AVE/iu.test(f.text) ? 'calcule la moyenne de la plage' : /MAX/iu.test(f.text) ? 'cherche la plus grande valeur' : /MIN/iu.test(f.text) ? 'cherche la plus petite valeur' : 'calcule à partir de ' + list([...new Set(f.refs.map(([r, j]) => letter(j) + (r + 1)))])
    steps.push({ label: cell + '  ' + f.text, items, say: `En ${cell}, la formule ${fn}. Le résultat est ${fmt(values.get(f.r + ',' + f.c) as number)}.${items.length > 1 ? ' La même méthode s’applique aux cellules suivantes.' : ''}` })
  }
  if (steps.length === 1) steps.push({ label: 'Lecture', say: 'Lisez les en-têtes, puis comparez les valeurs ligne par ligne.', items: [] })
  return { title: 'Feuille de calcul', subject: 'BUREAUTIQUE · TABLEUR', steps, draw(c, step, u) {
    const { x, y, w, h } = c.area, now = steps[step].items, done = new Set(steps.slice(0, step + 1).flatMap(s => s.items).map(f => f.r + ',' + f.c))
    c.rect(x, y, w, 52, '#0b2136', 10, grid); c.text(x + 16, y + 35, 'fx', 24, mint, 40); c.text(x + 62, y + 35, now[0] ? now[0].text : '', 25, gold, w - 80, 'start', true)
    const gx = x + 46, gy = y + 66, ch = Math.min(56, (h - 66) / (cells.length + 1)), cw = (w - 46) / width
    for (let j = 0; j < width; j++) { c.rect(gx + j * cw + 1, gy, cw - 2, ch - 2, '#1d3a52', 4); c.text(gx + (j + 0.5) * cw, gy + ch * 0.65, letter(j), 21, sub, cw, 'middle') }
    cells.forEach((row, r) => {
      const cy = gy + (r + 1) * ch
      c.rect(x, cy, 44, ch - 2, '#1d3a52', 4); c.text(x + 22, cy + ch * 0.65, String(r + 1), 20, sub, 40, 'middle')
      for (let j = 0; j < width; j++) {
        const key = r + ',' + j, formula = (row[j] ?? '').startsWith('='), target = now.some(f => f.r === r && f.c === j), used = now[0]?.refs.some(([p, q]) => p === r && q === j)
        c.rect(gx + j * cw + 1, cy, cw - 2, ch - 2, target ? '#5b4a26' : used ? '#17504f' : r ? panel : panel2, 4, target ? gold : used ? mint : 'none', 3)
        const text = formula && (!done.has(key) || target && u < 0.35) ? (target ? row[j] : '') : shown(r, j)
        c.text(gx + j * cw + (typeof values.get(key) === 'number' ? cw - 12 : 12), cy + ch * 0.64, text, Math.min(24, ch * 0.46), target ? gold : white, cw - 22, typeof values.get(key) === 'number' ? 'end' : 'start')
      }
    })
  } }
}
function arithmetic(text: string): number | null {
  let i = 0
  const eat = (c: string): boolean => text[i] === c && ++i > 0
  const sum = (): number => { let v = product(); for (;;) { if (eat('+')) v += product(); else if (eat('-')) v -= product(); else return v } }
  const product = (): number => { let v = power(); for (;;) { if (eat('*')) v *= power(); else if (eat('/')) v /= power(); else return v } }
  const power = (): number => { const v = atom(); return eat('^') ? v ** power() : v }
  const atom = (): number => {
    if (eat('-')) return -atom()
    if (eat('(')) { const v = sum(); if (!eat(')')) throw Error(); return eat('%') ? v / 100 : v }
    const m = /^\d+(?:\.\d+)?(?:E[+-]?\d+)?/u.exec(text.slice(i))
    if (!m) throw Error()
    i += m[0].length
    return eat('%') ? Number(m[0]) / 100 : Number(m[0])
  }
  try { const v = sum(); return i === text.length ? v : null } catch { return null }
}

/** « Processus : Analyse -> Conception -> Codage » ou « Algorithme : … ». */
export function processus(source: string): Model {
  const line = rowsOf(source).join(' '), title = /^([^:]{1,40}):/u.exec(line)?.[1].trim() ?? 'Processus'
  const parts = (line.includes(':') ? afterColon(line) : line).split(/\s*(?:->|→)\s*/u).map(s => s.trim().replace(/\.$/u, '')).filter(Boolean)
  if (parts.length < 2 || parts.length > 7) fail('Deux à sept étapes séparées par « -> ».')
  if (parts.some(p => p.length > 70)) fail('Soixante-dix caractères au maximum par étape.')
  return { title: /^(?:processus|étapes|schéma)$/iu.test(title) ? 'Les étapes' : title, subject: 'MÉTHODE', steps: parts.map((p, i) => ({ label: `Étape ${i + 1}`, say: `${i === 0 ? 'On commence par' : i === parts.length - 1 ? 'On termine par' : 'Ensuite vient'} l’étape « ${p} ».` })), draw(c, step, u) {
    const { x, y, w, h } = c.area, columns = c.portrait ? 1 : parts.length <= 4 ? parts.length : 4, rows = Math.ceil(parts.length / columns), cw = w / columns, rh = h / rows
    const spot = (i: number): [number, number] => { const r = Math.floor(i / columns), k = i % columns; return [x + ((r % 2 ? columns - 1 - k : k) + 0.5) * cw, y + (r + 0.5) * rh] }
    const bw = Math.min(cw - 54, c.portrait ? 520 : 290), bh = Math.min(rh - 40, c.portrait ? 110 : 190)
    parts.forEach((p, i) => {
      const [cx, cy] = spot(i), on = i <= step, now = i === step
      if (i) { const [px, py] = spot(i - 1), flat = Math.abs(px - cx) > 1, s = Math.sign(flat ? cx - px : cy - py); if (on) c.arrow(px + (flat ? s * bw / 2 : 0), py + (flat ? 0 : s * bh / 2), cx - (flat ? s * (bw / 2 + 6) : 0), cy - (flat ? 0 : s * (bh / 2 + 6)), now ? gold : mint) }
      c.fade(on ? now ? Math.max(0.3, ease(u * 4)) : 1 : 0.25, () => {
        c.rect(cx - bw / 2, cy - bh / 2, bw, bh, now ? panel2 : panel, 16, now ? gold : mint, 3); c.dot(cx - bw / 2 + 32, cy - bh / 2 + 32, 20, now ? gold : mint); c.text(cx - bw / 2 + 32, cy - bh / 2 + 40, String(i + 1), 22, ink, 30, 'middle')
        c.paragraph(cx - bw / 2 + (c.portrait ? 66 : 20), cy - bh / 2 + (c.portrait ? 42 : 84), p, 25, white, bw - (c.portrait ? 84 : 36), c.portrait ? 2 : 3)
      })
    })
    void red
  } }
}
