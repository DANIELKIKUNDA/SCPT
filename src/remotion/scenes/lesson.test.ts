import { describe, expect, it } from 'vitest'
import { examples, formats, readLesson, encodeLesson, stageAt, validLesson, wrap } from './lesson'

describe('Modèles pédagogiques', () => {
  it.each(formats)('conserve le modèle %s', format => {
    expect(readLesson(encodeLesson(examples[format]))).toEqual(examples[format])
  })
  it('masque la réponse jusqu’au délai prévu', () => {
    expect(stageAt(examples.Question, 5.99)).toBe(0)
    expect(stageAt(examples.Question, 6)).toBe(1)
  })
  it('répartit les idées sur toute la scène', () => {
    for (const model of [examples.Comparaison, examples.Synthèse]) {
      expect([0,5.9,6,11.9,12,18].map(t=>stageAt(model,t))).toEqual([0,0,1,1,2,2])
    }
  })
  it('protège le temps de lecture et les champs obligatoires', () => {
    expect(validLesson({...examples.Question,delay:13})).toBe(false)
    expect(validLesson({...examples.Question,lines:['a',' ','b']})).toBe(false)
    expect(validLesson({...examples.Question,lines:['a','b','x'.repeat(97)]})).toBe(false)
  })
  it('ignore le texte libre et les données endommagées', () => {
    for (const value of ['Bonjour', 'SCPT-LEÇON/1 {', 'SCPT-LEÇON/1 {}', 'SCPT-LEÇON/1 null']) {
      expect(readLesson(value)).toBeNull()
    }
  })
  it('conserve les mots longs et les caractères composés de deux unités UTF-16', () => {
    expect(wrap('🐘🐘🐘 école',2)).toEqual(['🐘🐘','🐘','éc','ol','e'])
  })
})
