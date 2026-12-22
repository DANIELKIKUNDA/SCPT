import {describe,it,expect} from 'vitest'
import {subject} from './ScienceFigure'
import {marker,preset,draw} from './atelier'
import {classSteps} from '../../renderer/src/components/final-export/classroom-cues'

describe('Mise en scène et réécoute',()=>{
 it.each([
  ['La loi d’Ohm','circuit'],['Une résistance de 6 Ω','circuit'],
  ['Un mouvement rectiligne uniforme','motion'],['Les engrenages','gears'],
  ['La cylindrée','piston'],['Le transformateur idéal','transformer']
 ])('illustre %s',(s,k)=>expect(subject('',s)).toBe(k))
 it('garde la carte générale si le sujet est ambigu ou inconnu',()=>{
   expect(subject('MRU','La loi d’Ohm')).toBeNull()
   expect(subject('La résistance des matériaux','')).toBeNull()
   expect(subject('Histoire','La révolution industrielle')).toBeNull()
 })
 const lab={...preset(7),a:18,b:6,worked:true,partMs:[1200,3100,4100,2100,1900]}
 it('reprend les durées mesurées de la narration',()=>{
   const steps=classSteps(marker+JSON.stringify(lab),12400)
   expect(steps?.map(s=>s.ms)).toEqual([0,1200,4300,8400,10500])
   expect(steps?.[2].label).toBe('Formule')
 })
 it('ignore les minutages incohérents',()=>{
   expect(classSteps(marker+JSON.stringify(lab),9000)).toBeUndefined()
   expect(classSteps(marker+JSON.stringify(preset(7)),12000)).toBeUndefined()
   expect(classSteps('texte simple',12000)).toBeUndefined()
 })
 it.each([7,9,15,16,18])('révèle les calculs au bon moment, atelier %i',id=>{
   const spec={...preset(id),partMs:lab.partMs,worked:true}
   for(const portrait of [false,true]){
    const labels=(ms:number)=>draw(spec,ms/12400,portrait,false).shapes.map(s=>s.content)
    expect(labels(4200)).toContain('02 sur 05')
    expect(labels(4350)).toContain('03 sur 05')
    expect(labels(8450)).toContain('04 sur 05')
    expect(labels(10600)).toContain('05 sur 05')
   }
 })
})
