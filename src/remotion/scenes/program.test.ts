import {describe,it,expect} from 'vitest'
import {run,samples} from './program'
import {clock,decode,draw,marker,preset} from './atelier'
describe('Lecture pas à pas',()=>{
 it.each([0,1,2])('trace et relit les trois exemples %i',id=>{
   for(const [i,example] of samples.entries()){
     const lab={...preset(id),code:example[id+1]}
     expect(decode(marker+JSON.stringify(lab))).toEqual(lab)
     const steps=run(id,lab.code)
     expect(steps.at(-1)?.output).toBe(['12   8','7   3','14   20'][i])
     expect(steps[0].output).toBe('')
     for(const p of clock(lab))for(const portrait of [true,false])
       expect(JSON.stringify(draw(lab,p,portrait))).not.toMatch(/NaN|Infinity|:null/)
   }
 })
 it('conserve les instantanés avant une modification',()=>{
   const s=run(0,samples[0][1])
   expect(s[2].before).toBe(8)
   expect(s[2].variables).toBe('a = 12   b = 8')
   expect(s[1].variables).toBe('a = 8   b = 8')
 })
 it('respecte le reste signé et la division entière',()=>{
   expect(run(0,'int x = -7 / 2;')[0].value).toBe(-3)
   expect(run(1,'x = -7 % 2')[0].value).toBe(1)
   expect(run(2,'let x = -7 % 2;')[0].value).toBe(-1)
 })
 it('situe une erreur et interdit les appels arbitraires',()=>{
   expect(()=>run(2,'const x = 4;\nx = 9;')).toThrow('Ligne 2')
   for(const bad of ['x = x','x = 8 % 0','x = (2','x = 3 4','x = open(4)','x = 2 ** 3','x = 1.2','x = 2 / 3'])
     expect(()=>run(1,bad)).toThrow()
 })
})
