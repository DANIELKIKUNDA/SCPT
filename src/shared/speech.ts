/**
 * Prépare un texte de cours pour la voix : nombres, unités et mathématiques en toutes lettres,
 * selon l’usage de l’enseignant. L’écran, les sous-titres et la narration enregistrée ne changent pas.
 */
export interface SpeechEntry { write: string; say: string }
export interface SpeechSettings {
  enabled: boolean
  /** « septante » : septante, nonante (RDC, Belgique). « soixante-dix » : usage de France. */
  tens: 'septante' | 'soixante-dix'
  fractions: 'sur' | 'quarts'
  dictionary: SpeechEntry[]
}
export const defaultSpeech: SpeechSettings = { enabled: true, tens: 'septante', fractions: 'sur', dictionary: [] }

const units = ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize', 'dix-sept', 'dix-huit', 'dix-neuf']
const tensWords = ['', '', 'vingt', 'trente', 'quarante', 'cinquante', 'soixante', 'septante', 'quatre-vingt', 'nonante']

function below100(n: number, tens: SpeechSettings['tens'], final: boolean): string {
  if (n < 20) return units[n]
  const d = Math.floor(n / 10), u = n % 10
  if (tens === 'soixante-dix' && (d === 7 || d === 9)) {
    if (n === 71) return 'soixante et onze'
    return (d === 7 ? 'soixante-' : 'quatre-vingt-') + units[10 + u]
  }
  if (!u) return d === 8 ? (final ? 'quatre-vingts' : 'quatre-vingt') : tensWords[d]
  return tensWords[d] + (u === 1 && d !== 8 ? ' et un' : '-' + units[u])
}
function below1000(n: number, tens: SpeechSettings['tens'], final: boolean): string {
  const c = Math.floor(n / 100), r = n % 100
  if (!c) return below100(r, tens, final)
  const hundred = c === 1 ? 'cent' : units[c] + ' cent' + (!r && final ? 's' : '')
  return r ? hundred + ' ' + below100(r, tens, final) : hundred
}
/** Entier positif en lettres, jusqu’à 999 999 999 999. Au-delà, chiffre par chiffre. */
export function integerWords(value: string, tens: SpeechSettings['tens'] = 'septante'): string {
  const digits = value.replace(/^0+(?=\d)/u, '')
  if (digits.length > 12) return [...digits].map(d => units[+d]).join(' ')
  let n = Number(digits)
  if (!n) return 'zéro'
  const out: string[] = []
  for (const [size, name] of [[1e9, 'milliard'], [1e6, 'million']] as const) {
    const q = Math.floor(n / size)
    if (q) out.push(below1000(q, tens, true) + ' ' + name + (q > 1 ? 's' : ''))
    n %= size
  }
  const k = Math.floor(n / 1000)
  if (k) out.push(k === 1 ? 'mille' : below1000(k, tens, false) + ' mille')
  if (n % 1000) out.push(below1000(n % 1000, tens, true))
  return out.join(' ')
}
export function numberWords(value: string, tens: SpeechSettings['tens'] = 'septante'): string {
  const [whole, decimals] = value.replace(/[ \u00a0\u202f]/gu, '').split(/[.,]/u)
  const start = integerWords(whole, tens)
  if (!decimals) return start
  const zeros = /^0*/u.exec(decimals)![0].length
  const rest = decimals.slice(zeros)
  const tail = rest.length > 3 ? [...rest].map(d => units[+d]).join(' ') : rest ? integerWords(rest, tens) : ''
  return [start, 'virgule', ...Array<string>(zeros).fill('zéro'), tail].filter(Boolean).join(' ')
}

