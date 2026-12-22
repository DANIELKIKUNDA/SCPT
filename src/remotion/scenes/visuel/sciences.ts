import { blue, Canvas, ease, fail, fmt, gold, grid, ink, mint, num, panel, red, rowsOf, sub, violet, white, type Model, type Step } from './canvas'

const pairs = [{ size: 1, color: '#ff8a7a' }, { size: 1, color: '#6eb9ff' }, { size: 0.62, color: '#ffbf66' }, { size: 0.62, color: '#8fe388' }]
/** Chromosome à deux chromatides, ou une seule chromatide. tip : couleur échangée lors du brassage. */
function chromosome(c: Canvas, x: number, y: number, index: number, scale: number, double: boolean, bend = 0, tip = ''): void {
  const { size, color } = pairs[index], h = 34 * size * scale, w = 11 * scale, thick = 9 * scale
  for (const side of double ? [-1, 1] : [0]) {
    const lean = side || 0.35
    c.path(`M${x + lean * w} ${y - h} Q${x + lean * w * 0.4 + bend} ${y - h * 0.3} ${x} ${y} Q${x + lean * w * 0.4 + bend} ${y + h * 0.3} ${x + lean * w} ${y + h}`, color, thick)
    if (tip && side >= 0) c.path(`M${x + lean * w} ${y + h * 0.62} L${x + lean * w} ${y + h}`, tip, thick)
  }
  c.dot(x, y, 5 * scale, ink)
}
function cell(c: Canvas, x: number, y: number, rx: number, ry: number, nucleus = 0): void {
  c.oval(x, y, rx, ry, '#123a52', mint, 5)
  if (nucleus) c.fade(nucleus, () => c.oval(x, y, rx * 0.62, ry * 0.62, '#1b4d63', violet, 3))
}
function spindle(c: Canvas, x: number, y: number, rx: number, ry: number): void {
  for (const k of [-0.75, -0.4, 0, 0.4, 0.75]) c.path(`M${x - rx * 0.86} ${y} Q${x} ${y + ry * 1.25 * k} ${x + rx * 0.86} ${y}`, grid, 2.5)
  for (const s of [-1, 1]) c.dot(x + s * rx * 0.86, y, 8, gold)
}

