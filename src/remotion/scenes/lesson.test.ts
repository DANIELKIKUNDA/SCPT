import { describe, expect, it } from 'vitest'
import { cuboid, equation, numeric, points, interpolatePoint, examples, formats, readLesson, encodeLesson, stageAt, validLesson, wrap } from './lesson'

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


describe('Modèles scientifiques', () => {
  it('résout les équations avec une fraction irréductible', () => {
    expect(equation(-6,2,6)[3]).toBe('x = -2 / 3')
    expect(equation(3,-5,16)[3]).toBe('x = 7')
    expect(equation(5,3,3)[3]).toBe('x = 0')
  })
  it('traite les deux cas sans terme en x', () => {
    expect(equation(0,7,7)[3]).toBe('Tout réel convient')
    expect(equation(0,3,5)[3]).toBe('Aucune solution')
  })
  it('respecte les intervalles irréguliers et les nombres français', () => {
    const data=points('-2 ; 0\n0 ; 1,5\n6 ; 7,5')
    expect(interpolatePoint(data,0.5)).toMatchObject({x:2,y:3.5})
    expect(numeric('−2,25')).toBe(-2.25)
  })
  it('refuse les abscisses ambiguës et les expressions', () => {
    expect(points('3;5\n3;4')).toEqual([])
    expect(points('1;2\n2;2+2')).toEqual([])
    expect(points('2;1\n1;4')).toEqual([])
  })
  it('préserve les sommets et la profondeur du solide', () => {
    for (const angle of [0,0.5,Math.PI,2*Math.PI]) {
      const faces=cuboid(6,4,3,angle)
      expect(faces.length).toBe(6)
      expect(new Set(faces.flatMap(f=>f.vertices)).size).toBe(8)
      expect(faces[0].depth < faces[5].depth).toBe(true)
    }
  })
  it('borne les valeurs de la simulation', () => {
    expect(validLesson({...examples.Optique,lines:['86']})).toBe(false)
    expect(validLesson({...examples.Optique,lines:['0']})).toBe(true)
    expect(validLesson({...examples['Solide 3D'],lines:['6','0','3']})).toBe(false)
  })
})
