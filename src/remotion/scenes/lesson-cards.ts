export const labels = ['Données', 'Inconnues', 'Formules', 'Résolution et applications numériques', 'Résultats']
const short = ['Données', 'Inconnues', 'Formules', 'Calculs', 'Résultats']

export interface Card {
  stage: number
  title: string
  body: string
  start: number
}

export function lessonCards(text: string, frames: number, fps: number): Card[] {
  const cards: Card[] = []
  let stage = -1
  let start = 0
  let body: string[] = []
  function flush() {
    const value = body.join('\n').trim()
    if (value) cards.push({ stage, title: short[stage] ?? 'Énoncé', body: value, start })
    body = []
    start = -1
  }
  for (const raw of text.split(/\r?\n/u)) {
    const cue = /^\[(\d{1,3}):([0-5]\d)\]\s*(.+)$/u.exec(raw.trim())
    const line = cue?.[3] ?? raw.trim()
    const index = labels.indexOf(line)
    if (index >= 0 || cue) {
      if (body.join('').trim()) flush()
      else if (index >= 0 && stage >= 0) return []
      if (cue) start = Math.round((Number(cue[1]) * 60 + Number(cue[2])) * fps)
      if (index >= 0) {
        if (index <= stage) return []
        stage = index
        continue
      }
    }
    body.push(cue ? line : raw)
  }
  if (!body.join('').trim()) return []
  flush()
  if (new Set(cards.filter(c => c.stage >= 0).map(c => c.stage)).size < 2) return []
  if (cards.length > frames || cards[0].start !== 0) return []
  let anchor = 0
  for (let i = 1; i <= cards.length; i++) {
    const end = i === cards.length ? frames : cards[i].start
    if (end < 0) continue
    const begin = cards[anchor].start
    if (end - begin < i - anchor) return []
    for (let k = anchor + 1; k < i; k++) {
      cards[k].start = begin + Math.floor((end - begin) * (k - anchor) / (i - anchor))
    }
    anchor = i
  }
  return cards
}

export function activeCard(cards: Card[], frame: number): number {
  const next = cards.findIndex(card => card.start > frame)
  return next < 0 ? cards.length - 1 : Math.max(0, next - 1)
}