/** « Mitose » ou « Méiose », pour une cellule 2n = 4. */
export function cellule(source: string): Model {
  const line = rowsOf(source)[0] ?? '', meiosis = /m[ée]iose/iu.test(line)
  if (!/m[ée]iose|mitose/iu.test(line)) fail('Écrivez Mitose ou Méiose.')
  const formula = /2\s*n\s*=\s*(\d+)/iu.exec(line)
  if (formula && formula[1] !== '4') fail('Le schéma montre une cellule à 2n = 4. Retirez le nombre ou écrivez 2n = 4.')
  const mitosis: Step[] = [
    { label: 'Interphase', say: 'Avant la division, la cellule copie son ADN. Chaque chromosome aura deux chromatides identiques.' },
    { label: 'Prophase', say: 'Prophase. Les chromosomes se condensent et deviennent visibles. L’enveloppe du noyau disparaît.' },
    { label: 'Métaphase', say: 'Métaphase. Les chromosomes s’alignent au milieu de la cellule, sur la plaque équatoriale.' },
    { label: 'Anaphase', say: 'Anaphase. Les deux chromatides de chaque chromosome se séparent et migrent vers les pôles opposés.' },
    { label: 'Télophase', say: 'Télophase. Deux noyaux se reforment et le cytoplasme se partage.' },
    { label: 'Résultat', say: 'On obtient deux cellules identiques à la cellule de départ. Chacune possède quatre chromosomes.' }]
  const meiose: Step[] = [
    { label: 'Prophase I', say: 'Prophase un. Les chromosomes homologues se rapprochent par paires et peuvent échanger des morceaux.' },
    { label: 'Métaphase I', say: 'Métaphase un. Les paires d’homologues se placent de part et d’autre de l’équateur.' },
    { label: 'Anaphase I', say: 'Anaphase un. Les homologues se séparent. Chaque chromosome garde ses deux chromatides.' },
    { label: 'Fin de la division I', say: 'La première division donne deux cellules. Chacune possède deux chromosomes doubles.' },
    { label: 'Métaphase II', say: 'Métaphase deux. Dans chaque cellule, les chromosomes s’alignent de nouveau.' },
    { label: 'Anaphase II', say: 'Anaphase deux. Cette fois, ce sont les chromatides qui se séparent.' },
    { label: 'Résultat', say: 'On obtient quatre cellules différentes, à deux chromosomes. Chez l’animal, elles donnent les gamètes.' }]
  const steps = meiosis ? meiose : mitosis
  return { title: meiosis ? 'La méiose' : 'La mitose', subject: 'BIOLOGIE CELLULAIRE · 2n = 4', steps, draw(c, step, u) {
    const { x, y, w, h } = c.area, cx = x + w / 2, cy = y + h / 2 - 14, t = ease(u * 1.5), R = Math.min(w * 0.4, 330), r = Math.min(h * 0.43, 215), k = c.portrait ? 1.7 : 1.6
    const stack = [-1.5, -0.5, 0.5, 1.5].map(v => v * r * 0.42)
    const legend = (text: string): void => c.text(cx, y + h - 2, text, 24, sub, w, 'middle')
    const loose = [[-0.28, -0.24], [0.24, 0.22], [0.3, -0.26], [-0.22, 0.28]]
    if (!meiosis) {
      if (step === 0) { cell(c, cx, cy, R * 0.8, r, 1); [0, 1, 2, 3].forEach(i => { const [a, b] = loose[i], px = cx + a * R * 0.9, py = cy + b * r; for (const side of t > 0.5 ? [-1, 1] : [0]) c.path(`M${px - 40 * pairs[i].size} ${py + side * 5} q20 -26 40 0 t40 0`, pairs[i].color, 5) }); legend('ADN copié : chaque molécule est doublée') }
      if (step === 1) { cell(c, cx, cy, R * 0.8, r, 1 - t); [0, 1, 2, 3].forEach(i => chromosome(c, cx + loose[i][0] * R, cy + loose[i][1] * r, i, k * (0.6 + 0.4 * t), true)); legend('4 chromosomes à deux chromatides') }
      if (step === 2) { cell(c, cx, cy, R, r); spindle(c, cx, cy, R, r); [0, 2, 1, 3].forEach((i, n) => chromosome(c, cx + loose[i][0] * R * (1 - t), cy + stack[n] * t + loose[i][1] * r * (1 - t), i, k * 0.86, true)); c.line(cx, cy - r + 12, cx, cy + r - 12, gold, 2, '8 9'); legend('Plaque équatoriale') }
      if (step === 3) { cell(c, cx, cy, R * (1 + 0.12 * t), r); spindle(c, cx, cy, R * (1 + 0.12 * t), r); [0, 2, 1, 3].forEach((i, n) => { for (const s of [-1, 1]) chromosome(c, cx + s * (8 + t * R * 0.55), cy + stack[n] * (1 - 0.25 * t), i, k * 0.86, false, -s * 16 * t) }); legend('Les chromatides se séparent') }
      if (step >= 4) { const gap = step === 5 ? 1 : 0.62 + 0.38 * t; for (const s of [-1, 1]) { const px = cx + s * R * 0.68 * gap; cell(c, px, cy, R * 0.6, r * 0.86, step === 5 ? 1 : t); [0, 1, 2, 3].forEach(i => chromosome(c, px + loose[i][0] * R * 0.62, cy + loose[i][1] * r * 0.72, i, k * 0.62, false)) } legend(step === 5 ? '2 cellules identiques · 2n = 4' : 'Deux noyaux se reforment') }
      return
    }
    const swap = ['#6eb9ff', '#ff8a7a', '#8fe388', '#ffbf66'], tip = (i: number, done = 1): string => done > 0.5 ? swap[i] : ''
    if (step === 0) { cell(c, cx, cy, R * 0.82, r, 1 - t); [[0, 1, -0.3], [2, 3, 0.34]].forEach(([a, b, px]) => { const d = 24 + 46 * (1 - t); chromosome(c, cx + px * R - d / 2, cy, a, k, true, 0, tip(a, u)); chromosome(c, cx + px * R + d / 2 + 4, cy, b, k, true, 0, tip(b, u)) }); legend(u > 0.5 ? 'Échange de fragments entre homologues' : 'Les homologues s’apparient') }
    if (step === 1 || step === 2) { const move = step === 2 ? t : 0; cell(c, cx, cy, R * (1 + 0.1 * move), r); spindle(c, cx, cy, R * (1 + 0.1 * move), r); [[0, 1, -0.4], [3, 2, 0.4]].forEach(([a, b, py]) => { chromosome(c, cx - 36 - move * R * 0.5, cy + py * r, a, k * 0.95, true, 0, tip(a)); chromosome(c, cx + 36 + move * R * 0.5, cy + py * r, b, k * 0.95, true, 0, tip(b)) }); legend(step === 1 ? 'Les paires sont à l’équateur' : 'Les homologues se séparent') }
    const sets = [[0, 3], [1, 2]]
    if (step >= 3 && step <= 5) for (const s of [0, 1]) {
      const px = cx + (s ? 1 : -1) * R * (step === 3 ? 0.4 + 0.32 * t : 0.72), ax = R * 0.62, ay = r * 0.86
      cell(c, px, cy, ax, ay, step === 3 ? t : 0); if (step > 3) spindle(c, px, cy, ax, ay)
      sets[s].forEach((i, n) => { const py = cy + (n ? 0.42 : -0.42) * ay; if (step === 5) { for (const d of [-1, 1]) chromosome(c, px + d * (7 + t * ax * 0.5), py, i, k * 0.78, false, -d * 12 * t, d > 0 ? tip(i) : '') } else chromosome(c, px + (step === 3 ? (n ? 0.2 : -0.2) * ax : 0), step === 3 ? cy : py, i, k * 0.78, true, 0, tip(i)) })
    }
    if (step === 3) legend('2 cellules · 2 chromosomes doubles chacune')
    if (step === 4) legend('Seconde division'); if (step === 5) legend('Les chromatides se séparent')
    if (step === 6) { [0, 1, 2, 3].forEach(n => { const s = n >> 1, px = c.portrait ? cx + (n % 2 ? 1 : -1) * w * 0.24 : x + w * (n + 0.5) / 4, py = c.portrait ? cy + (s ? 1 : -1) * r * 0.86 : cy - 10, q = c.portrait ? r * 0.72 : Math.min(w * 0.11, r * 0.8); c.fade(ease(u * 5 - n * 0.6), () => { cell(c, px, py, q, q, 1); sets[s].forEach((i, m) => chromosome(c, px + (m ? 0.3 : -0.3) * q, py, i, k * 0.7, false, 0, n % 2 ? tip(i) : '')) }) }); legend('4 cellules différentes · n = 2') }
  } }
}

