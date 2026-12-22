import { afterColon, blue, ease, fail, fmt, gold, grid, ink, mint, num, panel, panel2, rowsOf, sub, violet, white, type Model, type Step } from './canvas'

const money = (v: number): string => { const [a, b] = v.toFixed(2).split('.'); return a.replace(/\B(?=(\d{3})+$)/gu, ' ') + (b === '00' ? '' : ',' + b) }
/** « Journal : Achat au comptant », puis « Débit 601 Achats : 500 » et « Crédit 571 Caisse : 500 ». */
export function journal(source: string): Model {
  const lines = rowsOf(source), title = /^(?:journal|écriture|opération)\s*:\s*(.{1,80})$/iu.exec(lines[0] ?? '')?.[1] ?? fail('Première ligne attendue : Journal : libellé de l’opération')
  const entries = lines.slice(1).map(line => { const m = /^(débit|crédit)\s+(?:(\d{1,6})\s+)?(.{1,40}?)\s*:\s*(\d[\d \u00a0\u202f]*(?:[.,]\d{1,2})?)\s*(?:FC|CDF|USD|\$|€)?$/iu.exec(line) ?? fail(`Écriture attendue : Débit 601 Achats : 500. Ligne : ${line.slice(0, 50)}`); return { debit: /d/iu.test(m[1][0]), code: m[2] ?? '', name: m[3], amount: num(m[4]) } })
  const debits = entries.filter(e => e.debit), credits = entries.filter(e => !e.debit), total = (list: typeof entries): number => list.reduce((s, e) => s + Math.round(e.amount * 100), 0) / 100
  if (!debits.length || !credits.length || entries.length > 6) fail('Il faut au moins un débit et un crédit, six lignes au maximum.')
  if (total(debits) !== total(credits)) fail(`Écriture déséquilibrée : débit ${money(total(debits))}, crédit ${money(total(credits))}.`)
  const names = (list: typeof entries): string => list.map(e => `le compte ${e.code ? e.code + ', ' : ''}${e.name}, de ${money(e.amount)}`).join(' ; ')
  return { title, subject: 'COMPTABILITÉ · JOURNAL', steps: [
    { label: 'Opération', say: `Enregistrons l’opération suivante : ${title.replace(/\.$/u, '')}.` },
    { label: 'Débit', say: `Au débit, inscrivons ${names(debits)}.` }, { label: 'Crédit', say: `Au crédit, inscrivons ${names(credits)}.` },
    { label: 'Équilibre', say: `Le total des débits égale le total des crédits : ${money(total(debits))}. L’écriture est équilibrée.` },
    { label: 'Comptes en T', say: 'Reportons chaque montant au grand livre : le débit à gauche, le crédit à droite.' }],
  draw(c, step, u) {
    const { x, y, w, h } = c.area, ordered = [...debits, ...credits], tee = step === 4, rows = ordered.length + 2, rh = Math.min(tee && !c.portrait ? 38 : 58, (tee ? h * 0.46 : h) / rows)
    const cols = [0, 0.13, 0.62, 0.81, 1].map(v => x + v * w)
    ;['Compte', 'Libellé', 'Débit', 'Crédit'].forEach((t, j) => { c.rect(cols[j] + 1, y, cols[j + 1] - cols[j] - 2, rh - 3, '#1d5567', 5); c.text(j > 1 ? cols[j + 1] - 14 : cols[j] + 12, y + rh * 0.66, t, Math.min(24, rh * 0.5), white, cols[j + 1] - cols[j] - 20, j > 1 ? 'end' : 'start') })
    ordered.forEach((e, i) => { const when = e.debit ? 1 : 2; if (step < when) return; const yy = y + (i + 1) * rh; c.fade(step === when ? ease(u * 3 - (e.debit ? i : i - debits.length) * 0.5) : 1, () => { const values = [e.code, (e.debit ? '' : '        ') + e.name, e.debit ? money(e.amount) : '', e.debit ? '' : money(e.amount)]; values.forEach((v, j) => { c.rect(cols[j] + 1, yy, cols[j + 1] - cols[j] - 2, rh - 3, step === when ? panel2 : panel, 5); if (v) c.text(j > 1 ? cols[j + 1] - 14 : cols[j] + (j === 1 && !e.debit ? 46 : 12), yy + rh * 0.66, v.trim(), Math.min(25, rh * 0.5), j === 2 ? mint : j === 3 ? gold : white, cols[j + 1] - cols[j] - (j === 1 ? 60 : 22), j > 1 ? 'end' : 'start') }) }) })
    if (step >= 3) { const yy = y + (rows - 1) * rh; c.text(cols[2] - 14, yy + rh * 0.66, 'Total', Math.min(25, rh * 0.5), white, 200, 'end'); [debits, credits].forEach((list, k) => { c.rect(cols[2 + k] + 1, yy, cols[3 + k] - cols[2 + k] - 2, rh - 3, '#17504f', 5, mint); c.text(cols[3 + k] - 14, yy + rh * 0.66, money(total(list)), Math.min(26, rh * 0.52), white, cols[3 + k] - cols[2 + k] - 20, 'end') }) }
    if (tee) {
      const top = y + rows * rh + 30, columns = c.portrait ? 2 : Math.min(ordered.length, 6), cw = w / columns, th = (y + h - top) / Math.ceil(ordered.length / columns)
      ordered.forEach((e, i) => { const px = x + (i % columns) * cw + 10, py = top + Math.floor(i / columns) * th, tw = cw - 20; c.fade(ease(u * 3 - i * 0.35), () => { c.text(px + tw / 2, py + 24, `${e.code} ${e.name}`.trim(), 23, white, tw, 'middle'); c.line(px, py + 38, px + tw, py + 38, sub, 4); c.line(px + tw / 2, py + 38, px + tw / 2, py + Math.min(th - 24, 150), sub, 4); c.text(px + tw * 0.25, py + 64, 'D', 17, sub, 30, 'middle'); c.text(px + tw * 0.75, py + 64, 'C', 17, sub, 30, 'middle'); c.text(px + tw * (e.debit ? 0.25 : 0.75), py + 98, money(e.amount), 25, e.debit ? mint : gold, tw * 0.46, 'middle') }) })
    }
  } }
}

