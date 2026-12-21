import {describe,expect,it} from 'vitest'
import {compose,output} from './course'
import {decode,draw,guide} from '../../../../remotion/scenes/atelier'

describe('Direction audiovisuelle',()=>{
 const read=(text:string)=>compose([{origin:'Page 4',text}],130,true)[0]!
 const cases:[string,number,number,number][]=[
 ['Loi d’Ohm : U = 18 V, R = 6 Ω',7,18,6],
 ['MRU : v = 18 m/s, t = 12 s',9,18,12],
 ['Alésage = 76 mm, course = 80 mm',15,76,80],
 ['Engrenages : menante = 18 dents, menée = 36 dents, 600 tr/min',16,18,36],
 ['Transformateur : primaire = 120 spires, secondaire = 60 spires, 24 V',18,120,60],
 ['Poutre sur deux appuis : charge centrale = 12 kN, portée = 4 m',8,12,4],
 ['Moteur synchrone : f = 50 Hz, 2 paires de pôles',5,50,2],
 ['Latitude = -12°, longitude = 27°',13,-12,27],
 ['y = 2x + 3',10,2,3],
 ['Addition binaire : 1011 + 0110',19,11,6],
 ['Cycle à quatre temps',3,0,0]]
 it.each(cases)('conserve les données de %s',(text,id,a,b)=>{
   const row=read(text)
   const lab=decode(output(row))!
   expect([lab.id,lab.a,lab.b,lab.directed]).toEqual([id,a,b,true])
   expect(guide(lab).join('\n')).toBe(row.voice)
   expect(output({...row,animate:false})).toBe(text)
 })
 it.each(['MRU : v = 90 km/h, t = 3 s','U = 230 V, R = 6 Ω','U = 10 V, R = 0 Ω','Loi d’Ohm : U = 5 V','Le courant traverse une lampe.','Addition binaire : 102 + 1','Alésage = 60 cm, course = 60 mm'])('ne substitue pas de valeurs dans %s',text=>{
   const row=read(text)
   expect(row.animate).toBe(false)
   expect(output(row)).toBe(text)
 })
 it('respecte le rythme mesuré de la voix',()=>{
   const lab={...read(cases[0][0]).lab!,partMs:[7000,3000]}
   for(const portrait of [true,false]){
     const frame=(p:number)=>draw(lab,p,portrait).shapes.map(s=>s.content).join(' ')
     expect(frame(.69)).toContain('Lire les données')
     expect(frame(.70)).toContain('Calculer l’intensité')
     expect(frame(.71)).toContain('3 A')
   }
 })
})