/** « Dosage : Va = 20 mL, Cb = 0,1 mol/L, Ve = 15 mL » — acide fort et base forte, une mole pour une mole. */
export function labo(source: string): Model {
  const text = rowsOf(source).join(' '), read = (name: string, unit: string): number => { const m = new RegExp(`${name}\\s*=\\s*(\\d+(?:[.,]\\d+)?)\\s*${unit}`, 'iu').exec(text); return m ? num(m[1]) : fail(`Donnée absente : ${name}. Exemple : Dosage : Va = 20 mL, Cb = 0,1 mol/L, Ve = 15 mL`) }
  const Va = read('Va', 'mL'), Cb = read('Cb', 'mol'), Ve = read('Ve', 'mL')
  if (!(Va > 0 && Cb > 0 && Ve > 0) || Ve > 50 || Va > 500) fail('Volumes et concentration positifs, avec Ve de 50 mL au plus.')
  const Ca = Cb * Ve / Va, value = Number(Ca.toPrecision(3)), approx = Math.abs(value - Ca) > 1e-12, shown = fmt(value, 6)
  return { title: 'Dosage d’un acide', subject: 'LABORATOIRE DE CHIMIE', steps: [
    { label: 'Préparation', say: `Dans l’erlenmeyer, plaçons ${fmt(Va)} mL d’acide et quelques gouttes de phénolphtaléine. La solution est incolore.` },
    { label: 'Burette', say: `Remplissons la burette de base, de concentration ${fmt(Cb, 6)} mole par litre.` },
    { label: 'Ajout de base', say: 'Versons la base peu à peu en agitant. Observez la couleur dans l’erlenmeyer.' },
    { label: 'Équivalence', say: `La solution devient rose de façon durable. L’équivalence est atteinte pour ${fmt(Ve)} mL de base.` },
    { label: 'Calcul', say: `À l’équivalence, Ca fois Va égale Cb fois Ve. La concentration de l’acide vaut ${approx ? 'environ ' : ''}${shown} mole par litre.` }],
  draw(c, step, u) {
    const { x, y, w, h } = c.area, cx = c.portrait ? x + w * 0.5 : x + w * 0.3, H = c.portrait ? h * 0.66 : h, t = step === 2 ? Math.min(1, u * 1.05) : step > 2 ? 1 : 0, pink = step >= 3
    const top = y + 6, tube = H * 0.5, full = step > 0 ? step === 1 ? ease(u * 2) : 1 : 0, level = top + 12 + (1 - full) * tube * 0.92 + t * (tube * 0.92) * Ve / 50
    c.line(cx - 170, y + H - 8, cx + 150, y + H - 8, sub, 10); c.line(cx - 150, y + H - 10, cx - 150, top, sub, 8); c.line(cx - 150, top + 70, cx - 20, top + 70, sub, 6)
    c.rect(cx - 19, top, 38, tube, '#0d2a42', 5, white, 3); c.rect(cx - 16, level, 32, Math.max(0, top + tube - level - 2), blue, 2)
    for (let i = 0; i <= 5; i++) { const yy = top + 12 + i * tube * 0.184; c.line(cx + 6, yy, cx + 18, yy, white, 2); c.text(cx + 28, yy + 6, String(i * 10), 18, sub, 40) }
    c.poly([[cx - 7, top + tube], [cx + 7, top + tube], [cx + 3, top + tube + 40], [cx - 3, top + tube + 40]], '#d6eff7'); c.rect(cx - 22, top + tube + 10, 44, 9, gold, 4)
    const base = y + H - 16, neck = top + tube + 62, liquid = base - (base - neck) * (0.34 + 0.16 * t), half = 104
    const at = (yy: number): number => 24 + (half - 24) * Math.max(0, (yy - neck - 26) / (base - neck - 26))
    c.poly([[cx - at(liquid), liquid], [cx + at(liquid), liquid], [cx + half - 4, base], [cx - half + 4, base]], pink ? '#ff8fc4' : step === 2 && u > 0.72 && Math.sin(u * 60) > 0.2 ? '#e7a7cb' : '#bfe3f2')
    c.path(`M${cx - 24} ${neck} V${neck + 26} L${cx - half} ${base} H${cx + half} L${cx + 24} ${neck + 26} V${neck}`, white, 5)
    if (step === 2) { const drop = (u * 14) % 1; c.oval(cx, top + tube + 44 + drop * (liquid - top - tube - 48), 5, 8, blue) }
    const sx = c.portrait ? x : x + w * 0.56, sw = c.portrait ? w : w * 0.44, sy = c.portrait ? y + h * 0.7 : y + 6
    const cards: [number, string, string][] = [[0, 'Acide', `Va = ${fmt(Va)} mL     Ca = ?`], [1, 'Base', `Cb = ${fmt(Cb, 6)} mol/L`], [2, 'Volume versé', `V = ${fmt(t * Ve, 1)} mL`], [4, 'À l’équivalence', 'Ca × Va = Cb × Ve'], [4, 'Résultat', `Ca ${approx ? '≈' : '='} ${shown} mol/L`]]
    const ch = Math.min(c.portrait ? 62 : 88, (c.portrait ? h * 0.3 : h) / 5)
    cards.forEach(([when, label, text2], i) => { if (step < when) return; const now = step === when || i === 2 && step === 3; c.fade(step === when ? ease(u * 5 - (i === 4 ? 2 : 0)) : 1, () => { c.rect(sx, sy + i * ch, sw, ch - 9, now ? '#19435a' : panel, 12); c.text(sx + 18, sy + i * ch + ch * 0.32, label.toUpperCase(), Math.min(16, ch * 0.2), mint, sw); c.text(sx + 18, sy + i * ch + ch * 0.72, text2, Math.min(29, ch * 0.36), i === 4 ? gold : white, sw - 34) }) })
  } }
}

