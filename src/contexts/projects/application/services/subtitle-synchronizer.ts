import type { SegmentSousTitre } from '../../domain/aggregates/piste-sous-titres'

const TARGET_LINE_LENGTH = 42
const MAX_LINES = 2

function normalizeText(value: string): string {
  return value.replace(/\r\n/g, '\n').replace(/[\t ]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim()
}

function wrapWords(words: string[]): string[] {
  const lines: string[] = []
  let current = ''
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word
    if (candidate.length <= TARGET_LINE_LENGTH || !current) {
      current = candidate
      continue
    }
    lines.push(current)
    current = word
  }
  if (current) lines.push(current)
  return lines
}

function splitParagraph(paragraph: string): string[] {
  const sentences = paragraph
    .split(/(?<=[.!?…;:])\s+/u)
    .map((part) => part.trim())
    .filter(Boolean)
  const source = sentences.length > 0 ? sentences : [paragraph]
  const blocks: string[] = []

  for (const sentence of source) {
    const words = sentence.split(/\s+/u).filter(Boolean)
    const lines = wrapWords(words)
    for (let index = 0; index < lines.length; index += MAX_LINES) {
      blocks.push(lines.slice(index, index + MAX_LINES).join('\n'))
    }
  }
  return blocks
}

export function splitSubtitleText(text: string): string[] {
  const normalized = normalizeText(text)
  if (!normalized) return []
  return normalized
    .split(/\n{2,}/u)
    .flatMap(splitParagraph)
    .map((block) => block.trim())
    .filter(Boolean)
}

function timingWeight(text: string): number {
  const words = text.replace(/\n/g, ' ').split(/\s+/u).filter(Boolean)
  return Math.max(1, words.reduce((sum, word) => sum + Math.max(1, word.length), 0))
}

export function synchronizeTextToDuration(
  text: string,
  durationMs: number
): Omit<SegmentSousTitre, 'id' | 'ordre'>[] {
  if (!Number.isFinite(durationMs) || durationMs <= 0) {
    throw new Error('Narration duration must be positive')
  }
  const blocks = splitSubtitleText(text)
  if (blocks.length === 0) throw new Error('Subtitle source text is empty')
  if (durationMs < blocks.length) throw new Error('Narration is too short for subtitle segmentation')

  const weights = blocks.map(timingWeight)
  const totalWeight = weights.reduce((sum, value) => sum + value, 0)
  let cumulativeWeight = 0
  let cursor = 0

  return blocks.map((block, index) => {
    cumulativeWeight += weights[index]
    const isLast = index === blocks.length - 1
    const proportionalEnd = Math.round((cumulativeWeight / totalWeight) * durationMs)
    const finMs = isLast ? Math.round(durationMs) : Math.max(cursor + 1, proportionalEnd)
    const segment = {
      debutMs: cursor,
      finMs,
      texte: block,
      position: 'bas' as const
    }
    cursor = finMs
    return segment
  })
}

export interface SpokenScene { texte: string; dureeMs: number; partMs?: number[] }
/** Repères enregistrés dans une scène animée, quelle que soit sa forme. */
export function storedPartMs(texteAffiche: string | null | undefined): number[] | undefined {
  const json = /^SCPT-[A-Z]+\/1 (\{.*\})$/su.exec(texteAffiche ?? '')?.[1]
  if (!json) return undefined
  try {
    const { partMs } = JSON.parse(json) as { partMs?: unknown }
    return Array.isArray(partMs) && partMs.every(n => Number.isInteger(n) && n > 0) ? partMs as number[] : undefined
  } catch { return undefined }
}
/**
 * Place les sous-titres dans la durée réelle de chaque scène et de chaque étape.
 * Répartir tout le texte sur la durée totale décale les sous-titres dès que les pauses sont inégales.
 * Rend null si les scènes ne correspondent pas à la voix : l’appelant garde alors la répartition globale.
 */
export function synchronizeScenes(scenes: SpokenScene[], text: string, durationMs: number): Omit<SegmentSousTitre, 'id' | 'ordre'>[] | null {
  const compact = (value: string): string => value.replace(/\s+/gu, ' ').trim()
  if (!scenes.length || scenes.some(s => !s.texte.trim()) || compact(scenes.map(s => s.texte).join(' ')) !== compact(text)) return null
  if (Math.abs(scenes.reduce((n, s) => n + s.dureeMs, 0) - durationMs) > 50 + scenes.length * 2) return null
  const result: Omit<SegmentSousTitre, 'id' | 'ordre'>[] = []
  let start = 0
  for (const scene of scenes) {
    const lines = scene.texte.split(/\r?\n/u).map(l => l.trim()).filter(Boolean)
    const measured = scene.partMs?.length === lines.length && Math.abs(scene.partMs.reduce((a, b) => a + b, 0) - scene.dureeMs) <= 50
    let cursor = start
    for (const window of measured ? lines.map((texte, i) => ({ texte, ms: scene.partMs![i] })) : [{ texte: scene.texte, ms: scene.dureeMs }]) {
      const from = cursor
      result.push(...synchronizeTextToDuration(window.texte, window.ms).map(s => ({ ...s, debutMs: s.debutMs + from, finMs: s.finMs + from })))
      cursor += window.ms
    }
    start += scene.dureeMs
  }
  const last = result.at(-1)!
  if (last.finMs > durationMs) last.finMs = Math.round(durationMs)
  return last.finMs > last.debutMs ? result : null
}
