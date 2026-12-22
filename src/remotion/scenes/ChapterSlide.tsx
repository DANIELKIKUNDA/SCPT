import {SvgMath} from '../components/MathText'
import {hasMath,markMath} from '../utils/math-text'
import {ScienceFigure,subject} from './ScienceFigure'
import {linesOf,type Chapter} from './chapter'

export function ChapterSlide({chapter,title,progress,portrait=false,reduced=false}:{chapter:Chapter;title:string;progress:number;portrait?:boolean;reduced?:boolean}){
 const {role,brand,body}=chapter
 const W=portrait?760:1240,H=portrait?1060:630
 const intro=role==='Ouverture',end=role==='Synthèse',ask=role==='Question'
 const mint=end?'#ffca77':ask?'#b8b8ff':'#63f0d0',ink='#081b2e'
 const t=Math.max(0,Math.min(1,progress))
 const enter=reduced?1:1-(1-Math.min(1,t*7))**3
 const move=reduced?0:t*2*Math.PI
 const x=portrait?48:58,y=portrait?440:152
 const width=portrait?660:726
 const heading=linesOf(title,24)
 const short=body.length<=104
 const lines=linesOf(markMath(body),short?26:36)
 const h=Math.min(58,148/Math.max(1,heading.length))
 const size=Math.min(short?50:36,(H-y-heading.length*h-106)/Math.max(lines.length,1))
 const max=(s:string,base:number)=>Math.min(base,width/(Math.max(1,s.length)*.59))
 const science=subject(title,body)
 const id=role==='Observation'?'observe':end?'end':ask?'ask':'book'
 return <svg viewBox={'0 0 '+W+' '+H} width="100%" height="100%" role="img" aria-label={role+' · '+title} style={{fontFamily:'Segoe UI, Arial, sans-serif'}}>
   <rect width={W} height={H} rx="27" fill={ink}/>
   <rect x="32" y="30" width="8" height="28" rx="4" fill={mint}/>
   <text x="54" y="52" fill={mint} fontSize="21" fontWeight="700" letterSpacing="2">{role.toUpperCase()}</text>
   <text x={W-36} y="52" fill="#f8ca87" fontSize="20" fontWeight="700" textAnchor="end">{brand}</text>
   <g transform={'translate('+(portrait?380:1002)+' '+(portrait?240:313)+') scale('+(portrait?.83:1)+')'}>
     {science?<ScienceFigure kind={science} t={t} still={reduced} role={role}/>:<>
     <circle r="190" fill="#0d2a43"/>
     {[120,153,178].map(radius=><circle key={radius} r={radius} fill="none" stroke="#244961" strokeWidth="2"/>)}
     {[0,1,2].map((v)=><circle key={v} cx={178*Math.cos(move*.36+v*2.094)} cy={178*Math.sin(move*.36+v*2.094)} r={v===0?8:5} fill={v===1?'#ffca77':mint}/>)}
     <g transform={'translate(0 '+(1-enter)*24+')'} opacity={.4+.6*enter}>
       {id==='book'?<>
         <path d="M-128 -64 L-10 -38 L0 -25 L10 -38 L128 -64 V88 L0 119 L-128 88 Z" fill={mint}/>
         {[-1,1].map(side=><g key={side} transform={'scale('+side+' 1)'}>
           <path d="M4 -62 Q50 -99 116 -89 V68 Q55 62 4 98 Z" fill={side===1?'#d6eff7':'#fff7e9'}/>
           {[0,1,2,3].map(i=><path key={i} d={'M22 '+(-48+i*28)+' q34 -17 73 -15'} stroke={i===0?'#147d79':'#7493a9'} strokeWidth="7" strokeLinecap="round" fill="none"/>)}
         </g>)}
         <path d="M42 -84 L42 -20 L55 -30 L69 -24 L69 -90 Z" fill="#ed9442"/>
       </>:id==='observe'?<>
         <circle cx="-23" cy="-24" r="86" fill="#173f5d" stroke={mint} strokeWidth="16"/>
         <path d="M40 42 L108 112" stroke="#ffbf6a" strokeWidth="25" strokeLinecap="round"/>
         <path d="M-80 -8 L-46 -8 L-28 -56 L-8 16 L5 -8 H35" stroke={mint} strokeWidth="7" strokeLinejoin="round" fill="none"/>
       </>:id==='ask'?<text fontSize="200" textAnchor="middle" y="67" fontWeight="750" fill={mint}>?</text>:<>
         <rect x="-101" y="-115" width="202" height="230" rx="19" fill="#d9edfa"/>
         <rect x="-49" y="-126" width="98" height="32" rx="9" fill={mint}/>
         {[0,1,2].map(i=><g key={i} transform={'translate(-71 '+(-49+i*54)+')'}><path d="M0 0 l10 11 22 -25" fill="none" stroke="#147c73" strokeLinecap="round" strokeWidth="9"/><rect x="51" y="-6" width={i===2?60:88} height="12" rx="6" fill="#42647e"/></g>)}
       </>}
     </g>
     </>}
   </g>
   <g transform={'translate('+x+' '+(y+(1-enter)*18)+')'}>
     {heading.map((s,i)=><text key={i} y={i*h} fill="#f5f9ff" fontWeight="700" fontSize={max(s,h*.9)}>{s}</text>)}
     <rect y={(heading.length-1)*h+28} width={48+enter*90} height="6" rx="3" fill={mint}/>
     {lines.map((s,i)=>hasMath(s)?<SvgMath key={i} x={0} y={(heading.length-1)*h+85+i*size} text={s} size={size*.86} fill="#d0e6f7" width={width} height={size*1.25} weight="500"/>:<text key={i} y={(heading.length-1)*h+85+i*size} fontWeight="500" fontSize={max(s,size*.86)} fill="#d0e6f7">{s}</text>)}
   </g>
   <text x={x} y={H-49} fontSize="18" fill={mint} letterSpacing="2" fontWeight="600">{intro?'OBJECTIF DU COURS':end?'BILAN':ask?'À VOUS DE JOUER':'REPÈRE DU COURS'}</text>
   <rect x="32" y={H-25} width={W-64} height="5" fill="#284861" rx="3"/>
   <rect x="32" y={H-25} width={(W-64)*t} height="5" fill={mint} rx="3"/>
 </svg>
}
