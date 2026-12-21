import {describe,it,expect} from 'vitest'
import {decode,draw,guide,marker,preset,clock,controls} from './atelier'
import {solution} from './exercise'
describe('Exercices résolus',()=>{
  const examples:[number,number,number,string][]=[[7,18,6,'I = 3 A'],[9,18,12,'d = 216 m'],[15,80,90,'V ≈ 452,39 cm³'],[16,18,36,'n₂ = 300 tr/min'],[18,120,60,'U₂ = 12 V']]
  it.each(examples)('révèle la réponse au cinquième repère pour %i',(id,a,b,result)=>{
    const lab={...preset(id),a,b,worked:true,partMs:[1000,3000,2000,3000,1000]}
    expect(guide(lab)).toHaveLength(5)
    expect(clock(lab)).toEqual([0,.1,.4,.6,.9,1])
    expect(solution(lab).values[4]).toBe(result)
    expect(decode(marker+JSON.stringify(lab))).toEqual(lab)
    for(const portrait of [true,false])for(const reduced of [true,false]){
      const at=(t:number)=>draw(lab,t,portrait,reduced).shapes.map(s=>s.content)
      expect(at(.899)).not.toContain(result)
      expect(at(.9)).toContain(result)
      expect(at(1)).toContain(result)
    }
  })
  it('refuse les marqueurs incohérents',()=>{
    expect(decode(marker+JSON.stringify({...preset(1),worked:true}))).toBeNull()
    expect(decode(marker+JSON.stringify({...preset(7),worked:true,partMs:[1000,1000]}))).toBeNull()
  })
  it('gère les valeurs limites',()=>{
    for(const [id] of examples)for(const k of [1,2] as const){
      const lab={...preset(id),worked:true,a:controls[id][0][k],b:controls[id][1][k]}
      expect(JSON.stringify(draw(lab,.66))).not.toMatch(/NaN|Infinity|:null/)
    }
  })
})