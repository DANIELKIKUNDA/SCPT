import type { PreviewDeclination } from '../types/preview-types'
import type { FormatLayoutMetrics } from './declination-layout'

/** Lignes nécessaires à une taille donnée. 0,56 em est une largeur moyenne prudente pour Inter et Segoe UI. */
function rows(text: string, width: number, size: number): number {
  const capacity = Math.max(1, Math.floor(width / (size * 0.56)))
  return text.split(/\r?\n/u).reduce((sum, line) => {
    let count = 1, used = 0
    for (const word of line.split(/\s+/u)) {
      const length = Math.max(1, word.length)
      if (used && used + 1 + length > capacity) { count++; used = 0 }
      count += Math.floor((length - 1) / capacity)
      used += (used ? 1 : 0) + length
    }
    return sum + count
  }, 0)
}

/** Plus grand corps lisible qui tient dans la scène. Un texte long garde la taille habituelle. */
export function bodySize(text: string | null, metrics: FormatLayoutMetrics, declination: PreviewDeclination, split = false): number {
  const base = metrics.bodyFontSize
  if (!text?.trim()) return base
  const width = metrics.contentMaxWidth * (split ? 0.52 : 1)
  const height = (declination.resolution.height - metrics.safeZone.top - metrics.safeZone.bottom) * 0.58
  for (let size = Math.round(base * 2.3); size > base; size -= 2) {
    if (rows(text, width, size) * size * 1.38 <= height) return size
  }
  return base
}

/** Taille d’une formule selon sa longueur visible, sans les commandes LaTeX. */
export function formulaSize(latex: string, metrics: FormatLayoutMetrics, split = false): number {
  const visible = latex.replace(/\\(?:frac|sqrt|left|right|text|mathrm)\b/gu, '').replace(/\\[A-Za-z]+/gu, 'mm').replace(/[{}\\^_\s]/gu, '').length
  const width = metrics.contentMaxWidth * (split ? 0.52 : 1) - 88
  const fitted = Math.floor(width / (Math.max(1, visible) * 0.72 * 1.21))
  return Math.max(30, Math.min(Math.round(metrics.formulaFontSize * 1.8), fitted))
}
