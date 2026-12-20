export const formats = ['Question', 'Comparaison', 'Synthèse'] as const
export type Format = typeof formats[number]
export interface Lesson {
  format: Format
  lines: string[]
  seconds: number
  delay: number
}

export const fields: Record<Format, string[]> = {
  Question: ['Question posée', 'Réponse', 'Explication'],
  Comparaison: ['Sujet', 'Premier terme', 'Première explication', 'Second terme', 'Seconde explication', 'Différence à retenir'],
  Synthèse: ['Titre de la synthèse', 'Première idée', 'Deuxième idée', 'Troisième idée']
}

export const examples: Record<Format, Lesson> = {
  Question: { format: 'Question', seconds: 15, delay: 6, lines: [
    'Dans « Les élèves lisent », quel est le sujet du verbe ?',
    'Les élèves', 'Qui est-ce qui lit ? Les élèves. Le verbe est donc au pluriel.'
  ] },
  Comparaison: { format: 'Comparaison', seconds: 18, delay: 6, lines: [
    'Position et distance', 'Position', 'La voiture arrive à la borne 350 m.',
    'Distance', 'Partie de la borne 50 m, elle parcourt 300 m sans demi-tour.',
    'La position indique où elle est. La distance mesure le chemin parcouru.'
  ] },
  Synthèse: { format: 'Synthèse', seconds: 18, delay: 6, lines: [
    'Lire une table de données', 'Une ligne représente un enregistrement.',
    'Une colonne décrit une propriété.', 'La clé primaire identifie chaque enregistrement de façon unique.'
  ] }
}

export function limit(format: Format, index: number): number {
  return format === 'Comparaison' && (index === 1 || index === 3) ? 24 : 96
}

export function validLesson(value: Lesson): boolean {
  const { format, lines, seconds, delay } = value
  return formats.includes(format) && Array.isArray(lines) && lines.length === fields[format].length &&
    lines.every((s,i) => typeof s === 'string' && Boolean(s.trim()) && s.length <= limit(format,i)) &&
    Number.isInteger(seconds) && seconds >= 6 && seconds <= 300 &&
    Number.isInteger(delay) && delay >= 1 && delay <= seconds - 3
}

const prefix = 'SCPT-LEÇON/1 '
export function encodeLesson(value: Lesson): string {
  if (!validLesson(value)) throw new Error('Modèle incomplet')
  return prefix + JSON.stringify(value)
}

export function readLesson(text?: string | null): Lesson | null {
  if (!text?.startsWith(prefix)) return null
  try {
    const data = JSON.parse(text.slice(prefix.length))
    return data && validLesson(data) ? data : null
  } catch {
    return null
  }
}

export function stageAt(lesson: Lesson, elapsed: number): number {
  if (lesson.format === 'Question') return elapsed >= lesson.delay ? 1 : 0
  return Math.max(0, Math.min(2, Math.floor(3 * elapsed / lesson.seconds)))
}

export function wrap(value: string, max: number): string[] {
  const lines: string[] = []
  let row = ''
  for (const word of value.trim().split(/\s+/u)) {
    if (row && Array.from(row + ' ' + word).length > max) {
      lines.push(row)
      row = ''
    }
    const chars = Array.from(word)
    while (chars.length > max) lines.push(chars.splice(0,max).join(''))
    row = row ? row + ' ' + chars.join('') : chars.join('')
  }
  if (row) lines.push(row)
  return lines
}
