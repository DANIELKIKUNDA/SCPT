import { describe, expect, it } from 'vitest'
import { analyse, keyTerms } from './insights'
import { displayText, propose, revise, selectVisual } from './storyboard'
import { readLesson } from '../../../../remotion/scenes/lesson'
import { readMotion } from '../../../../remotion/scenes/mru'

const examples=[
  ['MRU','MRU : x₀ = 50 m, v = +72 km/h, t = 15 s'],
  ['Équation','Résoudre : 3x − 5 = 16'],
  ['Graphique','Graphique : Mesures\nTemps (s) ; Position (m)\n0 ; 10\n2,5 ; 30'],
  ['Solide 3D','Pavé droit de 6 cm × 4 cm × 3 cm'],
  ['Optique','Angle d’incidence = 40°'],
  ['Question','Quelle est la vitesse ?\nRéponse : 20 m/s\nExplication : 72 ÷ 3,6 = 20.'],
  ['Comparaison','Comparaison : Mesures\nMasse : En kilogrammes.\nPoids : En newtons.\nÀ retenir : Les unités diffèrent.'],
  ['Synthèse','À retenir : MRU\nTrajectoire rectiligne.\nVitesse constante.\nAccélération nulle.']
]
describe('analyse pédagogique locale',()=>{
  it.each(examples)('propose %s sans écraser le texte', (name,text)=>{
    const rows=propose([{text,origin:'Page 2'}],130)
    expect(rows.length).toBe(1)
    expect(displayText(rows[0])).toBe(text)
    const selected=selectVisual(rows[0],true)
    expect(selected.visual?.name).toBe(name)
    expect(selected.voice).toBe(text)
    const value=displayText(selected)
    if(name==='MRU') expect(readMotion(value)?.seconds).toBe(15)
    else expect(readLesson(value)?.format).toBe(name)
    const restored=selectVisual(selected,false)
    expect(restored.seconds).toBe(rows[0].seconds)
    expect(displayText(restored)).toBe(text)
  })
  it('retire une proposition périmée et préserve les corrections orales',()=>{
    const row=propose([{text:'−x + 4 = 7',origin:'Page 1'}],130)[0]
    const accepted=revise(selectVisual(row,true),{voice:'Considérons cette équation.'})
    expect(accepted.visual?.lesson?.lines).toEqual(['-1','4','7'])
    const changed=revise(accepted,{screen:'x = 1'})
    expect(displayText(changed)).toBe('x = 1')
    expect(changed.seconds).toBe(row.seconds)
    expect(changed.voice).toBe(accepted.voice)
  })
  it('ne complète jamais les données absentes ou incompatibles',()=>{
    for(const s of ['x₀ = 50 m, v = 72 km/h','x₀ = 50 m, v = 72 m/s, t = 15 s',
      'Pavé droit 5 × 4 × 2 m','Angle d’incidence = 91°','3x² + 2 = 0',
      'Graphique : Test\nx ; y\n2 ; 5\n1 ; 3','Masse ?','Quelle est la vitesse ?\nRéponse : 20 m/s',
      'Une équation 3x + 1 = 4 puis 5x = 7']) expect(analyse(s).visual).toBeUndefined()
  })
  it('reconnaît les décimales françaises et ne confond pas deux sources',()=>{
    const text='x₀ = 0 m ; v = −3,6 km/h ; t = 8 s'
    const rows=propose([{origin:'Page 1',text},{origin:'Page 2',text:'Pourquoi ?'}],130)
    expect(selectVisual(rows[0],true).visual?.motion?.kmh).toBe(-3.6)
    expect(rows[1].origin).toBe('Page 2')
  })
  it('classe les termes présents par fréquence',()=>{
    expect(keyTerms('Le mouvement de la voiture. La voiture roule.')[0]).toBe('voiture')
    expect(analyse('Quelle distance ?').intent).toBe('Interroger')
  })
})
