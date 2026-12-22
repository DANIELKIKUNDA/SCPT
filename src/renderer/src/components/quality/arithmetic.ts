/**
 * Relit les calculs numériques écrits dans un texte : « 18 ÷ 6 = 3 », « 3 A × 6 Ω = 18 V ».
 * Seules les égalités entièrement numériques sont jugées. Tout cas ambigu (inconnue,
 * exposant, conversion d’unité, suite d’opérations) est laissé à l’enseignant.
 */
export interface WrongSum { text: string; expected: number }

const space = '[ \\u00a0\\u202f]*'
const number = '\\d{1,3}(?:[ \\u00a0\\u202f]\\d{3})+(?:[.,]\\d+)?|\\d+(?:[.,]\\d+)?'
// Les unités les plus longues d’abord, pour que « m/s » ne soit pas lu comme « m ».
const unit = '(?:km/h|m/s²|m/s|tr/min|kN·m|N·m|cm³|cm²|mm³|mm²|dm³|m³|m²|kPa|Pa|kWh|kW|mA|kV|kΩ|km|cm|mm|kg|mg|mL|cL|kN|kJ|Hz|min|°C|FC|\\$|€|[mgshLNJWVAΩ])(?![\\p{L}\\p{N}²³/·])'
const term = `(${number})(?:${space}(${unit}))?`
const pattern = new RegExp(
  `([−-]?)${term}((?:${space}[+−–×*÷/-]${space}(?:${number})(?:${space}${unit})?)+)${space}([=≈])${space}([−-]?)${term}`, 'gu')
const next = new RegExp(`${space}([+−–×*÷/-])${space}${term}`, 'gu')

export function readNumber(value: string): number {
  return Number(value.replace(/[ \u00a0\u202f]/gu, '').replace(',', '.'))
}

/** Écarts dus à une conversion (kN → N, km/h → m/s, cm² → m²…) : pas une erreur de calcul. */
function conversion(ratio: number): boolean {
  if (!Number.isFinite(ratio) || ratio <= 0) return false
  return [1, 3.6, 60, 3600].some(k => [ratio / k, ratio * k].some(r => {
    const power = Math.log10(r)
    return Math.round(power) !== 0 && Math.abs(power - Math.round(power)) < 0.003 || k !== 1 && Math.abs(r - 1) < 0.01
  }))
}

export function wrongSums(text: string): WrongSum[] {
  if (/binaire|base (?:2|deux)|modulo/iu.test(text)) return []
  const found: WrongSum[] = []
  for (const match of text.matchAll(pattern)) {
    const start = match.index
    const before = text.slice(Math.max(0, start - 3), start).trimEnd()
    const after = text.slice(start + match[0].length)
    if (/[\p{L}\p{N}.,)\]²³^√+−–×*÷/·:_%-]$/u.test(before) && !/\p{L}{2}$/u.test(before) && !/[.:]$/u.test(before)) continue
    // Un résultat suivi d’une lettre, d’un exposant ou d’une autre opération n’est pas un résultat final.
    if (/^(?:[²³^\p{L}\p{N}(%‰·]|[.,]\d|[ \u00a0\u202f]*[+−–×*÷/^(-]|[ \u00a0\u202f]\p{L}(?!\p{L}))/u.test(after)) continue
    const values = [readNumber(match[2]) * (match[1] ? -1 : 1)]
    const units = new Set([match[3] ?? ''])
    let additive = false
    for (const part of match[4].matchAll(next)) {
      const value = readNumber(part[2])
      if (part[3]) units.add(part[3])
      if (part[1] === '×' || part[1] === '*') values.push(values.pop()! * value)
      else if (part[1] === '÷' || part[1] === '/') values.push(values.pop()! / value)
      else { additive = true; values.push(part[1] === '+' ? value : -value) }
    }
    const expected = values.reduce((sum, value) => sum + value, 0)
    const shown = readNumber(match[7]) * (match[6] ? -1 : 1)
    if (!Number.isFinite(expected)) { found.push({ text: match[0], expected }); continue }
    const resultUnit = match[8] ?? ''
    if (resultUnit) units.add(resultUnit)
    units.delete('')
    if (additive && units.size > 1) continue
    const decimals = /[.,](\d+)$/u.exec(match[7])?.[1].length ?? 0
    const step = 10 ** -decimals
    // L’arrondi et la troncature au dernier chiffre écrit sont admis.
    const exact = Number.isInteger(expected) && decimals === 0 && match[5] === '='
    if (Math.abs(expected - shown) < (exact ? 1e-9 : step * (1 + 1e-9))) continue
    if (units.size && conversion(shown / expected)) continue
    found.push({ text: match[0].trim(), expected })
  }
  return found
}
