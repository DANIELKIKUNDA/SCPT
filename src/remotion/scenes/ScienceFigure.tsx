import type {Chapter} from './chapter'

export function subject(title:string,body:string){
 const s=(title+' '+body).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
 const candidates=[
  [/loi d['’ ]ohm|conducteur ohmique|resistance.{0,110}(tension|courant|intensite|\d\s*ω)|tension.{0,90}resistance|[0-9]\s*ω/u,'circuit'],
  [/\bmru\b|mouvement rectiligne uniforme\b|vitesse constante/u,'motion'],
  [/engrenage|roue (menee|menante)|pignon/u,'gears'],
  [/cylindree|alesage|course du piston/u,'piston'],
  [/transformateur.{0,28}(ideal|electrique|monophase)|bobinage.{0,30}(primaire|secondaire)/u,'transformer']
 ] as const
 const hits=candidates.filter(([pattern])=>pattern.test(s))
 return hits.length===1?hits[0][1]:null
}

const mint='#58efcf',gold='#ffca75',ice='#e3f3ff',ink='#0b2338'
function Cog({x,r,n,angle,color}:{x:number;r:number;n:number;angle:number;color:string}){
 return <g transform={'translate('+x+' 0) rotate('+angle+')'}>
  {Array.from({length:n},(_,i)=><path key={i} transform={'rotate('+360*i/n+')'} d={'M-8 '+(-r+6)+' l3 -12 h10 l3 12Z'} fill={color}/>)}
  <circle r={r-5} fill={color}/><circle r={r*.65} fill={ink}/>
  {[0,60,120].map(a=><path key={a} transform={'rotate('+a+')'} d={'M0 '+(-r*.7)+' V'+r*.7} stroke={color} strokeWidth="10"/>)}
  <circle r="10" fill={ice}/><circle cy={-r+13} r="4" fill={ink}/>
 </g>
}

export function ScienceFigure({kind,t,still,role}:{kind:NonNullable<ReturnType<typeof subject>>;t:number;still:boolean;role:Chapter['role']}){
 const p=still?.65:t
 const phase=2*Math.PI*p
 const color=role==='Question'?'#c4bdff':mint
 const label={circuit:'CIRCUIT • COURANT CONTINU',motion:'VITESSE CONSTANTE',piston:'VOLUME BALAYÉ',gears:'ENGRENAGE EXTÉRIEUR',transformer:'FLUX MAGNÉTIQUE'}[kind]
 const depth=75*(1-Math.cos(phase))
 return <g aria-label={label}>
  <rect x="-195" y="-178" width="390" height="356" rx="28" fill={ink} stroke="#24506b" strokeWidth="2"/>
  {Array.from({length:9},(_,i)=><path key={i} d={'M-165 '+(-112+28*i)+'h330'} stroke="#14344b" strokeWidth="1"/>)}
  <text y="-139" textAnchor="middle" fill={color} fontSize="18" fontWeight="700" letterSpacing="1">{label}</text>
  {kind==='circuit'&&<>
   <path d="M-117 -7 V-83 H113 V-40 M113 40 V86 H-117 V14" fill="none" stroke={mint} strokeWidth="5" strokeLinejoin="round"/>
   <path d="M-153 -7 h72 M-136 14 h38" stroke={gold} strokeWidth="8" strokeLinecap="round"/>
   <rect x="94" y="-40" width="38" height="80" rx="3" fill={ink} stroke={gold} strokeWidth="6"/>
   <g fill={ice} fontSize="24" fontWeight="700"><text x="-153" y="-22">+</text><text x="-155" y="44">−</text><text x="-72" y="10">U</text><text x="145" y="9">R</text><text x="-4" y="-16">I</text></g>
   <path d="M-37 -48 H36 m-13 -10 13 10 -13 10" stroke={ice} fill="none" strokeWidth="4" strokeLinecap="round"/>
   {[0,1,2,3,4].map(i=><g key={i}><circle cx={-111+216*((p*2+i/5)%1)} cy="-83" r="5" fill={ice}/><circle cx={107-216*((p*2+i/5)%1)} cy="86" r="5" fill={ice}/></g>)}
   <text textAnchor="middle" y="142" fontSize="20" fill={ice}>Sens conventionnel du courant</text>
  </>}
  {kind==='motion'&&<>
   <path d="M-146 -92 V90 H158 M-146 90 L146 -85" fill="none" stroke="#67859b" strokeWidth="3"/>
   <path d={'M-146 90 l'+292*p+' '+(-175*p)} fill="none" stroke={mint} strokeWidth="6"/>
   <path d={'M'+(-146+292*p)+' '+(90-175*p)+' V90'} stroke={gold} strokeDasharray="6 5" strokeWidth="2"/>
   <circle cx={-146+292*p} cy={90-175*p} r="8" fill={gold}/>
   <g fill={ice} fontSize="20"><text x="-160" y="-102">Distance</text><text x="89" y="117">Temps</text><text textAnchor="middle" y="151">Distances égales en temps égaux</text></g>
  </>}
  {kind==='gears'&&<>
   <Cog x={-90} r={60} n={12} angle={p*360} color={mint}/>
   <Cog x={60} r={90} n={18} angle={10-p*240} color={gold}/>
   <text textAnchor="middle" y="141" fontSize="21" fill={ice}>Sens de rotation opposés</text>
  </>}
  {kind==='piston'&&<>
   <path d="M-82 117 V-90 H82 V117" stroke="#84abc4" strokeWidth="11" fill="none"/>
   <rect x="-75" y="-84" width="150" height={depth} fill="#197b81"/>
   <rect x="-10" y={-55+depth} width="20" height={180-depth} fill="#789eb6"/>
   <rect x="-72" y={-84+depth} width="144" height="34" fill={ice} rx="5"/>
   <path d="M111 -84 H135 M123 -84 V66 M111 66 H135" stroke={gold} strokeWidth="4"/>
   <text x="140" y="0" fontSize="21" fill={gold}>C</text>
   <text textAnchor="middle" y="151" fontSize="20" fill={ice}>C désigne la course du piston</text>
  </>}
  {kind==='transformer'&&<>
   <rect x="-106" y="-78" width="212" height="163" rx="14" stroke="#537792" strokeWidth="35" fill="none"/>
   <rect x="-106" y="-78" width="212" height="163" rx="14" stroke={ice} strokeWidth="4" strokeDasharray="9 9" strokeDashoffset={30*Math.sin(phase*2)} fill="none"/>
   {[-1,1].map(sign=><g key={sign} transform={'translate('+sign*106+' 0)'}>{Array.from({length:7},(_,i)=><path key={i} d={'M-29 '+(i*15-45)+' l58 9'} stroke={sign<0?mint:gold} strokeWidth="9" strokeLinecap="round"/>)}</g>)}
   <text x="-105" y="143" fontSize="22" textAnchor="middle" fill={mint}>Primaire</text>
   <text x="105" y="143" fontSize="22" textAnchor="middle" fill={gold}>Secondaire</text>
  </>}
 </g>
}
