import {chapterPrefix,type Chapter} from '../../../../remotion/scenes/chapter'
import {direct} from './direction'
import {analyse,type Visual} from './insights'
import {estimate,heading} from './storyboard'
import {guide,marker,preset,run,standardLook,topics,type Lab} from '../../../../remotion/scenes/atelier'
import {equation,encodeLesson} from '../../../../remotion/scenes/lesson'

export type Draft={
  chapter?:Omit<Chapter,'body'>;synthetic?:boolean
  origin:string;source:string;title:string;screen:string;voice:string;seconds:number
  visual?:Visual;lab?:Lab;animate:boolean;reason?:string
}
export function duration(item:Draft,pace:number){
  return Math.max(estimate(item.voice,pace),item.animate?(item.visual?.duration??(item.lab?12:4)):4)
}
export function output(row:Draft){
  if(row.chapter)return chapterPrefix+JSON.stringify({...row.chapter,body:row.screen.trim()})
  if(!row.animate)return row.screen.trim()
  if(row.lab)return marker+JSON.stringify({...row.lab,seconds:row.seconds})
  if(row.visual?.lesson){
    return encodeLesson({...row.visual.lesson,seconds:row.seconds})
  }
  return row.visual?.encoded??row.screen.trim()
}
export function valid(row:Draft){
  return !!(row.title.trim()&&row.screen.trim()&&row.voice.trim()) &&
    (!row.chapter||(row.title.length<=80&&row.screen.length<=260))&&row.title.length<=300 && row.screen.length<=20000 && row.voice.length<=20000 &&
    Number.isInteger(row.seconds)&&row.seconds>=4&&row.seconds<=300&&
    !(row.animate&&row.lab&&(row.seconds>60||row.seconds<6))&&
    !(row.animate&&row.visual?.lesson&&row.seconds<Math.max(6,row.visual.lesson.delay+3))&&
    !/^SCPT-/u.test(row.screen.trim())
}
const rubric=/^(introduction|objectifs?|observation|expérience|définition|lois?|principe|exemples?|application|problème|exercices?|énoncé|données|inconnues?|formules?|calculs?|résolution(?: et applications numériques)?|opérations?|résultats?|correction|solution|interprétation|conclusion|synthèse|à retenir|remarque)(?:\s*[:–—-]\s*|\s*\n|$)/iu

function program(text:string,issue?:(why:string)=>void){
  const id=/System\.out\.println\(/u.test(text)?0:/console\.log\(/u.test(text)?2:/\bprint\(/u.test(text)?1:-1
  if(id<0)return
  const code=text.replace(/^(?:java|python|javascript)\s*:?\s*\n/iu,'').trim()
  if(code.length>230)return
  try{
    run(id,code)
    return {...preset(id),code,look:{...standardLook}}
  }catch(e){issue?.((e as Error).message+' Texte conservé.');return}
}
function blocks(text:string){
  const result:string[]=[]
  for(const raw of text.replace(/\r\n?/gu,'\n').split(/\n\s*\n/gu)){
    const part=raw.trim()
    if(!part)continue
    if(part.length<=1600&&(program(part)||direct(part)?.lab||analyse(part).visual||/^(?:int |let |const |java(?:script)?\b|python\b)|\bprint\(/imu.test(part))){
      result.push(part)
      continue
    }
    let pending=''
    for(const line of part.split('\n')){
      const unit=line.trim()
      if(!unit)continue
      for(const bit of unit.split(/(?<=[.!?])\s+(?=[A-ZÀ-ÖØ-Þ])/u)){
        if(bit.length>20000)throw Error('Ajoutez un saut de ligne dans le passage trop long.')
        const labelOnly=pending&&rubric.exec(pending)?.[0]===pending
        if(pending&&!labelOnly&&(rubric.test(bit)||pending.length+bit.length>380||pending.endsWith('?')||bit.endsWith('?')||bit.length<1000&&analyse(bit).visual)){
          result.push(pending)
          pending=''
        }
        pending+=(pending?(unit===bit||unit.startsWith(bit)?'\n':' '):'')+bit
      }
    }
    if(pending)result.push(pending)
  }
  return result
}
export function compose(pages:{origin:string;text:string}[],pace:number,short:boolean){
  if(pages.length>30||pages.reduce((n,p)=>n+p.text.length,0)>60000)throw Error('Choisissez au maximum 30 passages et 60 000 caractères.')
  const rows:Draft[]=[]
  for(const page of pages){
    for(const source of blocks(page.text)){
      if(rows.length>=30)throw Error('Plus de 30 scènes. Sélectionnez une partie du cours.')
      if(source.length>20000||/^SCPT-/u.test(source))throw Error('Vérifiez le texte source ou divisez le passage.')
      const label=rubric.exec(source)
      const body=source.slice(label?.[0].length??0).trim()||source
      const option=direct(source)??(label?direct(body):undefined)
      let issue=''
      const lab=program(source,why=>{issue=why})??option?.lab
      const reading=analyse(source)
      const visual=lab?undefined:reading.visual??(label?analyse(body).visual:undefined)
      const sentences=body.split(/(?<=[.!?])\s+(?=[A-ZÀ-ÖØ-Þ])/u)
      const screen=short&&!lab&&!visual&&sentences.length>1&&!/[=<>]/u.test(body)&&!body.includes('\n')?sentences[0]:source
      const title=lab?topics[lab.id][0]:label?.[1]??(visual?visual.name:heading(source,rows.length===0))
      let voice=source
      if(lab)voice=guide(lab).join('\n')
      if(visual?.lesson?.format==='Équation'){
        const [a,b,c]=visual.lesson.lines.map(Number)
        voice=equation(a,b,c).filter((v,i,all)=>v!==all[i-1]).join('.\n')
      }
      const row:Draft={reason:issue||option?.reason,origin:page.origin,source,title,screen,voice,lab,visual,animate:!!(visual||lab),seconds:4}
      row.seconds=duration(row,pace)
      rows.push(row)
    }
  }
  if(!rows.length)throw Error('Aucun texte lisible. Pour un document scanné, utilisez la reconnaissance de texte dans une scène.')
  return rows
}
