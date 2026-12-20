export const formats = ['Question', 'Comparaison', 'Synthèse', 'Équation', 'Graphique', 'Optique', 'Solide 3D'] as const
export type Format = typeof formats[number]
export interface Lesson {
  format: Format
  lines: string[]
  seconds: number
  delay: number
}

export const fields: Record<Format, string[]> = {
  Équation: ['Coefficient a', 'Constante b', 'Second membre c'],
  Graphique: ['Titre du graphique', 'Axe horizontal', 'Axe vertical', 'Points x ; y (une paire par ligne)'],
  Optique: ['Angle d’incidence en degrés'],
  'Solide 3D': ['Longueur (cm)', 'Largeur (cm)', 'Hauteur (cm)'],
  Question: ['Question posée', 'Réponse', 'Explication'],
  Comparaison: ['Sujet', 'Premier terme', 'Première explication', 'Second terme', 'Seconde explication', 'Différence à retenir'],
  Synthèse: ['Titre de la synthèse', 'Première idée', 'Deuxième idée', 'Troisième idée']
}

export const examples: Record<Format, Lesson> = {
  Équation: { format: 'Équation', seconds: 20, delay: 1, lines: ['3','−5','16'] },
  Graphique: { format: 'Graphique', seconds: 16, delay: 1, lines: [
    'Température au cours du temps', 'Temps (min)', 'Température (°C)', '0 ; 18\n2 ; 22\n4 ; 27\n6 ; 26\n8 ; 20\n10 ; 17'
  ] },
  Optique: { format: 'Optique', seconds: 12, delay: 1, lines: ['40'] },
  'Solide 3D': { format: 'Solide 3D', seconds: 18, delay: 1, lines: ['6','4','3'] },
  Question: { format: 'Question', seconds: 15, delay: 6, lines: [
    'Dans « Les élèves lisent », quel est le sujet du verbe ?',
    'Les élèves', 'Qui est-ce qui lit ? Les élèves. Le verbe est donc au pluriel.'
  ] },
  Comparaison: { format: 'Comparaison', seconds: 18, delay: 6, lines: [
    'Position et distance', 'Position', 'La voiture arrive à la borne 350 m.',
    'Distance', 'Partie de la borne 50 m, elle parcourt 300 m sans demi-tour.',
    'La position indique où elle est. La distance mesure le chemin parcouru.'
  ] },
  Synthèse: { format: 'Synthèse', seconds: 18, delay: 6, lines: [
    'Lire une table de données', 'Une ligne représente un enregistrement.',
    'Une colonne décrit une propriété.', 'La clé primaire identifie chaque enregistrement de façon unique.'
  ] }
}

export function limit(format: Format, index: number): number {
  if (format === 'Graphique') return [44,18,18,600][index]
  return format === 'Comparaison' && (index === 1 || index === 3) ? 24 : 96
}

export function validLesson(value: Lesson): boolean {
  const { format, lines, seconds, delay } = value
  return formats.includes(format) && Array.isArray(lines) && lines.length === fields[format].length &&
    lines.every((s,i) => typeof s === 'string' && Boolean(s.trim()) && s.length <= limit(format,i)) &&
    !modelIssue(value) && Number.isInteger(seconds) && seconds >= 6 && seconds <= 300 &&
    Number.isInteger(delay) && delay >= 1 && delay <= seconds - 3
}

const prefix = 'SCPT-LEÇON/1 '
export function encodeLesson(value: Lesson): string {
  if (!validLesson(value)) throw new Error('Modèle incomplet')
  return prefix + JSON.stringify(value)
}

export function readLesson(text?: string | null): Lesson | null {
  if (!text?.startsWith(prefix)) return null
  try {
    const data = JSON.parse(text.slice(prefix.length))
    return data && validLesson(data) ? data : null
  } catch {
    return null
  }
}

export function stageAt(lesson: Lesson, elapsed: number): number {
  if (lesson.format === 'Question') return elapsed >= lesson.delay ? 1 : 0
  return Math.max(0, Math.min(2, Math.floor(3 * elapsed / lesson.seconds)))
}

export function wrap(value: string, max: number): string[] {
  const lines: string[] = []
  let row = ''
  for (const word of value.trim().split(/\s+/u)) {
    if (row && Array.from(row + ' ' + word).length > max) {
      lines.push(row)
      row = ''
    }
    const chars = Array.from(word)
    while (chars.length > max) lines.push(chars.splice(0,max).join(''))
    row = row ? row + ' ' + chars.join('') : chars.join('')
  }
  if (row) lines.push(row)
  return lines
}


