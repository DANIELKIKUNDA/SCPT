import {describe,it,expect} from 'vitest'
import {marker,preset} from '../../../../remotion/scenes/atelier'
import {suggestQuestions} from './classroom-suggestions'

const text=(narrationTexte:string)=>({narrationTexte,titre:null,texteAffiche:null})
const lab=(id:number)=>({...text(''),texteAffiche:marker+JSON.stringify(preset(id))})
describe('Préparation de la classe',()=>{
 it.each([[7,'2 A'],[9,'300 m'],[15,'452,39 cm³'],[16,'300 tr/min'],[18,'12 V']] as const)('calcule les cinq étapes de l’atelier %i',(id,result)=>{
  const [course,extra]=suggestQuestions(lab(id))
  expect(course.answer.split('\n')).toHaveLength(5)
  expect(course.answer).toContain(result)
  expect(extra.answer).not.toEqual(course.answer)
  expect(extra.question).not.toEqual(course.question)
 })
 it.each([0,1,2])('explique la sortie du programme %i',id=>{
  expect(suggestQuestions(lab(id))[0].answer).toContain('Console — 300')
 })
 it('conserve une définition mot pour mot',()=>{
  const line='La vitesse est le rapport entre distance et durée.'
  const [item]=suggestQuestions(text(line))
  expect(item.answer).toBe(line)
  expect(item.question).not.toContain('vitesse')
 })
 it('masque toutes les occurrences du même terme',()=>{
  const [item]=suggestQuestions(text('Résistance et résistance.'))
  expect(item.question.toLowerCase()).not.toContain('résistance')
 })
 it('ne présente pas de données internes ni de question sans réponse',()=>{
  expect(suggestQuestions(text('SCPT-LAB/1 {broken}'))).toEqual([])
  expect(suggestQuestions(text('Comment procéder ?'))).toEqual([])
  expect(suggestQuestions(text(''))).toEqual([])
 })
 it('associe une synthèse à la question qui la précède',()=>{
  const q='Que devient le courant ?'
  const [item]=suggestQuestions(text('À retenir : le courant est divisé par deux.'),text(q))
  expect(item.question).toBe(q)
  expect(item.answer).toContain('divisé')
 })
})
