import {decode} from '../../../../remotion/scenes/atelier'
import {decodeVisuel,model} from '../../../../remotion/scenes/visuel'
import {stages} from '../../../../remotion/scenes/exercise'

export function classSteps(text:string|null,duration:number){
 const visuel=decodeVisuel(text)
 if(visuel?.partMs&&visuel.partMs.length>1){
  let at=0
  const labels=model(visuel.kind,visuel.source).steps
  const cues=visuel.partMs.map((length,i)=>{const ms=at;at+=length;return {ms,label:labels[i].label.slice(0,50)}})
  return at===duration?cues:undefined
 }
 const lab=decode(text)
 if(!lab?.partMs||lab.partMs.length<2||lab.partMs.length>100)return undefined
 let start=0
 const steps=lab.partMs.map((length,i)=>{
  const ms=start
  start+=length
  const label=lab.worked?stages[i]:lab.id<3?(i?'Instruction '+i:'Programme'):'Étape '+(i+1)
  return {ms,label}
 })
 return start===duration?steps:undefined
}
