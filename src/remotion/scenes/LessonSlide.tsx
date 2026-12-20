import { stageAt, wrap, type Lesson } from './lesson'

interface Props {
  lesson: Lesson
  elapsed: number
  portrait?: boolean
}

export function LessonSlide({ lesson, elapsed, portrait }: Props) {
  const { lines, format, delay, seconds } = lesson
  const stage = stageAt(lesson, elapsed)
  const width = portrait ? 840 : 1400
  const height = portrait ? 1160 : 760
  const mint = '#6be3cd'
  const gold = '#ffcf67'
  const ink = '#f2f7ff'
  const muted = '#b1c6db'
  const progress = Math.max(0, Math.min(1, elapsed / seconds))
  function block(value: string, x: number, y: number, w: number, h: number, size: number, color: string) {
    const rows = wrap(value, Math.floor(w / (size * 0.59)))
    const font = Math.min(size, h / (1.24 * rows.length))
    return rows.map((row,i) => {
      const units = Array.from(row).reduce((sum,c) => sum + (/[MW@%]/u.test(c) ? 1 : /[A-Z]/u.test(c) ? 0.77 : 0.62), 0)
      return <text key={i} x={x} y={y+h/2+(i-(rows.length-1)/2)*font*1.24+font*0.33}
        fontSize={Math.min(font,w/units)} fill={color}>{row}</text>
    })
  }
  const stacked = Boolean(portrait)
  const col = stacked ? width-80 : (width-104)/2
  const top = stacked ? 276 : 214
  const box = stacked ? 290 : 304
  return <svg viewBox={`0 0 ${width} ${height}`} width="100%" height="100%"
    role="img" aria-label={format + ' · ' + lines[0]}
    style={{display:'block',fontFamily:'Segoe UI, Arial, sans-serif'}} fontWeight={650}>
    <rect width={width} height={height} fill="#091b30" />
    <rect x={42} y={38} width={10} height={32} rx={5} fill={gold}/>
    <text x={68} y={64} fontSize={27} letterSpacing={3} fill={mint}>{format.toUpperCase()}</text>
    <text x={width-42} y={64} textAnchor="end" fontSize={26} fill={muted}>
      {format === 'Question' ? stage === 0 ? 'Réflexion' : 'Correction' : (stage+1) + ' / 3'}
    </text>
    <g>{block(lines[0],42,90,width-84,top-104,format === 'Question' ? 56 : 49,ink)}</g>
    {format === 'Question' && (stage === 0 ? <g>
      <circle cx={width/2} cy={height*0.57} r={112} fill="#102d49" stroke="#244866" strokeWidth={10}/>
      <circle cx={width/2} cy={height*0.57} r={112} fill="none" stroke={gold} strokeWidth={10}
        pathLength={100} strokeDasharray={100} strokeDashoffset={100*Math.max(0,elapsed)/delay}
        transform={`rotate(-90 ${width/2} ${height*0.57})`}/>
      <text x={width/2} y={height*0.57+31} textAnchor="middle" fill={gold} fontSize={86}>{Math.ceil(delay-elapsed)}</text>
      <text x={width/2} y={height*0.57+186} textAnchor="middle" fill={mint} fontSize={32}>Propose ta réponse.</text>
    </g> : <g>
      <rect x={40} y={top+25} width={width-80} height={height-top-112} fill="#11324c" rx={30}/>
      <g>{block(lines[1],78,top+44,width-156,(height-top-156)*0.48,56,gold)}</g>
      <g>{block(lines[2],78,top+48+(height-top-156)*0.48,width-156,(height-top-156)*0.52,40,ink)}</g>
    </g>)}
    {format === 'Comparaison' && <>
      {[0,1].map(i => {
        const x = 40 + (stacked ? 0 : i*(col+24))
        const y = top + (stacked ? i*(box+20) : 0)
        return <g key={i}>
          <rect x={x} y={y} width={col} height={box} fill="#11314b" rx={24}/>
          <g>{block(lines[1+i*2],x+28,y+12,col-56,76,37,i ? gold : mint)}</g>
          <g>{block(stage>=i ? lines[2+i*2] : '…',x+28,y+94,col-56,box-114,36,ink)}</g>
        </g>
      })}
      {stage===2 && <g>{block(lines[5],48,height-222,width-96,164,37,gold)}</g>}
    </>}
    {format === 'Synthèse' && lines.slice(1,stage+2).map((line,i) => {
      const row = (height-top-60)/3
      const y = top+i*row
      return <g key={i}>
        <rect x={40} y={y} width={width-80} height={row-16} rx={22} fill={i===stage?'#173e56':'#102940'}/>
        <text x={68} y={y+row/2+6} fill={i===stage?gold:mint} fontSize={40}>0{i+1}</text>
        <g>{block(line,156,y+8,width-228,row-32,38,i===stage?ink:muted)}</g>
      </g>
    })}
    <rect x={42} y={height-34} width={width-84} height={6} rx={3} fill="#264760"/>
    <rect x={42} y={height-34} width={(width-84)*progress} height={6} rx={3} fill={mint}/>
  </svg>
}