/** Question à choix multiple d’un examen : énoncé, A. à E., « Réponse : C », « Résolution : … ». La réponse n’est jamais devinée. */
export function qcm(source: string): Model {
  const lines = rowsOf(source).flatMap(l => l.split(/\s{2,}(?=[A-F]\s*[.)]\s)/u)).map(l => l.trim()), choice = /^([A-F])\s*[.)]\s*(.+)$/u
  const first = lines.findIndex(l => /^A\s*[.)]/u.test(l)), answerAt = lines.findIndex(l => /^(?:réponse|corrigé)\s*:/iu.test(l)), solutionAt = lines.findIndex(l => /^(?:résolution|explication|solution|justification)\s*:/iu.test(l))
  if (first < 1) fail('Écrivez l’énoncé, puis les choix A., B., C.… sur des lignes séparées.')
  const statement = lines.slice(0, first).join(' ').replace(/^(?:(?:QCM|question|exercice)\s*(?:n°\s*)?\d*\s*[:.)]|\d{1,3}\s*[.)])\s*/iu, ''), stop = [answerAt, solutionAt].filter(i => i > 0).sort((a, b) => a - b)[0] ?? lines.length
  const options = lines.slice(first, stop).map(l => { const m = choice.exec(l) ?? fail(`Choix non reconnu : ${l.slice(0, 50)}`); return { key: m[1], text: m[2] } })
  if (options.length < 2 || options.length > 6 || options.some((o, i) => o.key !== 'ABCDEF'[i])) fail('Deux à six choix, dans l’ordre A, B, C…')
  if (statement.length > 420) fail('Énoncé de plus de 420 caractères. Raccourcissez-le.')
  const answer = answerAt >= 0 ? /[A-F]/u.exec(afterColon(lines[answerAt]))?.[0] : undefined
  if (answerAt >= 0 && !options.some(o => o.key === answer)) fail('La réponse doit être une des lettres proposées.')
  const after = solutionAt >= 0 ? [afterColon(lines[solutionAt]), ...lines.slice(solutionAt + 1).filter((_, i) => solutionAt + 1 + i !== answerAt)].filter(Boolean) : []
  const work = after.length > 5 ? [...after.slice(0, 4), after.slice(4).join(' ')] : after
  const solving = work.map((l, i) => ({ label: `Résolution ${i + 1}`, say: l }))
  const spoken = options.map(o => `${o.key}, ${o.text.replace(/[.;]$/u, '')}`).join(' ; ')
  const steps: Step[] = [{ label: 'Énoncé', say: statement }, { label: 'Choix', say: `Les choix sont : ${spoken}.` }, ...solving, answer ? { label: 'Réponse', say: `La bonne réponse est ${answer}.` } : { label: 'À vous de jouer', say: 'Quelle est votre réponse ? Justifiez votre choix.' }]
  return { title: 'Question à choix multiple', subject: 'EXAMEN · RÉSOLUTION', steps, draw(c, step, u) {
    const { x, y, w, h } = c.area, sh = c.portrait ? h * 0.24 : h * 0.31, solve = step >= 2 && work.length > 0, last = step === steps.length - 1
    c.rect(x, y, w, sh, panel, 16); c.paragraph(x + 22, y + 42, statement, statement.length > 200 ? 25 : 31, white, w - 44, statement.length > 200 ? 5 : 4)
    const top = y + sh + 14, left = c.portrait || !solve ? w : w * 0.42, space = c.portrait && solve ? h * 0.36 : h - sh - 14, two = !solve && !c.portrait && options.length > 3, rh = Math.min(82, space / (two ? Math.ceil(options.length / 2) : options.length))
    if (step >= 1) options.forEach((o, i) => { const cw = two ? left / 2 : left, px = x + (two ? i % 2 : 0) * cw, py = top + (two ? Math.floor(i / 2) : i) * rh, good = last && o.key === answer; c.fade(step === 1 ? ease(u * 4 - i * 0.4) : last && answer && !good ? 0.4 : 1, () => { c.rect(px, py, cw - 10, rh - 9, good ? '#17614f' : panel2, 12, good ? mint : 'none', 4); c.dot(px + 34, py + (rh - 9) / 2, Math.min(21, rh * 0.32), good ? mint : grid); c.text(px + 34, py + (rh - 9) / 2 + 8, o.key, 23, good ? ink : white, 30, 'middle'); c.text(px + 68, py + (rh - 9) / 2 + 9, o.text, 28, white, cw - 96, 'start', false, rh - 20) }) })
    if (solve) {
      const px = c.portrait ? x : x + w * 0.44, py = c.portrait ? top + h * 0.38 : top, pw = c.portrait ? w : w * 0.56, ph = (y + h - py) / work.length
      work.forEach((line, i) => { if (step < i + 2) return; const now = step === i + 2; c.fade(now ? ease(u * 4) : 1, () => { c.rect(px, py + i * ph, pw, ph - 8, now ? panel2 : panel, 12); c.rect(px, py + i * ph, 6, ph - 8, now ? gold : blue, 3); c.paragraph(px + 22, py + i * ph + Math.min(38, ph * 0.5), line, Math.min(28, ph * 0.38), now ? gold : white, pw - 40, Math.max(1, Math.floor((ph - 12) / 30))) }) })
    }
    void violet; void fmt
  } }
}