const num = '(?:\\d{1,3}(?:[ \\u00a0\\u202f]\\d{3})+(?!\\d)|\\d+)(?:[.,]\\d+)?'
// Unité → singulier, pluriel, féminin. Les plus longues d’abord.
const unitWords: Record<string, [string, string, boolean?]> = {
  'tr/min': ['tour par minute', 'tours par minute'], 'km/h': ['kilomètre par heure', 'kilomètres par heure'],
  'm/s²': ['mètre par seconde carrée', 'mètres par seconde carrée'], 'm/s': ['mètre par seconde', 'mètres par seconde'],
  'kg/m³': ['kilogramme par mètre cube', 'kilogrammes par mètre cube'], 'g/cm³': ['gramme par centimètre cube', 'grammes par centimètre cube'],
  'kN·m': ['kilonewton mètre', 'kilonewtons mètres'], 'N·m': ['newton mètre', 'newtons mètres'], 'N/m': ['newton par mètre', 'newtons par mètre'],
  'km²': ['kilomètre carré', 'kilomètres carrés'], 'm²': ['mètre carré', 'mètres carrés'], 'dm²': ['décimètre carré', 'décimètres carrés'],
  'cm²': ['centimètre carré', 'centimètres carrés'], 'mm²': ['millimètre carré', 'millimètres carrés'],
  'm³': ['mètre cube', 'mètres cubes'], 'dm³': ['décimètre cube', 'décimètres cubes'], 'cm³': ['centimètre cube', 'centimètres cubes'], 'mm³': ['millimètre cube', 'millimètres cubes'],
  'kWh': ['kilowattheure', 'kilowattheures'], 'mol': ['mole', 'moles', true], 'rad': ['radian', 'radians'], '°C': ['degré Celsius', 'degrés Celsius'],
  'km': ['kilomètre', 'kilomètres'], 'dm': ['décimètre', 'décimètres'], 'cm': ['centimètre', 'centimètres'], 'mm': ['millimètre', 'millimètres'],
  'kg': ['kilogramme', 'kilogrammes'], 'mg': ['milligramme', 'milligrammes'], 'mL': ['millilitre', 'millilitres'], 'ml': ['millilitre', 'millilitres'], 'cL': ['centilitre', 'centilitres'], 'cl': ['centilitre', 'centilitres'],
  'min': ['minute', 'minutes', true], 'kN': ['kilonewton', 'kilonewtons'], 'kJ': ['kilojoule', 'kilojoules'], 'kW': ['kilowatt', 'kilowatts'], 'kV': ['kilovolt', 'kilovolts'], 'mV': ['millivolt', 'millivolts'],
  'mA': ['milliampère', 'milliampères'], 'kΩ': ['kilo-ohm', 'kilo-ohms'], 'Hz': ['hertz', 'hertz'], 'kHz': ['kilohertz', 'kilohertz'], 'kPa': ['kilopascal', 'kilopascals'], 'Pa': ['pascal', 'pascals'],
  'FC': ['franc congolais', 'francs congolais'], '$': ['dollar', 'dollars'], '€': ['euro', 'euros'], '%': ['pour cent', 'pour cent'], '°': ['degré', 'degrés'], 'Ω': ['ohm', 'ohms'],
  'm': ['mètre', 'mètres'], 's': ['seconde', 'secondes', true], 'h': ['heure', 'heures', true], 'g': ['gramme', 'grammes'], 't': ['tonne', 'tonnes', true], 'L': ['litre', 'litres'], 'l': ['litre', 'litres'],
  'N': ['newton', 'newtons'], 'J': ['joule', 'joules'], 'W': ['watt', 'watts'], 'V': ['volt', 'volts'], 'A': ['ampère', 'ampères']
}
const unitPattern = Object.keys(unitWords).sort((a, b) => b.length - a.length).map(u => u.replace(/[$/]/gu, '\\$&')).join('|')
const superscripts = '⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻ⁿ', plain = '0123456789+-n'
const subscripts = '₀₁₂₃₄₅₆₇₈₉ₙ', plainLow = '0123456789n'
const map = (text: string, from: string, to: string): string => [...text].map(c => to[from.indexOf(c)] ?? c).join('')
const greek: Record<string, string> = { π: 'pi', α: 'alpha', β: 'bêta', γ: 'gamma', Δ: 'delta', '∆': 'delta', δ: 'delta', ε: 'epsilon', θ: 'thêta', λ: 'lambda', μ: 'mu', ρ: 'rho', σ: 'sigma', τ: 'tau', φ: 'phi', ω: 'oméga', Ω: 'oméga' }
const vulgar: Record<string, string> = { '½': '1/2', '⅓': '1/3', '⅔': '2/3', '¼': '1/4', '¾': '3/4', '⅕': '1/5', '⅖': '2/5', '⅗': '3/5', '⅘': '4/5', '⅙': '1/6', '⅛': '1/8', '⅜': '3/8', '⅝': '5/8', '⅞': '7/8' }
const letter = '[A-Za-zπαβγΔ∆δεθλμρστφω]'
const edge = '(?<![\\p{L}\\p{N}_])'

