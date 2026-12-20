import { analyse, type Visual } from './insights'

export type PlanItem = {
  title: string
  screen: string
  voice: string
  seconds: number
  origin: string
  visual?: Visual
  previousSeconds?: number
}

export function estimate(text: string, pace: number): number {
  const words = text.trim().split(/\s+/u).filter(Boolean).length
  const rate = [100,130,160].includes(pace) ? pace : 130
  return Math.max(4,Math.ceil(words*60/rate)+1)
}

export function heading(text: string, first: boolean): string {
  const rules: [RegExp,string][] = [
    [/^(objectifs?|compétences?)\b/iu,'Objectif'],
    [/^(à retenir|retenons|conclusion|synthèse|en résumé)/iu,'À retenir'],
    [/^(exercices?|application|problème|défi)/iu,'Exercice'],
    [/^(données|inconnues|formules?|résultats?|résolution|solution|correction|calculs?)\s*(?:$|[:.–—-])/iu,'Résolution'],
    [/^(exemples?|illustration)/iu,'Exemple'],
    [/^(observ|regard|expérience)/iu,'Observation'],
    [/^(définition|on appelle|on dit que)/iu,'Définition']
  ]
  for (const [pattern,label] of rules) if (pattern.test(text)) return label
  if (text.endsWith('?')) return 'Question'
  if (text.includes('=')) return 'Relation'
  return first ? 'Introduction' : 'Explication'
}

// Never shorten an imported sentence silently. Long units stay editable.
export function propose(passages: {origin:string; text:string}[],pace: number): PlanItem[] {
  const plan: PlanItem[]=[]
  for (const {origin,text} of passages) {
    const paragraphs=text.replace(/\r\n?/gu,'\n').split(/\n\s*\n/gu)
    for (const paragraph of paragraphs) {
      const source=paragraph.trim()
      if (source && source.length<=20000) {
        const reading=analyse(source)
        if (reading.visual) {
          plan.push({title:reading.intent,screen:source,voice:source,seconds:estimate(source,pace),origin})
          if(plan.length>30) throw new Error('Plus de 30 scènes proposées. Réduisez la plage ou divisez le passage.')
          continue
        }
      }
      const parts=paragraph.trim().split(/\n|(?<=[!?])\s+|(?<=\.)\s+(?=[A-ZÀ-ÖØ-Þ])/u)
      const rubric=/^(Données|Inconnues|Formules?|Résolution(?: et applications numériques)?|Résultats?|Observation|Définition|À retenir|Objectif|Correction)\s*:?$/iu
      let chunk=''
      function flush() {
        if (!chunk) return
        const [lead,...rest]=chunk.split('\n')
        const title=rest.length ? rubric.exec(lead)?.[1] : undefined
        const body=title ? rest.join('\n') : chunk
        plan.push({title:title ?? heading(chunk,!plan.length),screen:body,voice:body,seconds:estimate(body,pace),origin})
        chunk=''
        if (plan.length>30) throw new Error('Plus de 30 scènes proposées. Réduisez la plage ou divisez le passage.')
      }
      for (const raw of parts) {
        const part=raw.trim()
        if (!part) continue
        if (part.length>20000) throw new Error('Passage trop long. Ajoutez des retours à la ligne avant de continuer.')
        if (chunk && (rubric.test(part) || (!rubric.test(chunk) &&
          (chunk.length+part.length+1>165 || heading(part,false)!=='Explication' || /[?=]/u.test(chunk))))) flush()
        chunk=chunk ? chunk+'\n'+part : part
      }
      flush()
    }
  }
  if (!plan.length) throw new Error('Aucun texte exploitable. Relisez le passage ou utilisez la reconnaissance de texte.')
  return plan
}

export function ready(row: PlanItem) {
  return Boolean(row.title.trim() && row.screen.trim() && row.voice.trim()) &&
    row.title.length<=300 && row.screen.length<=20000 && row.voice.length<=20000 &&
    Number.isInteger(row.seconds) && row.seconds>=1 && row.seconds<=300
}

export function selectVisual(row: PlanItem, enabled:boolean): PlanItem {
  const visual=enabled ? analyse(row.screen).visual : undefined
  if (!visual) return {...row,visual:undefined,seconds:row.previousSeconds??row.seconds,previousSeconds:undefined}
  return {...row,visual,previousSeconds:row.previousSeconds??row.seconds,seconds:visual.duration}
}

export function revise(row:PlanItem, patch:Partial<PlanItem>):PlanItem {
  const base=row.visual && patch.screen!==undefined && patch.screen!==row.screen ? selectVisual(row,false) : row
  return {...base,...patch}
}

export function displayText(row:PlanItem) {
  return row.visual?.encoded ?? row.screen.trim()
}
