import {SvgMath} from '../components/MathText'
import {hasMath,markMath} from '../utils/math-text'
import { numeric, points, interpolatePoint, equation, cuboid, stageAt, wrap, type Lesson } from './lesson'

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
  if (['Équation','Graphique','Optique','Solide 3D'].includes(format)) {
    const values=lines.map(numeric)
    const label=(x:number,y:number,s:string,size=32,color=ink,anchor:'middle'|'start'|'end'='middle')=> hasMath(markMath(s)) ? <SvgMath x={x} y={y} text={s} size={size} fill={color} anchor={anchor}/> :
      <text x={x} y={y} textAnchor={anchor} fontSize={size} fill={color}>{s}</text>
    const number=(n:number)=>String(Number(n.toFixed(3))).replace('.',',')
    const title=format==='Équation'?'Résoudre une équation':format==='Optique'?'Réflexion sur un miroir plan':
      format==='Solide 3D'?'Le pavé droit':lines[0]
    const cx=portrait?420:440
    const cy=portrait?440:427
    const sideX=portrait?42:858
    const sideY=portrait?735:203
    const sideW=width-sideX-42
    const note=(heading:string,items:string[])=> <g>
      <rect x={sideX} y={sideY} width={sideW} height={portrait?350:450} rx={26} fill="#102d47"/>
      {label(sideX+30,sideY+60,heading,30,mint,'start')}
      {items.map((s,i)=><g key={i}>{label(sideX+30,sideY+(portrait?126:144)+i*(portrait?60:78),s,
        Math.min(34,(sideW-64)/(s.length*0.61)),i===items.length-1?gold:ink,'start')}</g>)}
    </g>
    function diagram() {
      if (format==='Équation') {
        const [a,b,c]=values
        const steps=equation(a,b,c)
        const action=b>0?'Soustraire '+b+' aux deux membres':b<0?'Ajouter '+Math.abs(b)+' aux deux membres':'Isoler le terme en x'
        const labels=a?['Équation de départ',action,'Diviser les deux membres par '+a,'Solution exacte']:
          ['Équation de départ','Le terme en x est nul','Comparer les deux nombres','Conclusion']
        const current=Math.min(3,Math.floor(progress*4))
        const row=(height-235)/4
        return <g>{steps.slice(0,current+1).map((s,i)=>{
          const y=180+row*i
          return <g key={i}>
            <rect x={42} y={y} width={width-84} height={row-12} rx={20} fill={i===current?'#173e56':'#102940'}/>
            {label(83,y+row/2+5,String(i+1),34,i===current?gold:mint)}
            {label(134,y+(portrait?55:row/2+4),labels[i],portrait?26:29,muted,'start')}
            {label(portrait?width/2:width-92,y+(portrait?143:row/2+8),s,portrait?48:47,
              i===current?gold:ink,portrait?'middle':'end')}
          </g>
        })}</g>
      }
      if (format==='Graphique') {
        const data=points(lines[3])
        if (!data.length) return null
        const cur=interpolatePoint(data,Math.min(1,progress/0.9))
        const ys=data.map(point=>point.y)
        const low=Math.min(...ys),high=Math.max(...ys)
        const min=low===high?low-1:low
        const max=low===high?high+1:high
        const left=166,right=width-102,top=290,bottom=height-160
        const px=(x:number)=>left+(right-left)*(x-data[0].x)/(data[data.length-1].x-data[0].x)
        const py=(y:number)=>bottom-(bottom-top)*(y-min)/(max-min)
        const seen=data.filter(p=>p.x<=cur.x+1e-10)
        return <g>
          {label(48,227,lines[2],29,mint,'start')}
          {label(width-50,portrait?265:227,'x ≈ '+number(cur.x)+'     y ≈ '+number(cur.y),30,gold,'end')}
          {[0,0.25,0.5,0.75,1].map(t=>{
            const x=left+t*(right-left),y=bottom-t*(bottom-top)
            return <g key={t}>
              <path d={`M${left} ${y}H${right} M${x} ${top}V${bottom}`} fill="none" stroke="#284962" strokeWidth={2}/>
              {label(left-16,y+8,number(min+t*(max-min)),24,muted,'end')}
              {(!portrait || t===0 || t===1 || t===0.5) &&
                label(x,bottom+41,number(data[0].x+t*(data[data.length-1].x-data[0].x)),23,muted)}
            </g>
          })}
          <path d={`M${left} ${top}V${bottom}H${right}`} stroke={muted} fill="none" strokeWidth={3}/>
          <polyline points={[...seen,cur].map(p=>px(p.x)+','+py(p.y)).join(' ')} stroke={mint} strokeWidth={6} fill="none"/>
          {seen.map(p=><circle key={p.x} cx={px(p.x)} cy={py(p.y)} r={8} fill={mint}/>)}
          <path d={`M${left} ${py(cur.y)}H${px(cur.x)}V${bottom}`} stroke={gold} strokeDasharray="8 8" fill="none" strokeWidth={3}/>
          <circle cx={px(cur.x)} cy={py(cur.y)} r={11} fill={gold}/>
          {label((left+right)/2,bottom+93,lines[1],29,mint)}
        </g>
      }
      if (format==='Optique') {
        const angle=values[0]
        const theta=angle*Math.PI/180
        const dx=315*Math.sin(theta),dy=315*Math.cos(theta)
        const y=cy+140
        const arrival=Math.min(1,progress/0.38)
        const reflection=Math.max(0,Math.min(1,(progress-0.4)/0.38))
        const ray=(side:number,k:number,color:string)=>{
          const start=side===-1?1:0
          const end=side===-1?1-k:k
          const x=cx+side*dx*end,yy=y-dy*end
          return <g>
            <path d={`M${cx+side*dx*start} ${y-dy*start}L${x} ${yy}`} stroke={color} strokeWidth={6} fill="none"/>
            {k>0.08 && <path transform={`translate(${x} ${yy}) rotate(${side===1?angle:180-angle})`}
              d="M0 -3L-12 24L0 19L12 24Z" fill={color}/>}
            {angle>0 && k>=1 && <path d={`M${cx} ${y-92} A92 92 0 0 ${side>0?1:0} ${cx+side*92*Math.sin(theta)} ${y-92*Math.cos(theta)}`}
              fill="none" stroke={color} strokeWidth={4}/>}
          </g>
        }
        return <g>
          <path d={`M${cx-350} ${y}h700`} stroke="#c5daf5" strokeWidth={9}/>
          {Array.from({length:28},(_,i)=><path key={i} d={`M${cx-330+i*24} ${y+6}l-16 18`} stroke="#6387a9" strokeWidth={4}/>)}
          <path d={`M${cx} ${y}v-342`} stroke={muted} strokeWidth={3} strokeDasharray="10 8"/>
          {label(cx,y-359,'Normale',27,muted)}
          {label(cx,y+68,'Miroir plan',28)}
          {ray(-1,arrival,mint)}
          {reflection>0 && ray(1,reflection,gold)}
          <circle cx={cx} cy={y} r={9} fill={ink}/>
          {note('Angles à la normale',['Incidence   i = '+number(angle)+'°',
            reflection>=1?'Réflexion   r = '+number(angle)+'°':'Réflexion   r = ?',reflection>=1?'i = r':'Observe le trajet'])}
        </g>
      }
      const [a,b,c]=values
      const faces=cuboid(a,b,c,0.56+Math.PI*2*progress)
      const area=2*(a*b+a*c+b*c)
      return <g>
        <ellipse cx={cx} cy={cy+182} rx={240} ry={32} fill="#061323"/>
        <g transform={`translate(${cx} ${cy}) scale(1.55)`}>
          {faces.map(face=><polygon key={face.id}
            points={face.vertices.map(p=>p.x+','+p.y).join(' ')}
            fill={['#579694','#69e0c7','#1c83a1','#1c83a1','#3158a0','#3158a0'][face.id]}
            stroke="#d6fff7" strokeWidth={1.7} strokeLinejoin="round"/>)}
        </g>
        {note('Dimensions en cm',[a+' × '+b+' × '+c,
          progress>=0.24?'V = '+a*b*c+' cm³':'V = L × l × h',
          progress>=0.62?'A = '+area+' cm²':'A = 2(Ll + Lh + lh)'])}
      </g>
    }
    return <svg viewBox={`0 0 ${width} ${height}`} width="100%" height="100%" role="img"
      aria-label={format+' · '+title} style={{display:'block',fontFamily:'Segoe UI, Arial, sans-serif'}} fontWeight={650}>
      <rect width={width} height={height} fill="#091b30"/>
      <rect x={42} y={38} width={10} height={32} rx={5} fill={gold}/>
      {label(68,64,format.toUpperCase(),27,mint,'start')}
      {label(width-42,64,number(Math.floor(elapsed*10)/10)+' s',26,muted,'end')}
      <g>{block(title,42,80,width-84,96,46,ink)}</g>
      {diagram()}
      <rect x={42} y={height-34} width={width-84} height={6} rx={3} fill="#264760"/>
      <rect x={42} y={height-34} width={(width-84)*progress} height={6} rx={3} fill={mint}/>
    </svg>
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