const escape = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&')

function applyDictionary(text: string, dictionary: SpeechEntry[]): string {
  const entries = dictionary.filter(e => e.write.trim() && e.say.trim()).sort((a, b) => b.write.length - a.write.length)
  if (!entries.length) return text
  const boundary = (word: string): string => {
    const start = /^[\p{L}\p{N}]/u.test(word) ? edge : '', end = /[\p{L}\p{N}]$/u.test(word) ? '(?![\\p{L}\\p{N}_])' : ''
    return start + escape(word) + end
  }
  // Un seul passage : le résultat d’une règle n’est pas repris par une autre.
  const pattern = new RegExp(entries.map(e => `(${boundary(e.write.trim())})`).join('|'), 'giu')
  return text.replace(pattern, (...args) => entries[args.slice(1, entries.length + 1).findIndex(v => v !== undefined)].say.trim())
}

/** Remplace l’argument parenthésé qui suit un symbole. Gère les parenthèses imbriquées. */
function unwrap(text: string, open: number): { inside: string; end: number } | null {
  let depth = 0
  for (let i = open; i < text.length; i++) {
    if (text[i] === '(') depth++
    else if (text[i] === ')' && --depth === 0) return { inside: text.slice(open + 1, i), end: i + 1 }
  }
  return null
}
function prefixed(text: string, head: RegExp, say: (match: RegExpExecArray, argument: string) => string): string {
  let out = '', rest = text
  for (let guard = 0; guard < 2000; guard++) {
    const found = head.exec(rest)
    if (!found) break
    const after = found.index + found[0].length
    const skip = /^[ \u00a0]*/u.exec(rest.slice(after))![0].length
    let argument: string, end: number
    if (rest[after + skip] === '(') {
      const group = unwrap(rest, after + skip)
      if (!group) { out += rest.slice(0, after); rest = rest.slice(after); continue }
      argument = group.inside; end = group.end
    } else {
      const simple = new RegExp(`^(?:${num}(?:${letter}(?!\\p{L}))?|${letter}(?!\\p{L})[₀-₉]*)[²³⁴-⁹ⁿ]*`, 'u').exec(rest.slice(after + skip))
      if (!simple) { out += rest.slice(0, after); rest = rest.slice(after); continue }
      argument = simple[0]; end = after + skip + argument.length
    }
    out += rest.slice(0, found.index)
    // L’argument est relu : il peut contenir la même fonction.
    rest = say(found, argument) + rest.slice(end)
  }
  return out + rest
}

const power = (raw: string): string => {
  const exponent = raw.replace(/^\+/u, '')
  if (exponent === '2') return ' carré'
  if (exponent === '3') return ' cube'
  return ' exposant ' + exponent.replace(/^[-−]/u, 'moins ')
}
const denominators: Record<string, string> = { 2: 'demi', 3: 'tiers', 4: 'quart', 5: 'cinquième', 6: 'sixième', 7: 'septième', 8: 'huitième', 9: 'neuvième', 10: 'dixième' }

