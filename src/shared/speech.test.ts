import { describe, expect, it } from 'vitest'
import { defaultSpeech, integerWords, phonetic, speak, type SpeechSettings } from './speech'
const other = (patch: Partial<SpeechSettings>): SpeechSettings => ({ ...defaultSpeech, ...patch })

describe('Façon de lire de l’enseignant', () => {
  it.each([[0, 'zéro'], [21, 'vingt et un'], [70, 'septante'], [71, 'septante et un'], [72, 'septante-deux'], [80, 'quatre-vingts'], [81, 'quatre-vingt-un'], [85, 'quatre-vingt-cinq'], [90, 'nonante'], [91, 'nonante et un'], [95, 'nonante-cinq'], [99, 'nonante-neuf'],
    [100, 'cent'], [180, 'cent quatre-vingts'], [200, 'deux cents'], [272, 'deux cent septante-deux'], [1000, 'mille'], [1975, 'mille neuf cent septante-cinq'], [2026, 'deux mille vingt-six'], [80000, 'quatre-vingt mille'], [200000, 'deux cent mille'],
    [1000000, 'un million'], [3200080, 'trois millions deux cent mille quatre-vingts']])('lit %i', (n, text) => expect(integerWords(String(n))).toBe(text))
  it.each([['2x + 5 = 9', 'deux x plusse cinq égale neuf'], ['y = 3', 'i grec égale trois'], ['x + y = 7', 'x plusse i grec égale sept'], ['72 + 8', 'septante-deux plusse huit'], ['x² + √4', 'x carré plusse racine carrée de quatre'],
    ['Il y a 3 plus grands arbres.', 'Il y a trois plus grands arbres.'], ['Le plus grand', 'Le plus grand'], ['Il n’y a plus de temps', 'Il n’y a plus de temps'], ['Nous sommes deux plus âgés', 'Nous sommes deux plus âgés']])('fait prononcer %s', (written, said) => expect(phonetic(speak(written))).toBe(said))
  it('garde l’usage de France si on le choisit', () => {
    expect([70, 71, 72, 90, 97].map(n => integerWords(String(n), 'soixante-dix'))).toEqual(['soixante-dix', 'soixante et onze', 'soixante-douze', 'quatre-vingt-dix', 'quatre-vingt-dix-sept'])
  })
  it.each([
    ['3,5', 'trois virgule cinq'], ['3,05', 'trois virgule zéro cinq'], ['3,14', 'trois virgule quatorze'], ['12 500 élèves', 'douze mille cinq cents élèves'],
    ['x²', 'x carré'], ['x³', 'x cube'], ['x⁴', 'x exposant quatre'], ['x^2 + 1', 'x carré plus un'], ['10⁻³', 'dix exposant moins trois'], ['2x²', 'deux x carré'],
    ['¾', 'trois sur quatre'], ['3/4', 'trois sur quatre'], ['a/b', 'a sur b'], ['2x + 5 = 9', 'deux x plus cinq égale neuf'], ['x − 3 = 4', 'x moins trois égale quatre'], ['x - 3 = -4', 'x moins trois égale moins quatre'],
    ['√16', 'racine carrée de seize'], ['√(x+1)', 'racine carrée de x plus un'], ['√16 = 4', 'racine carrée de seize égale quatre'],
    ['log₅(32)', 'logarithme de trente-deux dans la base cinq'], ['log_2(8) = 3', 'logarithme de huit dans la base deux égale trois'], ['log(100)', 'logarithme de cent'], ['log 100 = 2', 'logarithme de cent égale deux'],
    ['ln(x)', 'L N de x'], ['ln 2', 'L N de deux'], ['ln(ln(x))', 'L N de L N de x'], ['lim x→0 sin(x)', 'limite, quand x tend vers zéro, de sinus de x'], ['lim x→+∞ f(x)', 'limite, quand x tend vers plus l’infini, de f de x'],
    ['f(x) = 2x + 1', 'f de x égale deux x plus un'], ["f'(x)", 'f prime de x'], ['(a + b)²', 'a plus b, le tout carré'], ['3(x + 2)', 'trois fois, x plus deux'], ['|x|', 'valeur absolue de x'],
    ['18 V ÷ 6 Ω = 3 A', 'dix-huit volts divisé par six ohms égale trois ampères'], ['1 s', 'une seconde'], ['1,5 A', 'un virgule cinq ampère'], ['72 km/h', 'septante-deux kilomètres par heure'], ['25 cm²', 'vingt-cinq centimètres carrés'],
    ['5000 FC', 'cinq mille francs congolais'], ['20 %', 'vingt pour cent'], ['30°', 'trente degrés'], ['14h30', 'quatorze heures trente'], ['30/06/1960', 'trente juin mille neuf cent soixante'],
    ['la 4e et la 1re', 'la quatrième et la première'], ['le 9e et le 5e', 'le neuvième et le cinquième'], ['H₂O', 'H deux O'], ['x₁ < x₂', 'x un inférieur à x deux'], ['x ≥ 2', 'x supérieur ou égal à deux'], ['πr²', 'pi r carré'], ['2πr', 'deux pi r'],
    ['Il a soixante-douze ans et elle quatre-vingt-quinze.', 'Il a septante-deux ans et elle nonante-cinq.'], ['1 heure', 'une heure']
  ])('%s → %s', (written, said) => expect(speak(written)).toBe(said))
  it.each(['Les élèves lisent un roman.', 'Peut-être viendra-t-il après-demain ?', 'Observons ensemble. Que remarquez-vous ?', 'Vrai et/ou faux', 'Quatre-vingts pages, soixante élèves.', 'Dix-huit volts'])('ne change pas « %s »', text => expect(speak(text)).toBe(text))
  it('conserve les paragraphes et les phrases', () => expect(speak('Donc x = 2.\n\nAvez-vous compris ?')).toBe('Donc x égale deux.\n\nAvez-vous compris ?'))
  it('lit les fractions en quarts si on le demande', () => {
    expect(speak('3/4, 1/2 et 2/3', other({ fractions: 'quarts' }))).toBe('trois quarts, un demi et deux tiers')
  })
  it('applique le dictionnaire en priorité, sans toucher l’intérieur des mots', () => {
    const settings = other({ dictionary: [{ write: 'MRU', say: 'mouvement rectiligne uniforme' }, { write: 'ln', say: 'logarithme naturel de' }, { write: '80', say: 'huitante' }] })
    expect(speak('Le MRU, puis 80 et 180.', settings)).toBe('Le mouvement rectiligne uniforme, puis huitante et cent quatre-vingts.')
    expect(speak('ln x', settings)).toBe('logarithme naturel de x')
  })
  it('ne fait rien si l’enseignant le désactive', () => expect(speak('72 = x²', other({ enabled: false }))).toBe('72 = x²'))
  it('reste rapide sur un texte long ou mal formé', () => {
    const start = performance.now()
    for (const text of ['√('.repeat(2000), 'ln '.repeat(3000), '1 + 2 = 3. '.repeat(1500), '(((('.repeat(1000)]) speak(text)
    expect(performance.now() - start).toBeLessThan(4000)
  })
})