const elements = 'H:hydrogène He:hélium Li:lithium Be:béryllium B:bore C:carbone N:azote O:oxygène F:fluor Ne:néon Na:sodium Mg:magnésium Al:aluminium Si:silicium P:phosphore S:soufre Cl:chlore Ar:argon K:potassium Ca:calcium'.split(' ').map(e => e.split(':') as [string, string])
/** « Atome : sodium » ou « Atome : Na, Z = 11 », de Z = 1 à 20. */
export function atome(source: string): Model {
  const text = rowsOf(source).join(' ').replace(/^atome\s*(?:de |d['’])?\s*:?\s*/iu, '').trim(), z = /Z\s*=\s*(\d+)/iu.exec(text), name = text.replace(/[,;(]?\s*Z\s*=\s*\d+\)?/iu, '').replace(/^(?:de |d['’])/iu, '').replace(/[.,;]$/u, '').trim()
  const known = elements.findIndex(([s, n]) => s === name || n === name.toLowerCase())
  if (name && known < 0) fail(`Élément non reconnu : ${name}. Le modèle va de l’hydrogène au calcium.`)
  if (z && known >= 0 && Number(z[1]) !== known + 1) fail(`Pour ${elements[known][1]}, Z vaut ${known + 1}, pas ${z[1]}.`)
  const Z = z ? Number(z[1]) : known + 1
  if (Z < 1 || Z > 20) fail('Le modèle va de Z = 1 à Z = 20.')
  const [symbol, full] = elements[Z - 1], shells: number[] = []
  for (let left = Z, i = 0; left > 0; i++) { const n = Math.min(left, [2, 8, 8, 2][i]); shells.push(n); left -= n }
  const names = ['K', 'L', 'M', 'N'], outer = shells[shells.length - 1]
  const du = /^[aeiouyh]/iu.test(full) ? 'd’' : 'de '
  return { title: `Atome ${du}${full}`, subject: 'CHIMIE · MODÈLE DES COUCHES', steps: [
    { label: 'Noyau', say: `Le noyau de l’atome ${du}${full} contient ${Z} proton${Z > 1 ? 's' : ''}. Son numéro atomique est donc ${Z}.` },
    ...shells.map((n, i) => ({ label: `Couche ${names[i]}`, say: `La couche ${names[i]} porte ${n} électron${n > 1 ? 's' : ''}.${n === (i ? 8 : 2) && i < 2 ? ' Elle est saturée.' : ''}` })),
    { label: 'Couche externe', say: `L’atome compte ${Z} électron${Z > 1 ? 's' : ''}, autant que de protons : il est neutre. Sa couche externe porte ${outer} électron${outer > 1 ? 's' : ''}.` }],
  draw(c, step, u) {
    const { x, y, w, h } = c.area, side = c.portrait ? w : w * 0.6, R = Math.min(side, c.portrait ? h * 0.66 : h) / 2 - 14, cx = x + side / 2, cy = y + (c.portrait ? h * 0.34 : h / 2)
    c.dot(cx, cy, 46, '#a63d3d', red, 4); c.text(cx, cy + 1, symbol, 36, white, 80, 'middle'); c.text(cx, cy + 26, Z + ' p⁺', 19, white, 80, 'middle')
    shells.forEach((n, i) => { if (step <= i) return; const now = step === i + 1, last = step > shells.length && i === shells.length - 1, r = 46 + (R - 46) * (i + 1) / shells.length; c.dot(cx, cy, r, 'none', now || last ? gold : grid, now || last ? 4 : 3); for (let e = 0; e < n; e++) { if (now && e >= Math.ceil(ease(u * 2) * n)) continue; const a = 2 * Math.PI * (e / n) + (step + u) * (0.32 - i * 0.06); c.dot(cx + r * Math.cos(a), cy + r * Math.sin(a), 13, now || last ? gold : blue, ink, 3); c.text(cx + r * Math.cos(a), cy + r * Math.sin(a) + 6, '−', 19, ink, 20, 'middle') } })
    const sx = c.portrait ? x : x + w * 0.64, sw = c.portrait ? w / Math.max(4, shells.length) : w * 0.36
    shells.forEach((n, i) => { if (step <= i) return; const px = c.portrait ? sx + i * sw : sx, py = c.portrait ? y + h * 0.74 : y + 24 + i * 82; c.rect(px, py, sw - 10, 70, step === i + 1 ? '#19435a' : panel, 12); c.text(px + 18, py + 45, `${names[i]} : ${n}`, 32, step > shells.length && i === shells.length - 1 ? gold : white, sw - 40) })
    if (step > shells.length) c.text(c.portrait ? cx : sx, c.portrait ? y + h - 24 : y + 60 + shells.length * 82, shells.map((n, i) => `(${names[i]})${n}`).join(' '), 30, gold, c.portrait ? w : sw, c.portrait ? 'middle' : 'start')
  } }
}