const numberWord = `(?:${units.join('|')}|vingts?|trente|quarante|cinquante|soixante|septante|nonante|cents?|mille|virgule)`
/**
 * Orthographe destinée au moteur vocal. En calcul, « plus » se dit « plusse » et la lettre y se dit « i grec ».
 * À ne pas afficher : l’aperçu montre le résultat de speak().
 */
export function phonetic(text: string): string {
  const term = `(?:${numberWord}|[A-Za-z]|pi|alpha|bêta|delta|thêta|lambda|oméga|carré|cube)`
  return text
    .replace(new RegExp(`(?<![\\p{L}\\p{N}'’])y(?= (?:égale|plus|moins|fois|carré|cube|exposant|divisé|sur|inférieur|supérieur|différent|tend)(?!\\p{L}))`, 'gu'), 'i grec')
    .replace(new RegExp(`(?<=(?<!\\p{L})${term},? )plus(?= (?:${numberWord}|[A-Za-z]|pi|alpha|bêta|delta|racine|logarithme|L N|sinus|cosinus|tangente|i grec)(?!\\p{L}))`, 'gu'), 'plusse')
    .replace(/(?<=tend vers )plus(?= l’infini)/gu, 'plusse')
}

export function speak(source: string, settings: SpeechSettings = defaultSpeech): string {
  if (!settings.enabled) return source
  const { tens } = settings
  const words = (value: string): string => numberWords(value, tens)
  let t = applyDictionary(source.normalize('NFC'), settings.dictionary)
  t = t.replace(/[½⅓⅔¼¾⅕⅖⅗⅘⅙⅛⅜⅝⅞]/gu, c => vulgar[c])

  // Dates et heures avant les fractions et les unités.
  const months = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre']
  t = t.replace(/(?<![\d/])(\d{1,2})\/(\d{1,2})\/(\d{4})(?![\d/])/gu, (all, d: string, m: string, y: string) => months[+m - 1] ? `${+d === 1 ? 'premier' : +d} ${months[+m - 1]} ${y}` : all)
  t = t.replace(/(?<![\p{L}\d])(\d{1,2})\s?h\s?(\d{2})(?![\p{L}\d])/gu, (_all, h: string, m: string) => `${+h === 1 ? 'une heure' : +h + ' heures'}${+m ? ' ' + +m : ''}`)

  // Quantités avec unité. Une lettre seule collée au nombre (3m) reste une inconnue.
  t = t.replace(new RegExp(`(?<![\\p{L}\\d_])(${num})([ \\u00a0\\u202f]*)(${unitPattern})(?![\\p{L}\\p{N}²³/·])`, 'gu'), (all, n: string, gap: string, u: string) => {
    if (!gap && /^[A-Za-z]$/u.test(u)) return all
    const [one, many, feminine] = unitWords[u]
    const value = readable(n)
    return (feminine && value === 1 ? 'une' : words(n)) + ' ' + (value >= 2 ? many : one)
  })

  // Fonctions, de la plus précise à la plus générale.
  const low = `(?:([₀-₉ₙ]+)|_\\{?([\\da-zA-Z]+)\\}?)`
  t = prefixed(t, new RegExp(`${edge}log${low}`, 'u'), (m, x) => ` logarithme de ${x} dans la base ${m[1] ? map(m[1], subscripts, plainLow) : m[2]} `)
  t = prefixed(t, new RegExp(`${edge}log(?![\\p{L}\\p{N}_₀-₉])`, 'u'), (_m, x) => ` logarithme de ${x} `)
  t = prefixed(t, new RegExp(`${edge}ln(?![\\p{L}\\p{N}_])`, 'u'), (_m, x) => ` L N de ${x} `)
  t = t.replace(new RegExp(`${edge}ln(?![\\p{L}\\p{N}_])`, 'gu'), 'L N')
  t = t.replace(new RegExp(`${edge}lim(?:ite)?[ _]*[({]?\\s*(${letter})\\s*(?:→|->)\\s*([+−-]?)\\s*(∞|${num}|${letter})\\s*[)}]?`, 'gu'),
    (_all, x: string, sign: string, target: string) => `limite, quand ${x} tend vers ${sign === '+' ? 'plus ' : sign ? 'moins ' : ''}${target}, de `)
  for (const [short, long] of [['sin', 'sinus'], ['cos', 'cosinus'], ['tan', 'tangente'], ['tg', 'tangente'], ['cotg', 'cotangente'], ['exp', 'exponentielle']]) {
    t = prefixed(t, new RegExp(`${edge}${short}(?![\\p{L}\\p{N}_])`, 'u'), (_m, x) => ` ${long} de ${x} `)
  }
  t = prefixed(t, /∛/u, (_m, x) => ` racine cubique de ${x} `)
  t = prefixed(t, /√/u, (_m, x) => ` racine carrée de ${x} `)
  t = t.replace(new RegExp(`${edge}([fghFGH])(['’′]{0,2})\\((${letter}|[+−-]?${num})\\)`, 'gu'), (_all, f: string, prime: string, x: string) => `${f}${prime.length === 2 ? ' seconde' : prime ? ' prime' : ''} de ${x}`)
  t = t.replace(/\|([^|\n]{1,40})\|/gu, ' valeur absolue de $1 ')

  // Puissances et indices.
  t = t.replace(new RegExp(`\\)([${superscripts}]+)`, 'gu'), (_all, p: string) => '), le tout' + power(map(p, superscripts, plain)))
  t = t.replace(new RegExp(`([\\p{L}\\p{N}])([${superscripts}]+)`, 'gu'), (_all, base: string, p: string) => base + power(map(p, superscripts, plain)) + ' ')
  t = t.replace(/([\p{L}\p{N})])\^(?:\{([^}]{1,12})\}|\(([^)]{1,12})\)|([+−-]?[\p{L}\p{N}]+))/gu, (_all, base: string, a?: string, b?: string, c?: string) => (base === ')' ? '), le tout' : base) + power((a ?? b ?? c)!) + ' ')
  t = t.replace(new RegExp(`([\\p{L}])([${subscripts}]+)`, 'gu'), (_all, base: string, p: string) => `${base} ${map(p, subscripts, plainLow)} `)

  // Fractions : nombres, lettres seules ou parenthèses de part et d’autre.
  const side = `(?:\\([^()\\n]{1,40}\\)|${num}(?:${letter}(?!\\p{L}))?|${letter}(?!\\p{L}))`
  t = t.replace(new RegExp(`(?<![\\p{L}\\d/])(${side})[ ]?/[ ]?(${side})(?![\\p{L}\\d/])`, 'gu'), (_all, a: string, b: string) => {
    if (settings.fractions === 'quarts' && /^\d+$/u.test(a) && denominators[b]) {
      const plural = +a > 1 && b !== '3' ? 's' : ''
      return `${a} ${denominators[b]}${plural}`
    }
    return `${a} sur ${b}`
  })

  // Produit implicite : 2x, 3ab. Les ordinaux et les heures gardent leur lettre.
  t = t.replace(/(?<![\p{L}\d.,])(\d+)(ers?|res?|nde?|es?|ème|èmes)(?!\p{L})/gu, (all, n: string, suffix: string) => ordinal(+n, suffix, tens) ?? all)
  t = t.replace(new RegExp(`(\\d)(${letter}{1,3})(?!\\p{L})`, 'gu'), (_all, d: string, v: string) => `${d} ${[...v].join(' ')}`)
  t = t.replace(/(\d)\(/gu, '$1 fois (').replace(/\)\(/gu, ') fois (')

  // Opérateurs. Le trait d’union des mots et des périodes (2025-2026) n’est pas un moins.
  const symbols: [RegExp, string][] = [
    [/±/gu, ' plus ou moins '], [/⇔/gu, ' équivaut à '], [/⇒/gu, ' implique '], [/≠/gu, ' différent de '], [/≈/gu, ' environ égal à '], [/≤|<=/gu, ' inférieur ou égal à '], [/≥|>=/gu, ' supérieur ou égal à '],
    [/(?<=\s|\d|\p{L}|\))<(?=\s|\d|−|-)/gu, ' inférieur à '], [/(?<=\s|\d|\p{L}|\))>(?=\s|\d|−|-)/gu, ' supérieur à '], [/=/gu, ' égale '], [/→/gu, ' donne '],
    [/[×·⋅]|(?<=[\p{L}\d)])\s*\*\s*(?=[\p{L}\d(])/gu, ' fois '], [/÷/gu, ' divisé par '], [/\+/gu, ' plus '], [/−/gu, ' moins '],
    [/(?<=[\p{L}\d)]\s)-(?=\s?[\p{L}\d(])(?=\s|\d)/gu, ' moins '], [/(?<![\p{L}\d)-])-(?=\d)/gu, ' moins '], [/(?<=\d)-(?=\d)/gu, ' à '],
    [/∞/gu, ' l’infini '], [/∫/gu, ' intégrale de '], [/∑/gu, ' somme de '], [/∈/gu, ' appartient à '], [/∉/gu, ' n’appartient pas à '], [/∀/gu, ' pour tout '], [/∃/gu, ' il existe '], [/⊥/gu, ' perpendiculaire à '], [/∥/gu, ' parallèle à '], [/%/gu, ' pour cent ']
  ]
  for (const [pattern, say] of symbols) t = t.replace(pattern, say)
  t = t.replace(/[πα-ωΔ∆Ω]/gu, c => greek[c] ? ` ${greek[c]} ` : c)

  // Nombres restants, puis nombres déjà écrits en lettres selon l’usage choisi.
  t = t.replace(new RegExp(`(?<![\\p{L}\\d])${num}(?![\\d])`, 'gu'), (n: string, at: number, all: string) => {
    if (n === '1' && /^[ \u00a0](?:heures?|minutes?|secondes?|fois|tonnes?|personnes?|équations?|droites?|fonctions?|scènes?|unités?)(?!\p{L})/u.test(all.slice(at + 1))) return 'une'
    return words(n)
  })
  if (tens === 'septante') {
    t = t.replace(/(?<!\p{L})(soixante|quatre-vingt)(?:-| et )(dix-sept|dix-huit|dix-neuf|dix|onze|douze|treize|quatorze|quinze|seize)(?!\p{L}|-\p{L})/giu, (_all, base: string, u: string) => {
      const n = units.indexOf(u.toLowerCase()) - 10
      return below100((base.toLowerCase() === 'soixante' ? 70 : 90) + n, tens, true)
    })
  }
  // Les parenthèses mathématiques deviennent de courtes pauses.
  t = t.replace(/[()]/gu, ', ')
  return t.replace(/[ \u00a0\u202f]+/gu, ' ').replace(/(?: ?, ?)+(?=[.,;:?!])/gu, '').replace(/ +([.,])/gu, '$1').replace(/,(?:\s*,)+/gu, ',').replace(/(^|\n)[ ,]+/gu, '$1').replace(/[ ,]+(?=\n|$)/gu, '')
}

function readable(value: string): number {
  return Number(value.replace(/[ \u00a0\u202f]/gu, '').replace(',', '.'))
}
function ordinal(n: number, suffix: string, tens: SpeechSettings['tens']): string | null {
  if (n === 1) return /^r|^ère/u.test(suffix) ? 'première' : /^er/u.test(suffix) ? 'premier' : null
  if (!/^(?:e|es|ème|èmes|nde?)$/u.test(suffix) || n < 2 || n > 999) return null
  const cardinal = integerWords(String(n), tens)
  const root = cardinal.endsWith('cinq') ? cardinal + 'u' : cardinal.endsWith('neuf') ? cardinal.slice(0, -1) + 'v' : cardinal.replace(/(?:e|s)$/u, m => /(?:trois|six|dix)$/u.test(cardinal) ? m : '')
  return root + 'ième'
}
