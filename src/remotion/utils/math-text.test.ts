import { describe, expect, it } from 'vitest'
import { fitMath, hasMath, layoutMath, markMath, mathNodes, plainMath } from './math-text'
const show = (nodes: ReturnType<typeof mathNodes>): string => nodes.map(n => n.kind === 'text' ? n.value : n.kind === 'root' ? `√[${show(n.body)}]` : `{${show(n.top)}|${show(n.bottom)}}`).join('')
const read = (text: string): string => show(mathNodes(markMath(text)))
describe('fractions et racines', () => {
  it('dessine les écritures de classe', () => {
    expect(read('x = (−b ± √Δ) / 2a')).toBe('x = {−b ± √[Δ]|2a}')
    expect(read('x₁ = 3/4 et x₂ = −1/2.')).toBe('x₁ = {3|4} et x₂ = −{1|2}.')
    expect(read('R = U/I, sin x = a/c')).toBe('R = {U|I}, sin x = {a|c}')
    expect(read('(a + b)/(c − d) et √(x² + 1) et √16')).toBe('{a + b|c − d} et √[x² + 1] et √[16]')
    expect(read('V = π D² C / 4 et nₛ = 60 f / 2')).toBe('V = {π D² C|4} et nₛ = {60 f|2}')
    expect(read('Élève A 3/4, il a 1/2')).toBe('Élève A {3|4}, il a {1|2}')
    expect(read('(x + 1)²/4')).toBe('{(x + 1)²|4}')
    expect(read('((a + b)/2 + 1)/3')).toBe('{{a + b|2} + 1|3}')
    expect(read('f(x) = (2x + 1)/x')).toBe('f(x) = {2x + 1|x}')
  })
  it('laisse les unités, les dates et les mots tels quels', () => {
    for (const s of ['La vitesse est de 5 m/s ou 18 km/h.', 'Cb = 0,1 mol/L', 'Le 30/06/1960', 'Année 2026/2027', 'et/ou', 'https://volcanotech.app/a/b', 'f(x) = 2(x + 1)', '600 tr/min', '(voir page 3)', '/ seul', 'a//b']) { expect(hasMath(markMath(s)), s).toBe(false); expect(markMath(s)).toBe(s) }
  })
  it('garde la fraction en un seul mot et rend le texte d’origine', () => {
    expect(markMath('soit (a + b) / 2 mètres').split(/\s+/u)).toHaveLength(3)
    expect(plainMath(markMath('x = 3/4'))).toBe('x = 3/4')
  })
  it('place la barre entre le numérateur et le dénominateur, sans dépasser', () => {
    const m = layoutMath(markMath('1/2'), 40), [top, bottom, bar] = m.marks
    if (top.kind !== 'text' || bottom.kind !== 'text' || bar.kind !== 'line') throw Error()
    expect(top.y).toBeLessThan(bar.y1); expect(bottom.y - bottom.size * .72).toBeGreaterThan(bar.y1)
    const fit = fitMath(markMath('(1234567 + 89)/2'), 60, 200, 50)
    expect(fit.width).toBeLessThanOrEqual(201); expect(fit.up + fit.down).toBeLessThanOrEqual(50.5)
  })
})
