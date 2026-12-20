import {splitForVoice} from '../../shared/atelier-timing'
import {guide,animateAt,clock,stops} from './atelier'
import {describe,it,expect} from 'vitest'
import {topics,run,draw,suggest,preset,decode,marker,piston} from './atelier'
describe('Ateliers',()=>{
 it.each([0,1,2])('interprète le calcul et la sortie %i',id=>{
   expect(run(id,preset(id).code.replace('20','30')).at(-1)?.output).toBe('450')
 })
 it('refuse les appels, variables inconnues et débordements',()=>{
   for(const code of ['print(x)','v = open("d")','x = 9999999 * 2','x = 1 / 0','v = 2\nv = 4','x = -2--4']){
     expect(()=>run(1,code)).toThrow()
   }
 })
 it('respecte les points morts sur deux tours',()=>{
   expect([0,.25,.5,.75,1].map(p=>piston(p).height)).toEqual([-195,-95,-195,-95,-195])
 })
 it('ne casse pas les anciennes scènes',()=>{
   expect(decode('Bonjour')).toBeNull()
   expect(decode(marker+'{}')).toBeNull()
   expect(decode(marker+JSON.stringify({...preset(7),b:0}))).toBeNull()
 })
 it('reconnaît les sujets',()=>{
   expect(['Java','Python','JavaScript','moteur thermique','culasse','stator','relais','loi d’Ohm','poutre','MRU','fonction affine','molécule','poumon','longitude','Congo'].map(suggest)).toEqual(topics.map((_,i)=>i))
   expect(suggest('bonjour')).toBe(-1)
 })
 it('calcule les formules',()=>{
   for(const [id,answer] of [[5,'3000 tr/min'],[7,'2 A'],[8,'10 kN·m'],[9,'300 m']] as const)
     expect(draw(preset(id),1).shapes.map(s=>s.content).join(' ').replace(/\s+/g,' ')).toContain(answer)
 })
 it.each(topics.map((_,id)=>id))('conserve et trace le modèle %i',id=>{
   const lab=preset(id)
   expect(decode(marker+JSON.stringify(lab))).toEqual(lab)
   for(const portrait of [false,true])for(const reduced of [false,true])for(const p of [0,.25,.5,.75,1]){
     expect(JSON.stringify(draw(lab,p,portrait,reduced))).not.toMatch(/NaN|Infinity|:null/)
   }
 })
})

describe('Rythme des ateliers',()=>{
 it('associe quatre mesures aux quatre temps sans modifier les scènes ordinaires',()=>{
   const plan=splitForVoice([{id:'a',text:guide(preset(3)).join('\n'),atelier:true},{id:'b',text:'A\nB'}])
   expect(plan.items.length).toBe(5)
   const values=plan.merge(plan.items.map(({id},i)=>({sceneId:id,dureeMs:1000*(i+1)})))
   expect(values[0]).toEqual({sceneId:'a',dureeMs:10000,partMs:[1000,2000,3000,4000]})
   expect(values[1]).toEqual({sceneId:'b',dureeMs:5000})
   const lab={...preset(3),partMs:values[0].partMs}
   expect(animateAt(lab,.1)).toBe(.25)
   expect(animateAt(lab,.3)).toBe(.5)
   expect(animateAt(lab,.6)).toBe(.75)
   expect(animateAt(lab,1)).toBe(1)
   expect(()=>plan.merge([])).toThrow()
 })
 it('répercute un calcul modifié dans la proposition',()=>{
   expect(guide({...preset(0),code:'int r = 5 * 9;\nSystem.out.println(r);'}).at(-1)).toContain('45')
   expect(guide({...preset(9),a:30,b:15}).at(-1)).toContain('450')
 })
 it('refuse les mesures incomplètes',()=>{
   for(const partMs of [[1,2],[100,-1,200,300],[200,200,200,0]])expect(decode(marker+JSON.stringify({...preset(3),partMs}))).toBeNull()
 })
 it.each(topics.map((_,i)=>i))('suit les étapes de l’atelier %i',id=>{
   const base=preset(id)
   const lab={...base,partMs:guide(base).map((_,i)=>1500+i*300)}
   expect(decode(marker+JSON.stringify(lab))).toEqual(lab)
   clock(lab).forEach((t,i)=>expect(animateAt(lab,t)).toBeCloseTo(stops(lab)[i]))
 })
})