export function numeric(input: string) {
  const s = input.trim().replace('−','-').replace(',','.')
  return /^-?\d+(?:\.\d{1,2})?$/u.test(s) ? Number(s) : NaN
}

export type Point = { x: number; y: number }

export function points(text: string): Point[] {
  const rows = text.trim().split(/\r?\n/u)
  if (rows.length < 2 || rows.length > 24) return []
  const out: Point[] = []
  for (const row of rows) {
    const pair = row.split(';').map(numeric)
    const [x,y] = pair
    if (pair.length !== 2 || !pair.every(v => Number.isFinite(v) && Math.abs(v) <= 10000)) return []
    if (out.length && x <= out[out.length-1].x) return []
    out.push({x,y})
  }
  return out
}

export function modelIssue({ format, lines }: Lesson): string {
  const values = lines.map(numeric)
  if (format === 'Équation' && !values.every(n=>Number.isInteger(n) && Math.abs(n)<=999))
    return 'Utilisez des nombres entiers entre −999 et 999.'
  if (format === 'Graphique' && !points(lines[3]).length)
    return 'Saisissez 2 à 24 lignes x ; y, avec x strictement croissant. Valeurs de −10 000 à 10 000, deux décimales maximum.'
  if (format === 'Optique' && !(values[0]>=0 && values[0]<=85))
    return 'Angle de 0 à 85 degrés par rapport à la normale, deux décimales maximum.'
  if (format === 'Solide 3D' && !values.every(n=>Number.isInteger(n) && n>=1 && n<=30))
    return 'Indiquez trois longueurs entières de 1 à 30 cm.'
  return ''
}

export const hints: Partial<Record<Format,string>> = {
  Équation: 'Résoudre ax + b = c. Choisissez trois entiers. Le modèle traite aussi le cas a = 0.',
  Graphique: 'Une paire par ligne, par exemple 2 ; 4,5. Les segments entre mesures représentent une interpolation linéaire.',
  Optique: 'Réflexion sur un miroir plan. Mesurez l’angle depuis la normale au miroir.',
  'Solide 3D': 'Un pavé droit tourne autour de son axe vertical. Les trois dimensions sont en centimètres.'
}

export function equation(a: number,b: number,c: number) {
  const d = c-b
  const left = a===1?'x':a===-1?'−x':a+'x'
  const initial = left + (b===0?'':b>0?' + '+b:' − '+Math.abs(b))+' = '+c
  if (!a) return [initial, b+' = '+c, b===c?'Égalité vraie':'Égalité fausse', b===c?'Tout réel convient':'Aucune solution']
  let u = Math.abs(d)
  let v = Math.abs(a)
  while (v) [u,v]=[v,u%v]
  const numerator = d*Math.sign(a)/u
  const denominator = Math.abs(a)/u
  return [initial, left+' = '+d, 'x = '+d+' ÷ '+(a<0?'('+a+')':a),
    'x = '+numerator+(denominator===1?'':' / '+denominator)]
}

export function interpolatePoint(data: Point[], fraction: number) {
  const first = data[0]
  const last = data[data.length-1]
  const x = first.x+(last.x-first.x)*Math.max(0,Math.min(1,fraction))
  let i = 1
  while (i<data.length-1 && data[i].x<x) i++
  const a=data[i-1], b=data[i]
  const k = (x-a.x)/(b.x-a.x)
  return {x, y:a.y+(b.y-a.y)*k, i}
}

export function cuboid(length: number, width: number, height: number, angle: number) {
  const scale=300/Math.hypot(length,width,height)
  const vertices = Array.from({length:8},(_,i)=>{
    const x=(i&1?1:-1)*length/2
    const z=(i&2?1:-1)*width/2
    const y=(i&4?1:-1)*height/2
    const depth=x*Math.sin(angle)+z*Math.cos(angle)
    return {
      x:scale*(x*Math.cos(angle)-z*Math.sin(angle)),
      y:scale*(depth*Math.sin(0.45)-y*Math.cos(0.45)),
      z:depth*Math.cos(0.45)+y*Math.sin(0.45)
    }
  })
  const faces=[[0,1,3,2],[4,5,7,6],[0,1,5,4],[2,3,7,6],[0,2,6,4],[1,3,7,5]]
  return faces.map((indices,id)=>({
    id, vertices:indices.map(i=>vertices[i]), depth:indices.reduce((n,i)=>n+vertices[i].z,0)/4
  })).sort((a,b)=>a.depth-b.depth)
}
