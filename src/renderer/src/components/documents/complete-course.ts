import {guide,standardLook} from '../../../../remotion/scenes/atelier'
import {canSolve,solution} from '../../../../remotion/scenes/exercise'
import {courseLimit,duration,type Draft} from './course'
import type {Chapter} from '../../../../remotion/scenes/chapter'

export type CourseInfo={name:string;goal:string;brand:string;summary:string;solve:boolean}
export function completeCourse(rows:Draft[],info:CourseInfo,pace:number):Draft[]{
 const name=info.name.trim(),goal=info.goal.trim(),brand=info.brand.trim()
 if(!name||!goal||!rows.length)throw Error('Précisez le titre, l’objectif et le contenu du cours.')
 if(name.length>80||goal.length>260||brand.length>22||info.summary.length>260)throw Error('Raccourcissez les champs de présentation.')
 function card(title:string,screen:string,voice:string,role:Chapter['role']):Draft{
   const item:Draft={title,screen,voice,chapter:{role,brand},seconds:4,animate:true,origin:'Préparation',source:screen,synthetic:true}
   item.seconds=duration(item,pace)
   return item
 }
 const opening=card(name,goal,name.replace(/[.?!]+$/u,'')+'. '+goal,'Ouverture')
 const body=rows.map((row):Draft=>{
   if(row.lab){
     const worked=info.solve&&canSolve(row.lab.id)
     const lab={...row.lab,look:{...(row.lab.look??standardLook),brand},...(worked?{worked:true}:{})}
     const next={...row,lab,voice:guide(lab).join('\n')}
     next.seconds=duration(next,pace)
     return next
   }
   if(row.visuel)return {...row,visuel:{...row.visuel,brand}}
   if(row.visual||row.screen.length>260||row.title.length>80)return row
   const role:Chapter['role']=/^(synthèse|à retenir|conclusion)$/iu.test(row.title)?'Synthèse':
     /^(observation|expérience)$/iu.test(row.title)?'Observation':
     row.screen.endsWith('?')?'Question':'Explication'
   const screen=row.screen.toLowerCase().startsWith(row.title.toLowerCase())?
      row.screen.slice(row.title.length).replace(/^\s*[:–—-]\s*/u,'').trim()||row.screen:row.screen
   const strip=screen!==row.screen&&/^\s*[:–—-]/u.test(row.screen.slice(row.title.length))
   const full=role==='Synthèse'?row.source.replace(/^(?:synthèse|à retenir|conclusion)\s*[:–—-]\s*/iu,'').trim():''
   return {...row,screen:full&&full.length<=260?full:strip?screen:row.screen,animate:true,chapter:{role,brand}}
 })
 const result=[opening,...body]
 const last=body[body.length-1]
 const supplied=info.summary.trim()
 const explicit=last.chapter?.role==='Synthèse'||last.visual?.name==='Synthèse'||/^(synthèse|à retenir|conclusion)$/iu.test(last.title)
 if(supplied)result.push(card('À retenir',supplied,supplied,'Synthèse'))
 else if(!explicit){
   const notes:string[]=[]
   for(const row of body){
     if(row.lab?.worked)notes.push(solution(row.lab).values[2])
     else if(!row.lab&&!row.visuel&&!row.visual&&!row.reason&&!row.screen.endsWith('?')&&row.screen.length<=155&&
       /^(définition|loi|principe|formule|résultat|explication|introduction)$/iu.test(row.title))notes.push(row.screen)
   }
   let summary=''
   for(const idea of new Set(notes)){
     if(summary.length+idea.length+2<=260)summary+=(summary?'\n':'')+idea
     if(summary.split('\n').length>=3)break
   }
   if(summary)result.push(card('À retenir',summary,summary.split('\n').map(x=>/[.!?]$/u.test(x)?x:x+'.').join(' '),'Synthèse'))
   else result.push(card('Bilan',goal,'Revenons à notre objectif. '+goal,'Synthèse'))
 }
 if(result.length>courseLimit+2)throw Error('Le cours complet dépasse '+courseLimit+' scènes. Réduisez la plage ou séparez les chapitres.')
 return result
}