/** « Chronologie : L’indépendance », puis « 30 juin 1960 : proclamation ». */
export function frise(source: string): Model {
  const lines = rowsOf(source), title = /^(?:chronologie|frise)\s*:\s*(.{1,60})$/iu.exec(lines[0] ?? '')?.[1] ?? fail('Première ligne attendue : Chronologie : titre')
  const events = lines.slice(1).map(l => { const m = /^(.{1,22}?)\s*:\s*(.{1,90})$/u.exec(l) ?? fail(`Événement attendu : 1960 : indépendance. Ligne : ${l.slice(0, 50)}`); return { when: m[1], what: m[2] } })
  if (events.length < 2 || events.length > 7) fail('Deux à sept événements.')
  return { title, subject: 'CHRONOLOGIE', steps: events.map(e => ({ label: e.when, say: `${e.when} : ${e.what.replace(/\.$/u, '')}.` })), draw(c, step, u) {
    const { x, y, w, h } = c.area, n = events.length, along = c.portrait ? h : w, pos = (i: number): number => along * (i + 0.5) / n, end = pos(step) * 1, begin = step ? pos(step - 1) : 0, now = begin + (end - begin) * ease(u * 3)
    const mid = c.portrait ? x + 40 : y + h / 2
    if (c.portrait) { c.line(mid, y, mid, y + h, grid, 8); c.line(mid, y, mid, y + now, mint, 8) } else { c.line(x, mid, x + w, mid, grid, 8); c.line(x, mid, x + now, mid, mint, 8) }
    events.forEach((e, i) => { const active = i === step, on = i < step || active && u > 0.15, p = pos(i), px = c.portrait ? mid : x + p, py = c.portrait ? y + p : mid; c.dot(px, py, active ? 17 : 12, on ? active ? gold : mint : grid, ink, 4); if (!on) return; c.fade(active ? ease((u - 0.15) * 4) : 0.85, () => {
      if (c.portrait) { c.rect(px + 40, py - h / n / 2 + 8, w - 90, h / n - 16, active ? panel2 : panel, 14); c.text(px + 60, py - h / n / 2 + 46, e.when, 27, active ? gold : mint, w - 130); c.paragraph(px + 60, py - h / n / 2 + 82, e.what, 24, white, w - 130, 2) }
      else { const up = i % 2 === 0, cw = Math.min(290, w / n * 1.55), ch = h * 0.36, cx = Math.max(x, Math.min(x + w - cw, px - cw / 2)), cy = up ? mid - 44 - ch : mid + 44; c.line(px, up ? mid - 18 : mid + 18, px, up ? cy + ch : cy, active ? gold : sub, 3); c.rect(cx, cy, cw, ch, active ? panel2 : panel, 14, active ? gold : 'none'); c.text(cx + 18, cy + 40, e.when, 29, active ? gold : mint, cw - 34); c.paragraph(cx + 18, cy + 76, e.what, 23, white, cw - 34, 4) }
    }) })
  } }
}
