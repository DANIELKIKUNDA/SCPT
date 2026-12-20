import { encodeLesson, validLesson, type Format, type Lesson } from '../../../../remotion/scenes/lesson'
import { encodeMotion, motion, type Motion } from '../../../../remotion/scenes/mru'

export type Visual = {
  name: Format | 'MRU'
  reason: string
  encoded: string
  duration: number
  lesson?: Lesson
  motion?: Motion
}

export interface Reading {
  intent: string
  notions: string[]
  tip: string
  visual?: Visual
}

const stop = new Set(('avec dans pour entre alors comme être cette sont aussi quand après plus même nous votre vous quel quelle quelles quels dont sans mais donc ainsi tout fait chaque notre leurs deux trois sous par une des les sur son ses aux que est qui il elle elles ils lors sait peut combien comment pourquoi donne données calculer calcul déterminez déterminer trouver résoudre exercice exemple observation question réponse explication retenir introduction synthèse définition comparaison résultat résultats cours').split(' '))

export function keyTerms(text: string): string[] {
  const words = text.match(/\p{L}[\p{L}\p{M}₀-₉²³-]*/gu) ?? []
  const map = new Map<string,{word:string; score:number}>()
  for (const word of words) {
    const key = word.toLowerCase()
    if (stop.has(key) || (key.length < 4 && !/^\p{Lu}{2,}$/u.test(word))) continue
    const previous=map.get(key)
    map.set(key,{word:previous?.word ?? word,score:(previous?.score ?? 0)+1})
  }
  return [...map.values()].sort((a,b)=>b.score-a.score).slice(0,4).map(item=>item.word)
}

