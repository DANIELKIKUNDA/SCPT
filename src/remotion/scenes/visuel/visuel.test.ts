import { describe, expect, it } from 'vitest'
import { catalogue, decodeVisuel, detect, drawVisuel, encodeVisuel, model, progressAt, suggestFor, visuelIssue, visuelNarration } from './index'
import { compile } from './maths'

const texts = (v: Parameters<typeof drawVisuel>[0], p = 1) => drawVisuel(v, p).shapes.map(s => s.content ?? '').join(' ')

describe('modèles', () => {
  it.each(catalogue)('$name : dessin complet, sans valeur absente', ({ kind, sample }) => {
    expect(visuelIssue(kind, sample)).toBe('')
    expect(detect(sample)?.kind).toBe(kind)
    const steps = model(kind, sample).steps
    expect(steps.length).toBeGreaterThan(1); expect(steps.length).toBeLessThanOrEqual(8)
    for (const portrait of [false, true]) for (let p = 0; p <= 1; p += .05) {
      const { shapes } = drawVisuel({ kind, source: sample }, p, portrait), dump = JSON.stringify(shapes)
      expect(dump).not.toMatch(/NaN|undefined|Infinity|:null/u)
    }
    expect(visuelNarration({ kind, source: sample })).not.toMatch(/NaN|undefined/u)
  })
  it('se sauvegarde, se relit et refuse un texte abîmé', () => {
    const v = { kind: 'atome' as const, source: 'Atome : sodium, Z = 11', brand: 'PROF DANIEL' }
    expect(decodeVisuel(encodeVisuel(v))).toEqual(v)
    expect(decodeVisuel('SCPT-VISUEL/1 {"kind":"constructor","source":"x"}')).toBeNull()
    expect(decodeVisuel('SCPT-VISUEL/1 {')).toBeNull()
    expect(decodeVisuel(encodeVisuel({ ...v, partMs: [1, 2] }))?.partMs).toBeUndefined()
  })
  it('suit la voix mesurée', () => {
    const source = 'Mitose : 2n = 4', n = model('cellule', source).steps.length, partMs = Array(n).fill(1000); partMs[0] = 1000 * n
    expect(progressAt({ kind: 'cellule', source, partMs }, .25).step).toBe(0)
    expect(progressAt({ kind: 'cellule', source, partMs }, 1).step).toBe(n - 1)
  })
})
describe('exactitude', () => {
  it('calcule sans exécuter de code', () => {
    expect(compile('x² − 4x + 3')(5)).toBe(8); expect(compile('log₂(x)')(32)).toBeCloseTo(5); expect(compile('2x(x+1)')(3)).toBe(24)
    for (const bad of ['process.exit()', 'x;1', 'constructor', '(x', 'x+']) expect(() => compile(bad), bad).toThrow()
  })
  it('résout le second degré dans les trois cas', () => {
    expect(visuelNarration({ kind: 'quadratique', source: 'x² − 5x + 6 = 0' })).toMatch(/solutions sont 3 et 2/u)
    expect(visuelNarration({ kind: 'quadratique', source: 'x² − 4x + 4 = 0' })).toMatch(/double/iu)
    expect(visuelNarration({ kind: 'quadratique', source: 'x² + x + 1 = 0' })).toMatch(/aucune|pas de/iu)
  })
  it('répond aux requêtes SQL sur les vraies lignes', () => {
    const t = 'Table E : Id, Nom, Note\n1, Ana, 40\n2, Ben, 80\nRequête : '
    const out = texts({ kind: 'sql', source: t + 'SELECT Nom FROM E WHERE Note > 50' }, 1)
    expect(out).toContain('Ben')
    expect(visuelIssue('sql', t + 'SELECT Age FROM E')).not.toBe('')
    expect(visuelIssue('sql', t + 'DELETE FROM E')).not.toBe('')
  })
  it('refuse une écriture comptable qui ne balance pas', () => {
    expect(visuelIssue('journal', 'Journal : Achat\nDébit 601 Achats : 500\nCrédit 571 Caisse : 400')).not.toBe('')
  })
  it('n’invente pas la réponse d’un QCM', () => {
    const v = { kind: 'qcm' as const, source: 'Question : 3 + 4 ?\nA. 6\nB. 7\nC. 8' }
    expect(visuelIssue(v.kind, v.source) || visuelNarration(v)).not.toMatch(/réponse est|bonne réponse : B/iu)
  })
  it('ne dessine pas un élément contraire à son numéro', () => { expect(visuelIssue('atome', 'Atome : sodium, Z = 12')).not.toBe('') })
})
describe('reconnaissance dans un cours', () => {
  it('ne prend pas une phrase ordinaire pour un schéma', () => {
    for (const s of ['La classe est calme ce matin.', 'Table des matières : chapitre 1, chapitre 2', 'Le courant électrique : définition et effets.', 'Exercice : calculer la masse.', 'Question : pourquoi le ciel est-il bleu ?'])
      expect(detect(s)?.visuel, s).toBeUndefined()
    for (const s of ['Il a mis toute son énergie.', 'La fonction du cœur est de pomper le sang.', 'Le prix y est élevé.']) expect(suggestFor(s), s).toBeNull()
  })
  it('propose un schéma pour une notion citée', () => {
    expect(suggestFor('La méiose produit quatre cellules.')?.source).toMatch(/Méiose/u)
    expect(suggestFor('Soit la fonction f(x) = x² − 2x, étudions-la.')?.kind).toBe('courbe')
    expect(suggestFor('L’atome de carbone possède six électrons.')?.kind).toBe('atome')
  })
})
