import { estimate, type PlanItem } from './storyboard'

function words(value: string) {
  return value.toLocaleLowerCase('fr').normalize('NFC').replace(/[^\p{L}\p{N}]+/gu,' ').trim()
}

export function review(rows: PlanItem[], pace: number, target: number) {
  let seconds=0
  const notes: {scene: number; message: string}[]=[]
  rows.forEach((row,index)=>{
    const scene=index+1
    const flag=(message:string)=>notes.push({scene,message})
    seconds+=row.seconds
    if (!row.visual && row.screen.trim().length>165) flag('Texte dense à vérifier sur téléphone.')
    const oral=estimate(row.voice,pace)
    if (oral>row.seconds) flag('Narration estimée à '+oral+' s pour une scène de '+row.seconds+' s.')
    const question=row.visual?.lesson
    if (question?.format==='Question') {
      const answer=words(question.lines[1])
      const spoken=words(row.voice)
      const position=answer ? (' '+spoken+' ').indexOf(' '+answer+' ') : -1
      if(position>=0) {
        const before=spoken.slice(0,position).trim()
        const count=before ? before.split(' ').length : 0
        if(count*60/pace<question.delay) flag('Réponse possiblement prononcée avant la correction. Vérifiez les '+question.delay+' premières secondes.')
      }
    }
  })
  return {seconds,over:target>0 ? Math.max(0,seconds-target):0,notes}
}