function identify(text:string): Visual | undefined {
  const lines=text.trim().split(/\r?\n/u).map(line=>line.trim()).filter(Boolean)
  const flat=lines.join(' ')
  const make=(name:Format,values:string[],duration:number,reason:string):Visual|undefined=>{
    const lesson:Lesson={format:name,lines:values,seconds:duration,delay:name==='Question'?6:1}
    if (!validLesson(lesson)) return
    return {name,reason,lesson,duration,encoded:encodeLesson(lesson)}
  }
  const eq=/^(?:(?:résoudre|équation)(?:\s+dans\s+ℝ)?\s*:?\s*)?([+−-]?\s*\d{0,3})\s*[xX]\s*(?:([+−-])\s*(\d{1,3}))?\s*=\s*([+−-]?\s*\d{1,3})[.]?$/iu.exec(flat)
  if (eq) {
    const a=eq[1].replace(/\s/gu,'').replace('−','-')
    const coefficient=a===''||a==='+'?1:a==='-'?-1:Number(a)
    const b=(eq[2]==='-'||eq[2]==='−'?-1:1)*Number(eq[3]??0)
    const c=Number(eq[4].replace(/\s/gu,'').replace('−','-'))
    return make('Équation',[coefficient,b,c].map(String),20,'Égalité de la forme ax + b = c avec coefficients entiers. La résolution sera dévoilée en quatre temps.')
  }
  const box=/^(?:un\s+)?pavé droit\s*(?:de|:)?\s*(\d{1,2})\s*(?:cm)?\s*[×x*]\s*(\d{1,2})\s*(?:cm)?\s*[×x*]\s*(\d{1,2})\s*cm[.]?$/iu.exec(flat)
  if(box) return make('Solide 3D',box.slice(1),18,'Les trois dimensions du pavé sont indiquées en centimètres.')
  const ray=/^(?:(?:optique|miroir plan|réflexion)\s*[:·,]\s*)?(?:l['’])?angle d['’]incidence\s*(?:sur un miroir plan\s*)?(?:est de|de|:|=)?\s*(\d{1,2}(?:[,.]\d{1,2})?)\s*(?:°|degrés?)[.]?$/iu.exec(flat)
  if(ray) return make('Optique',[ray[1]],12,'Angle d’incidence explicite. Vérifiez que le cours porte sur un miroir plan et un angle mesuré depuis la normale.')
  const move=/^(?:MRU\s*[:·-]?\s*)?(?:x[₀0]|position initiale|départ)\s*[:=]\s*([−-]?\d{1,5}(?:[.,]\d)?)\s*m\s*[,;·]?\s*(?:v|vitesse)\s*[:=]\s*([+−-]?\d{1,3}(?:[.,]\d)?)\s*km\s*\/\s*h\s*[,;·]?\s*(?:t|durée)\s*[:=]\s*(\d{1,3})\s*s[.]?$/iu.exec(flat)
  if(move){
    const [x,v,t]=move.slice(1).map(s=>Number(s.replace('−','-').replace(',','.')))
    const m=motion(x,v,t)
    if(m) return {name:'MRU',motion:m,duration:t,encoded:encodeMotion(m),
      reason:'Position initiale, vitesse et durée explicites. Confirmez une vitesse constante sur une droite.'}
  }
  if(lines.length>=4 && /^graphique\s*:/iu.test(lines[0])) {
    const axes=lines[1].split(';').map(s=>s.trim())
    if(axes.length===2) return make('Graphique',[lines[0].replace(/^graphique\s*:\s*/iu,''),...axes,lines.slice(2).join('\n')],16,
      'Deux axes et des mesures ordonnées. Les segments entre les points sont des estimations linéaires.')
  }
  if(lines.length===3 && lines[0].endsWith('?') && /^réponse\s*:/iu.test(lines[1]) && /^explication\s*:/iu.test(lines[2])) {
    return make('Question',lines.map(line=>line.replace(/^(question|réponse|explication)\s*:\s*/iu,'')),18,
      'Question, réponse et explication présentes. La correction apparaît après 6 s. Ajustez la narration pour ne pas la donner trop tôt.')
  }
  if(lines.length===4 && /^(synthèse|à retenir)\s*:/iu.test(lines[0])) {
    return make('Synthèse',[lines[0].replace(/^(synthèse|à retenir)\s*:\s*/iu,''),...lines.slice(1).map(s=>s.replace(/^[-•]\s*/u,''))],18,
      'Un titre et trois idées distinctes sont fournis. Elles seront affichées successivement.')
  }
  if(lines.length===4 && /^comparaison\s*:/iu.test(lines[0]) && /^à retenir\s*:/iu.test(lines[3])) {
    const left=lines[1].split(/\s*:\s*/u),right=lines[2].split(/\s*:\s*/u)
    if(left.length===2 && right.length===2) return make('Comparaison',[lines[0].replace(/^comparaison\s*:\s*/iu,''),...left,...right,lines[3].replace(/^à retenir\s*:\s*/iu,'')],18,
      'Deux termes expliqués et une conclusion explicite. Le deuxième terme sera détaillé après le premier.')
  }
}

export function analyse(text:string): Reading {
  const source=text.trim()
  const visual=identify(source)
  const notions=keyTerms(source)
  if(visual) {
    const goals: Record<Visual['name'],string> = {
      MRU:'Observer un mouvement', Équation:'Résoudre une équation', Graphique:'Interpréter des mesures',
      Optique:'Observer la réflexion', 'Solide 3D':'Mesurer un solide', Comparaison:'Distinguer deux notions',
      Question:'Vérifier la compréhension', Synthèse:'Mémoriser les idées clés'
    }
    return {intent:goals[visual.name],notions,tip:visual.reason,visual}
  }
  let intent='Expliquer une notion'
  let tip='Texte conservé. Aucun modèle complet reconnu.'
  if (/^graphique\s*:/iu.test(source)) {
    intent='Interpréter des mesures'
    tip='Vérifiez les deux axes, puis 2 à 24 paires x ; y avec des abscisses croissantes.'
  } else if (/\bMRU\b|x[₀0]\s*=|position initiale\s*[:=]/iu.test(source)) {
    intent='Étudier un mouvement'
    tip='Pour la simulation, indiquez dans cet ordre x₀ en m, v en km/h et t en secondes entières. Confirmez le MRU.'
  } else if (source.includes('?')) {
    intent='Interroger'
    tip='Pour une correction différée, inscrivez sous la question deux lignes commençant par « Réponse : » et « Explication : ».'
  } else if (/définition|on appelle|se définit|désigne/iu.test(source)) {
    intent='Définir'
    tip='Repérez le terme à définir et vérifiez que la définition est complète.'
  } else if (/pavé droit/iu.test(source)) {
    intent='Étudier un solide'
    tip='Le pavé droit demande trois dimensions entières en cm, de 1 à 30.'
  } else if (/incidence|miroir/iu.test(source)) {
    intent='Étudier un rayon'
    tip='Indiquez un angle d’incidence de 0° à 85° par rapport à la normale.'
  } else if (/=|calcul|formule/iu.test(source)) {
    intent='Appliquer une relation'
    tip='Vérifiez les données et les unités. Seules les équations ax + b = c à coefficients entiers de −999 à 999 sont résolues automatiquement.'
  }
  return {intent,notions,tip}
}
