import { describe, expect, it } from 'vitest'
import { estimate, propose, ready } from './storyboard'

describe('scénario pédagogique local', () => {
  const plan = (text:string)=>propose([{origin:'Page 1',text}],130)
  it('sépare les intentions et conserve le contenu',()=>{
    const rows=plan('Observation du trajet.\nQuelle distance ?\nExercice 1\n\nÀ retenir : x = vt')
    expect(rows.map(row=>row.title)).toEqual(['Observation','Question','Exercice','À retenir'])
    expect(rows[3].voice).toBe('À retenir : x = vt')
    expect(rows.every(ready)).toBe(true)
  })
  it('garde les rubriques avec leurs valeurs sans répéter le titre',()=>{
    const rows=plan('Données\nx₀ = 50 m\n\nInconnues\nPosition\n\nFormules\nx(t) = x₀ + vt')
    expect(rows.map(r=>r.title)).toEqual(['Données','Inconnues','Formules'])
    expect(rows.map(r=>r.voice)).toEqual(['x₀ = 50 m','Position','x(t) = x₀ + vt'])
  })
  it('conserve les virgules, les décimales et les unités',()=>{
    expect(plan('v = 3.5 m/s, soit 12,6 km/h')[0].screen).toBe('v = 3.5 m/s, soit 12,6 km/h')
  })
  it('conserve le repère des passages même en sautant une page vide',()=>{
    expect(propose([{origin:'Page 1',text:' '},{origin:'Page 2',text:'Bonjour'}],130)[0].origin).toBe('Page 2')
  })
  it('rejette les plans vides et les lots trop longs sans les tronquer',()=>{
    expect(()=>plan('  ')).toThrow()
    expect(()=>plan('Question ?\n'.repeat(31))).toThrow()
  })
  it('utilise le débit choisi et impose une durée de scène valide',()=>{
    const phrase='mot '.repeat(100)
    expect(estimate(phrase,100)).toBe(61)
    expect(estimate(phrase,160)).toBe(39)
    expect(ready({...plan('Texte')[0],seconds:301})).toBe(false)
  })
})
