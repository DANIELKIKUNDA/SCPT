import {splitForVoice} from '../../shared/atelier-timing'
import {addition,displacement,beam,guide,animateAt,clock,stops} from './atelier'
import {describe,it,expect} from 'vitest'
import {valves,induction,cantilever,topics,run,draw,suggest,preset,decode,marker,piston} from './atelier'
describe('Ateliers',()=>{
 it.each([0,1,2])('interprète le calcul et la sortie %i',id=>{
   expect(run(id,preset(id).code.replace('20','30')).at(-1)?.output).toBe('450')
 })
 it('refuse les appels, variables inconnues et débordements',()=>{
   for(const code of ['print(x)','v = open("d")','x = 9999999 * 2','x = 1 / 0','v = 2\nv = inconnu','x = -2--4']){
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
   expect(['Java','Python','JavaScript','moteur thermique','culasse','stator','relais','loi d’Ohm','poutre','MRU','fonction affine','molécule','poumon','longitude','Congo','alésage','pignon','charge décentrée','transformateur','binaire','vérin','arbre à cames','glissement','encastrement'].map(suggest)).toEqual(topics.map((_,i)=>i))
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

describe('Sciences appliquées',()=>{
 it('convertit les millimètres cubes en centimètres cubes',()=>{
   expect(displacement(80,90)).toBeCloseTo(452.389,3)
   expect(displacement(60,80)).toBeCloseTo(displacement(30,80)*4)
 })
 it('équilibre toutes les charges et les moments',()=>{
   for(let f=1;f<=40;f++)for(let d=5;d<=55;d++){
     const {left,right,moment,x}=beam(f,d)
     expect(left+right).toBeCloseTo(f)
     expect(right*6).toBeCloseTo(f*x)
     expect(moment).toBeCloseTo(right*(6-x))
   }
 })
 it('additionne les 256 couples de quatre bits avec retenue',()=>{
   for(let a=0;a<=15;a++)for(let b=0;b<=15;b++){
     const bits=addition(a,b)
     expect(bits.reduce((v,r,i)=>v+(r.bit<<i),16*bits[3].carry)).toBe(a+b)
   }
 })
 it.each([[15,'452,39'],[16,'300 tr/min'],[17,'16 kN·m'],[18,'12 V'],[19,'10100'],[20,'400 N']] as const)('affiche le résultat du modèle %i',(id,result)=>{
   expect(draw(preset(id),1).shapes.map(s=>s.content).join(' ').replace(/\s+/g,' ')).toContain(result)
 })
})

describe('Direction artistique',()=>{
 it('préserve le contenu, le style et les repères mesurés',()=>{
   const lab=preset(16)
   const look={heading:'Vitesse',question:'Qui tourne vite ?',brand:'Atelier B',accent:'iris',cinema:true} as const
   const data={...lab,look,partMs:guide(lab).map(()=>2000)}
   expect(decode(marker+JSON.stringify(data))).toEqual(data)
   for(const portrait of [true,false]){
     const svg=JSON.stringify(draw(data,.5,portrait))
     for(const s of ['Vitesse','Qui tourne vite','Atelier B','#c7afff'])expect(svg).toContain(s)
   }
   for(const bad of [{heading:12},{accent:'constructor'},{brand:'x'.repeat(23)},{cinema:0}]){
     expect(decode(marker+JSON.stringify({...data,look:{...look,...bad}}))).toBeNull()
   }
 })
})

describe('Machines et structures',()=>{
 it('sépare les deux levées sur 720 degrés',()=>{
  expect(valves(.125,8)).toEqual({intake:8,exhaust:0,degrees:90})
  expect(valves(.875,8)).toEqual({intake:0,exhaust:8,degrees:630})
  for(const t of [0,.25,.5,.75,1])expect(valves(t,8).intake+valves(t,8).exhaust).toBe(0)
 })
 it('calcule le glissement avec deux paires de pôles',()=>{
  expect(induction(50,4)).toEqual({sync:1500,rotor:1440})
 })
 it('respecte la loi cubique en unités SI',()=>{
  expect(cantilever(2,3).moment).toBe(6)
  expect(cantilever(2,3).mm).toBeCloseTo(10.7143,4)
  expect(cantilever(2,4).mm).toBeCloseTo(8*cantilever(2,2).mm)
 })
})
