import {controls,decode,run,topics,type Lab} from '../../../../remotion/scenes/atelier'
import {canSolve,solution,stages} from '../../../../remotion/scenes/exercise'

export type Proposal={kind:string;source:string;question:string;answer:string}
type Input={texteAffiche:string|null;narrationTexte:string|null;titre:string|null}

function exercise(lab:Lab,variant:boolean):Proposal{
 const {words,values}=solution(lab)
 const question=words.slice(0,2).join(' ')
 return {
  kind:variant?'Exercice supplémentaire':'Exercice du cours',
  source:topics[lab.id][0]+' · '+values[0],
  question:variant?'Entraînement avec de nouvelles données. '+question:question,
  answer:values.map((v,i)=>stages[i]+' — '+v).join('\n')
 }
}

function workshop(lab:Lab):Proposal[]{
 if(canSolve(lab.id)){
  const [,min,max]=controls[lab.id][1]
  const doubled=2*lab.b
  const b=doubled<=max?doubled:Math.max(min,Math.floor(lab.b/2))
  const variant=b===lab.b?lab.b+1:b
  const items=[exercise(lab,false)]
  if(variant<=max)items.push(exercise({...lab,b:variant},true))
  return items
 }
 if(lab.id<3){
  const steps=run(lab.id,lab.code)
  const output=steps[steps.length-1]?.output
  const question='Que va afficher ce programme '+topics[lab.id][0]+' ?\n'+lab.code
  const answer=steps.map((s,i)=>(i+1)+'. '+s.hint).join('\n')+'\nConsole — '+output
  if(output&&question.length<=500&&answer.length<=1500)return [{kind:'Lecture de code',source:topics[lab.id][0],question,answer}]
 }
 return []
}

function passage(scene?:Input):string{
 if(!scene)return ''
 return [scene.narrationTexte,scene.texteAffiche]
  .map(v=>v?.trim()||'')
  .find(v=>v.length>=12&&!v.startsWith('SCPT-')&&!v.startsWith('{')&&!v.startsWith('['))?.replace(/\s+/g,' ')||''
}

export function suggestQuestions(scene:Input,previous?:Input):Proposal[]{
 const lab=decode(scene.texteAffiche)
 if(lab){
  const choices=workshop(lab)
  if(choices.length)return choices
 }
 const raw=passage(scene)
 if(!raw||raw.includes('?'))return []
 const source=raw.split(/(?<=[.!])\s+/)[0]
 if(source.length<12||source.length>440)return []
 const prior=passage(previous)
 const list:Proposal[]=[]
 if(prior.endsWith('?')&&prior.length<=500&&raw.length<=1500&&/synthèse|retenir|réponse|corrigé/i.test((scene.titre||'')+' '+raw.slice(0,20))){
  list.push({kind:'Question précédente et synthèse à vérifier',source,question:prior,answer:raw})
 }
 const definition=source.match(/^(.{2,80}?)\s+(est|sont|désigne|désignent|correspond à|représente)\s+(.{5,})$/iu)
 if(definition){
  const prompt=definition[3].replace(/[.!]+$/,'')
  list.push({kind:'Notion à retrouver',source,question:'Complétez la phrase.\n« … '+definition[2]+' '+prompt+'. »',answer:source})
 }else{
  const words=Array.from(source.matchAll(/\p{L}{6,}/gu)).filter(m=>!(/^(observons|ensuite|lorsque|pendant|comment|suivant|maintenant|apprenons|chaque|toujours|également)$/iu.test(m[0])))
  const keyword=words.filter(m=>m[0].length<=60).sort((a,b)=>b[0].length-a[0].length)[0]
  if(keyword){
   const blank=source.replace(new RegExp('(?<![\\p{L}])'+keyword[0]+'(?![\\p{L}])','giu'),'…')
   list.push({kind:'Phrase à compléter',source,question:'Quel mot manque dans cette phrase ?\n« '+blank+' »',answer:source})
  }
 }
 return list
}
