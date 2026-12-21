import {canSolve,solution,exerciseFrame} from './exercise'
export const topics = [
  ['Java','Programmation','java|println|entier|variable|code','Déclarons deux entiers. Multiplions la vitesse par la durée, puis affichons la distance.'],
  ['Python','Programmation','python|print\\(','Chaque affectation mémorise une valeur. Prévoyez le résultat avant de lire la console.'],
  ['JavaScript','Programmation','javascript|console\\.log','Une constante reçoit une valeur. La console affiche le résultat du calcul.'],
  ['Cycle à quatre temps','Mécanique auto','moteur thermique|piston|automobile|compression|quatre temps','Suivez le piston. Le mélange entre, il est comprimé, la combustion le repousse. Les gaz brûlés sont ensuite expulsés.'],
  ['Culasse en 3D','Mécanique auto','culasse|soupape|bougie','La culasse ferme le haut du cylindre. Les soupapes commandent le passage des gaz. La bougie déclenche l’allumage.'],
  ['Champ tournant','Machines électriques','machine électrique|rotor|stator|synchrone|moteur électrique','Les trois phases du stator créent un champ tournant. Dans ce modèle synchrone idéal, le rotor suit le champ.'],
  ['Commande par relais','Technologie électrique','relais|bobine|contacteur|interrupteur','L’interrupteur ferme le circuit de commande. La bobine attire l’armature. Le contact ferme le circuit de la lampe.'],
  ['Loi d’Ohm','Électricité','ohm|résistance électrique|courant|tension|électricité','À tension constante, doubler la résistance divise le courant par deux. Vérifiez avec la formule.'],
  ['Flexion d’une poutre','Résistance des matériaux','flexion|poutre|rdm|résistance des matériaux','La charge au milieu de la portée se partage entre les appuis. Le moment fléchissant atteint son maximum au centre.'],
  ['Mouvement uniforme','Physique','mru|vitesse|distance|mouvement','Observez le mobile et la pente de la courbe. À vitesse constante, la distance augmente proportionnellement au temps.'],
  ['Fonction affine','Mathématiques','fonction|affine|pente|droite','La droite coupe l’axe vertical en b. Quand x augmente de un, la valeur de la fonction varie de a.'],
  ['Synthèse de l’eau','Chimie','hydrogène|eau|chimie|molécule','Comptons les atomes avant et après la réaction. Quatre hydrogènes et deux oxygènes se retrouvent dans deux molécules d’eau.'],
  ['Circulation du sang','Biologie','circulation|poumon|sang|cœur','Le cœur droit envoie le sang aux poumons. Le cœur gauche propulse le sang oxygéné vers les organes.'],
  ['Latitude et longitude','Géographie','latitude|longitude|équateur|géographie','Depuis l’équateur, mesurez la latitude. Depuis le méridien de Greenwich, mesurez la longitude.'],
  ['Indépendance du Congo','Histoire','indépendance|histoire|congo','En mille neuf cent soixante, la Table ronde puis les élections précèdent la proclamation de l’indépendance du Congo le trente juin.'],
 ['Cylindrée unitaire','Moteur thermique','cylindrée|alésage|volume balayé','Mesurer le volume balayé par le piston.'],
 ['Engrenages','Transmission mécanique','engrenage|engrenages|roue dentée|pignon|réducteur','Comparer la menante à la menée.'],
 ['Charge décentrée','Résistance des matériaux','charge décentrée|réaction d’appui|statique','Équilibrer les moments et les forces.'],
 ['Transformateur','Machines électriques','transformateur|spires|bobinage','Relier les tensions aux nombres de spires.'],
 ['Addition binaire','Informatique','binaire|additionneur|retenue|bit','Additionner deux nombres sur quatre bits.'],
 ['Presse hydraulique','Hydraulique','presse hydraulique|vérin|pascal','Comparer les forces et les déplacements.']
,['Distribution des soupapes','Mécanique auto','distribution des soupapes|arbre à cames|levée de soupape','Observer la levée des soupapes sur deux tours du vilebrequin.'],
 ['Moteur asynchrone','Machines électriques','moteur asynchrone|glissement|induction triphasée','Comparer les vitesses du champ et du rotor.'],
 ['Poutre encastrée','Résistance des matériaux','poutre encastrée|console en acier|encastrement','Mesurer la flèche en bout de console.']
] as const
export const controls:Record<number,[string,number,number,number][]> = {
  5:[['Fréquence (Hz)',1,60,50],['Paires de pôles',1,4,1]],
  7:[['Tension (V)',1,48,12],['Résistance (Ω)',1,100,6]],
  8:[['Force (kN)',1,50,10],['Portée (m)',1,12,4]],
  9:[['Vitesse (m/s)',1,40,20],['Durée physique (s)',1,60,15]],
  10:[['Coefficient a',-6,6,2],['Ordonnée b',-6,6,1]],
  13:[['Latitude (°)',-90,90,-12],['Longitude (°)',-180,180,27]],
  15:[['Alésage (mm)',50,110,80],['Course (mm)',50,110,90]],
  16:[['Dents de la menante',16,48,20],['Dents de la menée',16,48,40]],
  17:[['Charge (kN)',1,40,12],['Position depuis A (dm)',5,55,20]],
  18:[['Spires au primaire',20,200,100],['Spires au secondaire',20,200,50]],
  19:[['Entier A',0,15,13],['Entier B',0,15,7]],
  20:[['Force appliquée (N)',10,200,100],['Rapport des sections',2,9,4]],
  21:[['Régime vilebrequin (tr/min)',600,6000,2400],['Levée maximale (mm)',4,12,8]],
  22:[['Fréquence (Hz)',10,60,50],['Glissement (%)',1,20,4]],
  23:[['Force (kN)',1,3,2],['Longueur (m)',1,4,3]]
}
export const accents={lagon:"#58efcf",iris:"#c7afff",ciel:"#8ddaff"}
export type Look={heading:string;brand:string;question:string;accent:keyof typeof accents;cinema:boolean}
export const standardLook:Look={heading:"",brand:"VOLCANO TECH",question:"",accent:"lagon",cinema:true}
export type Lab={worked?:boolean;directed?:boolean;look?:Look;id:number;a:number;b:number;code:string;seconds:number;focus:boolean;partMs?:number[]}
export function preset(id:number):Lab{
  const [a,b]=controls[id]??[]
  return {id,a:a?.[3]??0,b:b?.[3]??0,seconds:id===3||id===21?24:id>=22?20:15,focus:true,
    code:['int v = 20;\nint t = 15;\nint d = v * t;\nSystem.out.println(d);','v = 20\nt = 15\nd = v * t\nprint(d)','const v = 20;\nconst t = 15;\nconst d = v * t;\nconsole.log(d);'][id]??''}
}
export function suggest(input:string){
  const words=input.toLowerCase().slice(0,2000)
  if(words.includes('print('))return 1
  const scores=topics.map(t=>t[2].split('|').reduce((s,r)=>s+(new RegExp('(?:^|[^\\p{L}])'+r+'(?=$|[^\\p{L}]|\\w*\\()','iu').test(words)?r.length:0),0))
  return Math.max(...scores)?scores.indexOf(Math.max(...scores)):-1
}
export type Step={line:string;variables:string;output:string;hint:string}
export function run(id:number,code:string):Step[]{
  const lines=code.trim().split(/\r?\n/)
  if(lines.length>7 || lines.some(l=>l.length>32)) throw Error('Maximum 7 lignes de 32 caractères.')
  const names=new Map<string,number>()
  const decl=[/^int\s+([a-zA-Z]\w{0,7})\s*=\s*(.+);$/, /^([a-zA-Z]\w{0,7})\s*=\s*(.+)$/, /^const\s+([a-zA-Z]\w{0,7})\s*=\s*(.+);$/][id]
  const print=[/^System\.out\.println\((.+)\);$/, /^print\((.+)\)$/, /^console\.log\((.+)\);$/][id]
  let output=''
  return lines.map((line,i)=>{
    const fail=(why:string):never=>{throw Error('Ligne '+(i+1)+' · '+why)}
    const assign=decl.exec(line.trim()),show=print.exec(line.trim())
    const name=assign?.[1]
    const expr=(assign?.[2]??show?.[1]??'').trim()
    const match=/^(-?(?:0|[1-9]\d*)|[a-zA-Z]\w*)(?:\s*([+*-])\s*(-?(?:0|[1-9]\d*)|[a-zA-Z]\w*))?$/.exec(expr)
    if(!match) return fail('Déclaration ou affichage attendu. Une seule opération +, − ou * par ligne.')
    if(name && (names.has(name)||/^(int|class|if|else|for|while|var|const|let|void|new|print|System|console|return|true|false|null|def|None|True|False|public|static|import|in|as|break|try|catch|double|float|switch|case|long|short|boolean|byte|char|final|this|function|pass|or|and|not|is|do|with|raise|async|await|yield)$/.test(name)))return fail('Nom réservé ou déjà utilisé.')
    const resolve=(s:string)=>{
      const n=names.get(s)??Number(s)
      if(!Number.isInteger(n)||Math.abs(n)>9999999)return fail('Variable inconnue ou entier hors limites.')
      return n
    }
    if(expr.includes('--'))return fail('Séparez les deux signes moins par un espace.')
    const x=resolve(match[1]),y=match[3]?resolve(match[3]):0
    const v=match[2]==='*'?x*y:match[2]==='-'?x-y:x+y
    if(Math.abs(v)>9999999)return fail('Résultat hors limites.')
    if(name)names.set(name,v)
    else output+= (output?'   ':'')+v
    return {line,variables:Array.from(names,([k,n])=>k+' = '+n).join('   '),output,hint:name?name+' ← '+v:'Affichage de '+v}
  })
}
export const marker='SCPT-LAB/1 '
export function decode(s?:string|null):Lab|null{
  if(!s?.startsWith(marker)||s.length>1500)return null
  try{
    const {id,a,b,seconds,code,focus,partMs,look,directed,worked}=JSON.parse(s.slice(marker.length))
    if(!Number.isInteger(id)||!topics[id]||typeof code!=='string'||typeof focus!=='boolean'||!Number.isInteger(seconds)||seconds<6||seconds>60)return null
    if(![a,b].every(Number.isInteger)||(controls[id]??[]).some(([,lo,hi],i)=>[a,b][i]<lo||[a,b][i]>hi))return null
    if(id<3)run(id,code)
    const model:Lab={id,a,b,seconds,code,focus}
    if(worked!==undefined){
      if(typeof worked!=='boolean'||(worked&&!canSolve(id)))return null
      model.worked=worked
    }
    if(directed!==undefined){
      if(typeof directed!=='boolean')return null
      model.directed=directed
    }
    if(look!==undefined){
      const {heading,brand,question,accent,cinema}=look
      if(![heading,brand,question].every(t=>typeof t==='string'&&Array.from(t).every(c=>c.charCodeAt(0)>=32))||
        heading.length>42||brand.length>22||question.length>46||typeof cinema!=='boolean'||
        (accent!=='lagon'&&accent!=='iris'&&accent!=='ciel'))return null
      model.look={heading,brand,question,accent,cinema}
    }
    if(partMs!==undefined){
      if(!Array.isArray(partMs)||partMs.length!==guide(model).length||partMs.some(t=>!Number.isInteger(t)||t<100||t>300000)||partMs.reduce((x,y)=>x+y,0)>300000)return null
      return {...model,partMs}
    }
    return model
  }catch{return null}
}
export function displacement(d:number,stroke:number){
 return Math.PI*d*d*stroke/4000
}
export function beam(force:number,decimeters:number){
 const x=decimeters/10,right=force*x/6,left=force-right
 return {x,left,right,moment:left*x}
}
export function addition(a:number,b:number){
 let carry=0
 return Array.from({length:4},(_,i)=>{
   const x=(a>>i)&1,y=(b>>i)&1,input=carry,sum=x+y+input
   carry=sum>>1
   return {x,y,input,sum,bit:sum&1,carry}
 })
}
export function valves(p:number,max:number){
 const lift=(x:number)=>x<=0||x>=1?0:max*Math.sin(Math.PI*x)**2
 return {intake:lift(4*p),exhaust:lift(4*p-3),degrees:Math.round(p*720)}
}
export function induction(hz:number,percent:number){
 const sync=30*hz
 return {sync,rotor:sync*(100-percent)/100}
}
export function cantilever(kn:number,m:number){
 return {moment:kn*m,mm:kn*1e6*m**3/(3*210e9*800e-8)}
}
export const phases:Record<number,string[]>={
 21:['Admission','Compression','Détente','Échappement'],
 22:['Champ tournant','Glissement','Vitesse du rotor'],
 23:['Chargement','Moment','Flèche en bout'],
 15:['Alésage','Course','Volume'],
 16:['Menante','Menée','Rapport'],
 17:['Charge','Appuis','Moment'],
 18:['Primaire','Flux','Secondaire'],
 19:['Unités','Deux','Quatre','Huit'],
 20:['Effort','Pression','Levage']
}
export function stepsForMachine(id:number,a:number,b:number):string[]{
 const fmt=(v:number)=>String(Math.round(v*100)/100).replace('.',',')
 const {x,left,right,moment}=id===17?beam(a,b):{x:0,left:0,right:0,moment:0}
 switch(id){
  case 21:return ['À '+a+' tours par minute du vilebrequin, l’arbre à cames tourne à '+fmt(a/2)+'. La soupape d’admission s’ouvre.','Les deux soupapes se ferment pour comprimer le mélange.','Pendant la détente, les gaz poussent le piston. Les soupapes restent fermées.','La soupape d’échappement s’ouvre pour évacuer les gaz. Sa levée maximale atteint '+b+' millimètres.']
  case 22:return ['À '+a+' hertz, avec deux paires de pôles, le champ tourne à '+induction(a,b).sync+' tours par minute.','Le rotor tourne moins vite que le champ. Son glissement vaut '+b+' pour cent.','Sa vitesse vaut donc '+fmt(induction(a,b).rotor)+' tours par minute. Cet écart permet l’induction dans le rotor.']
  case 23:return ['Une force de '+a+' kilonewtons agit au bout d’une poutre encastrée de '+b+(b===1?' mètre.':' mètres.'),'À l’encastrement, la valeur absolue du moment atteint '+a*b+' kilonewtons mètres.','La flèche au bout vaut environ '+fmt(cantilever(a,b).mm)+' millimètres. À section constante, elle varie comme le cube de la longueur.']
  case 15:return ['L’alésage est le diamètre intérieur du cylindre. Il mesure '+a+' millimètres.','Du point mort haut au point mort bas, le piston parcourt '+b+' millimètres.','Multiplions la surface du piston par sa course. La cylindrée unitaire vaut environ '+fmt(displacement(a,b))+' centimètres cubes.']
  case 16:return ['La roue menante possède '+a+' dents. Elle tourne à six cents tours par minute.','La roue menée possède '+b+' dents. Les deux roues tournent en sens opposés.','Multiplions six cents par '+a+' et divisons par '+b+'. La vitesse de sortie vaut environ '+fmt(600*a/b)+' tours par minute.']
  case 17:return ['Une poutre de six mètres porte une charge de '+a+' kilonewtons à '+fmt(x)+' mètres de l’appui gauche.','En équilibrant les moments, on obtient environ '+fmt(right)+' kilonewtons à droite et '+fmt(left)+' à gauche.','Sous la charge, le moment fléchissant atteint environ '+fmt(moment)+' kilonewtons mètres.']
  case 18:return ['Le primaire compte '+a+' spires et reçoit une tension alternative de vingt-quatre volts.','Le flux magnétique variable traverse les deux enroulements.','Le secondaire possède '+b+' spires. Sa tension efficace vaut environ '+fmt(24*b/a)+' volts.']
  case 19:return addition(a,b).map((r,i)=>'Colonne de poids '+(1<<i)+'. '+r.x+' plus '+r.y+' avec une retenue entrante de '+r.input+'. Écrivons '+r.bit+' et reportons '+r.carry+'.'+(i===3?' La somme vaut '+(a+b)+' en base dix.':''))
  case 20:return ['Appliquons '+a+' newtons au petit piston. Sa section vaut dix centimètres carrés.','La pression transmise par le liquide vaut '+a+' kilopascals.','La grande section vaut '+b+' fois la petite. On obtient '+a*b+' newtons. Le déplacement est divisé par '+b+'.']
  default:return []
 }
}

export function guide(l:Lab):string[]{
  if(l.worked&&canSolve(l.id))return solution(l).words
  const {id,a,b,code}=l
  const n=(x:number)=>String(Math.round(x*100)/100).replace('.',',')
  if(id<3)return ['Saisissons ce programme. Observez les valeurs en mémoire.',...run(id,code).map(s=>{
    const [k,v]=s.hint.split(' ← ')
    if(!v)return 'La console affiche '+s.hint.slice('Affichage de '.length)+'.'
    const expr=s.line.split('=')[1].replace(';','').trim().replaceAll('*',' fois ').replaceAll('+',' plus ').replaceAll('-',' moins ')
    return k+' reçoit '+expr+(expr.trim()===v?'':', soit '+v)+'.'
  })]
  if(id>=15)return stepsForMachine(id,a,b)
  switch(id){
    case 3:return ['Admission. Le piston descend. La soupape d’admission laisse entrer le mélange d’air et de carburant.',
      'Compression. Les deux soupapes sont fermées. Le piston remonte et comprime le mélange.',
      'Combustion et détente. La bougie produit une étincelle. Les gaz repoussent le piston et entraînent le vilebrequin.',
      'Échappement. Le piston remonte et chasse les gaz brûlés. Le vilebrequin a accompli deux tours.']
    case 4:return ['La culasse ferme le haut du cylindre.','Dans cette vue éclatée, la soupape bleue commande l’admission et la rouge commande l’échappement.','Au centre, la bougie déclenche la combustion du mélange.','Observons le retour des pièces à leur emplacement.']
    case 5:return ['Le stator produit un champ tournant à partir de trois courants décalés.','Le rotor synchrone suit le champ. La rotation est ici ralentie.','À '+a+' hertz, pour '+b+' paire'+(b===1?'':'s')+' de pôles, la vitesse vaut environ '+n(60*a/b)+' tours par minute.']
    case 6:return ['La bobine est au repos. Le contact de la lampe est ouvert.','La commande alimente la bobine. Le contact se ferme et la lampe s’allume.','La commande est coupée. La lampe s’éteint.']
    case 7:return ['La tension vaut '+a+' volts et la résistance vaut '+b+' ohms.','Divisons la tension par la résistance. Le courant vaut environ '+n(a/b)+' ampères.']
    case 8:return ['Une charge augmente au centre de cette poutre sur deux appuis.','Les réactions sont égales. La déformation est amplifiée.','À la fin, la charge atteint '+a+' kilonewtons pour une portée de '+b+' mètres. Le moment maximal vaut '+n(a*b/4)+' kilonewtons mètres.']
    case 9:return ['Le mobile part de zéro à '+a+' mètres par seconde.','La pente reste constante. La distance parcourue est proportionnelle au temps.','Au bout de '+b+' secondes, la distance parcourue est de '+a*b+' mètres.']
    case 10:return ['La pente de la droite vaut '+a+'.','La droite coupe l’axe vertical à l’ordonnée '+b+'.']
    case 11:return ['Comptons quatre atomes d’hydrogène et deux d’oxygène.','Les mêmes atomes se réorganisent.','Deux molécules d’eau sont formées.']
    case 12:return ['Aux poumons, le sang se charge en oxygène et rejoint le cœur gauche.','Le cœur gauche propulse le sang vers les organes.','Le sang appauvri en oxygène revient au cœur droit.','Le cœur droit envoie le sang vers les poumons.']
    case 13:return ['Repérons la longitude de '+b+' degrés depuis Greenwich.','Repérons ensuite la latitude de '+a+' degrés depuis l’équateur.']
    default:return ['Au début de mille neuf cent soixante, la Table ronde politique se tient à Bruxelles.','En mai, les élections législatives préparent la transition.','Le trente juin, le Congo accède à l’indépendance.']
  }
}
export function stops(l:Lab){
  const count=guide(l).length
  if(l.id<3)return [0,...Array.from({length:count-1},(_,i)=>.43+.5*i/(count-1)),1]
  if(l.id===6)return [0,.32,.88,1]
  if(l.id===11)return [0,.25,.75,1]
  return Array.from({length:count+1},(_,i)=>i/count)
}
export function clock(l:Lab){
  const points=stops(l)
  if(l.partMs?.length!==points.length-1)return points
  const total=l.partMs.reduce((v,t)=>v+t,0)
  let sum=0
  return [0,...l.partMs.map(t=>(sum+=t)/total)]
}
export function animateAt(l:Lab,t:number){
  if(!l.partMs)return t
  const times=clock(l),points=stops(l)
  const k=times.findIndex(x=>x>t)
  if(k<1)return t
  return points[k-1]+(t-times[k-1])/(times[k]-times[k-1])*(points[k]-points[k-1])
}

export function piston(p:number){
  const angle=4*Math.PI*p
  const x=50*Math.sin(angle),y=-50*Math.cos(angle)
  return {x,y,height:y-Math.sqrt(145**2-x*x),phase:Math.min(3,Math.floor(4*p)),lift:Math.sin(Math.PI*(4*p%1))*16}
}

export type Shape={tag:string;props:Record<string,string|number>;content?:string}
export function draw(lab:Lab,progress:number,portrait=false,reduced=false){
 const {id,a,b}=lab, topic=topics[id],tau=Math.PI*2
 const elapsed=Math.min(1,Math.max(0,progress)),p=animateAt(lab,elapsed),u=reduced?Math.floor(p*16)/16:p
 if(lab.worked&&canSolve(id))return exerciseFrame(lab,elapsed,portrait,reduced,clock(lab),accents[lab.look?.accent??'lagon'],topic[0])
 const shapes:Shape[]=[]
 let dx=0,dy=0,z=1
 const X=(x:number)=>dx+x*z,Y=(y:number)=>dy+y*z
 const style=lab.look
 const cinema=!!style?.cinema
 const mint=style?accents[style.accent]:'#58efcf',gold='#ffbf69',blue='#6eb9ff',red='#ff796b',white='#f3f8ff',sub='#a3bbd2',grid='#294862',ink='#081828'
 function add(tag:string,props:Shape['props'],content?:string){shapes.push({tag,props,content})}
 function box(x:number,y:number,w:number,h:number,fill:string,r=9){add('rect',{x:X(x),y:Y(y),width:w*z,height:h*z,rx:r*z,fill})}
 function dot(x:number,y:number,r:number,fill:string,stroke='none',sw=2){add('circle',{cx:X(x),cy:Y(y),r:r*z,fill,stroke,strokeWidth:sw*z})}
 function line(x:number,y:number,x2:number,y2:number,stroke=grid,w=4){add('line',{x1:X(x),y1:Y(y),x2:X(x2),y2:Y(y2),stroke,strokeWidth:w*z,strokeLinecap:'round'})}
 function poly(points:number[][],fill:string,stroke='none'){add('polygon',{points:points.map(([x,y])=>X(x)+','+Y(y)).join(' '),fill,stroke,strokeWidth:1.8*z})}
 function label(x:number,y:number,content:string,size=25,fill=white,anchor='start',limit=660,mono=false){
   add('text',{x:X(x),y:Y(y),fontSize:z*Math.min(size,limit/(Math.max(1,content.length)*(mono?.62:.59))),fill,textAnchor:anchor,fontWeight:600,fontFamily:mono?'Consolas, monospace':'Segoe UI, Arial, sans-serif'},content)
 }
 function arrow(x:number,y:number,end:number,ey:number,c:string){
   const t=Math.atan2(ey-y,end-x)
   line(x,y,end,ey,c,4)
   poly([[end,ey],...[.45,-.45].map(k=>[end-16*Math.cos(t+k),ey-16*Math.sin(t+k)])],c)
 }
 function wrap(x:number,y:number,s:string,max=30,colour=white){
   let row=''
   for(const word of s.split(' ')){
     if(word!=='?'&&row.length+word.length>max){label(x,y,row,24,colour,'start',380);y+=31;row=''}
     row+=word+' '
   }
   label(x,y,row,24,colour,'start',380)
 }
 const W=portrait?760:1220,H=portrait?1090:620
 box(0,0,W,H,ink,24)
 box(28,25,8,55,mint,3)
 label(54,42,topic[1].toUpperCase(),18,mint)
 label(54,81,style?.heading.trim()||topic[0],35,white,'start',W-270)
 label(W-30,44,style?.brand.trim()??'VOLCANO TECH',19,gold,'end',235)
 label(W-30,78,Math.floor(elapsed*lab.seconds)+' / '+Math.round(lab.seconds)+' s',21,sub,'end')
 box(24,110,712,465,'#102940',20)
 const marks=cinema||lab.directed?clock(lab):[0,1]
 const segment=Math.max(0,marks.filter(t=>t<=elapsed).length-1)
 const beat=(elapsed-marks[segment])/((marks[segment+1]??1)-marks[segment]||1)
 const pulse=cinema&&!reduced?Math.sin(Math.PI*beat)**2:0
 if(cinema){
   for(let x=60;x<=710;x+=50)for(let y=138;y<560;y+=50)dot(x,y,1.3,'#20415b')
 }
 const zoom=lab.focus&&!reduced&&id>=3?(cinema?.026+.018*pulse:.045)*Math.sin(Math.PI*p)**2:0
 z=1+zoom;dx=30-350*zoom;dy=120-220*zoom
 const n=(v:number)=>String(Math.round(v*100)/100).replace('.',',')
 let title='',formula='',body='',question='',stage=''
 if(id<3){
   const steps=run(id,lab.code),typing=p<.43,idx=Math.min(steps.length-1,Math.floor(Math.max(0,p-.43)/.5*steps.length+1e-9))
   const showing=typing?undefined:steps[idx]
   const count=Math.floor(Math.min(1,p/.43)*lab.code.trim().length)
   const typed=lab.code.trim().slice(0,count).split(/\r?\n/)
   label(25,40,'01   /   '+(typing?'SAISIE':'EXÉCUTION PAS À PAS'),20,mint)
   typed.forEach((s,i)=>{
     if(!typing&&i===idx)box(14,61+i*45,666,42,'#194963')
     label(32,91+i*45,String(i+1),21,sub)
     label(82,91+i*45,s+(typing&&i===typed.length-1?'▏':''),27,i===idx&&!typing?gold:white,'start',580,true)
   })
   label(26,418,'Extrait · interpréteur pédagogique limité',20,sub)
   title=typing?'Prévoyez la sortie':'Ligne '+(idx+1)+' sur '+steps.length
   formula=showing?.hint??'…'
   body=showing?.variables??'En attente'
   question=showing?.output||'—'
   stage='MÉMOIRE'
 }else if(id===3){
   const {x,y,height,phase,lift}=piston(u),top=355+height,c=[blue,gold,red,sub][phase]
   box(232,111,216,top-111,c,0)
   for(const side of [-1,1]){
     const xx=340+side*118
     box(xx-10,112,20,205,'#809bad',2)
     const open=phase===(side<0?0:3)
     const vx=340+side*65
     line(vx,54,xx+side*70,54,open?c:grid,24)
     line(vx,54,vx,110,open?c:grid,24)
     line(vx,21+(open?lift:0),vx,110+(open?lift:0),white,7)
     line(vx-21,110+(open?lift:0),vx+21,110+(open?lift:0),white,9)
     if(open)arrow(side<0?105:500,54,side<0?181:576,54,c)
   }
   label(14,98,'Admission',21,blue);label(668,98,'Échappement',21,sub,'end')
   box(213,81,254,29,'#628097',4);for(const vx of [275,405]){line(vx,82,vx,108,grid,24);line(vx,82,vx,108,white,7)}box(332,58,16,57,white)
   if(phase===2&&u<.56)poly([[340,111],[326,133],[343,129],[338,152],[360,121],[344,123]],gold)
   dot(340,355,59,ink,grid,8)
   line(340,355,340+x,355+y,gold,20);line(340+x,355+y,340,top+22,sub,14)
   box(235,top,210,45,'#d2e4ef',5);line(236,top+10,444,top+10,grid)
   dot(340,top+23,9,grid);dot(340+x,355+y,10,white);dot(340,355,6,mint)
   line(449,top+16,510,top+16,c);label(518,top+24,'Piston',22,c)
   label(29,143,'Culasse',21,white);line(120,136,214,99,sub,2)
   label(518,124,phase===3?'Ouverte':'Fermée',18,phase===3?gold:sub)
   label(14,186,phase===0?'Ouverte':'Fermée',18,phase===0?mint:sub)
   label(14,221,'Bielle',20,sub)
   line(80,218,340+x*.49,(355+y+top+22)/2,sub,1.5)
   label(14,381,Math.round(720*u)+'°',26,gold)
   label(14,411,'Arbre à cames · '+Math.round(360*u)+'°',17,sub)
   label(464,389,'Vilebrequin',21,gold);line(397,371,456,380,gold,2)
   title=['Admission','Compression','Détente','Échappement'][phase];formula='Temps '+(phase+1)+' / 4'
   body=['Le mélange entre. Le piston descend.','Les soupapes sont fermées. Le piston remonte.','La combustion pousse le piston vers le bas.','Le piston remonte et chasse les gaz brûlés.'][phase]
   question='Combien de tours pour un cycle ?';stage='ESSENCE · CYCLE IDÉAL'
 }else if(id===4){
   const angle=.58+tau*u,cos=Math.cos(angle),sin=Math.sin(angle)
   const project=(x:number,y:number,h:number)=>[340+cos*x-sin*y,266+.44*(sin*x+cos*y)-h]
   const point=(x:number,y:number,h:number):[number,number]=>project(x,y,h) as [number,number]
   const plate=[[-146,-95],[146,-95],[146,95],[-146,95]]
   const lift=54*Math.sin(Math.PI*u)**2
   const corners=plate.map(([x,y])=>project(x,y,0))
   for(const i of [0,1,2,3].sort((i,j)=>corners[i][1]+corners[(i+1)%4][1]-corners[j][1]-corners[(j+1)%4][1])){
     const j=(i+1)%4
     poly([corners[i],corners[j],...[j,i].map(k=>project(plate[k][0],plate[k][1],-62))],i%2?'#396080':'#274766',ink)
   }
   poly(corners,'#819eb5',sub)
   for(const x of [-114,114])for(const y of [-63,63])dot(...point(x,y,0),9,ink,sub)
   for(const i of [-1,1,0].sort((a,b)=>sin*(a-b))){
     const x=i*80,c=i===-1?blue:i===1?red:gold
     const ring=(h:number)=>Array.from({length:32},(_,j)=>project(x+31*Math.cos(j*tau/32),31*Math.sin(j*tau/32),h))
     poly(ring(0),ink,white)
     if(i)poly(ring(12+lift),c,ink)
     line(...point(x,0,15+lift),...point(x,0,100+lift),c,i?11:20)
     if(!i)line(...point(0,0,45+lift),...point(0,0,83+lift),white,21)
   }
   label(36,39,'Admission',22,blue);label(340,39,'Bougie',22,gold,'middle');label(657,39,'Échappement',22,red,'end')
   title='Vue éclatée';formula='2 soupapes';body='Bleu · admission du mélange. Rouge · sortie des gaz. La bougie crée une étincelle.';question='Pourquoi fermer les deux soupapes ?';stage='SCHÉMA 3D · ESSENCE'
 }else if(id===5){
   const t=tau*u/b
   dot(340,222,170,ink,grid,32)
   for(let i=0;i<6*b;i++){
     const th=tau*i/(6*b),x=340+170*Math.cos(th),y=222+170*Math.sin(th)
     dot(x,y,Math.min(19,45/b),[blue,gold,red][i%3])
   }
   for(let j=0;j<2*b;j++){
     const th=t+j*Math.PI/b,x=340+92*Math.cos(th),y=222+92*Math.sin(th),c=j%2?blue:red
     line(340,222,x,y,c,Math.min(44,100/b))
     label(x,y+7,j%2?'S':'N',19,ink,'middle')
   }
   dot(340,222,16,white);arrow(340,222,340+139*Math.cos(t),222+139*Math.sin(t),mint)
   label(20,61,'Stator',21,sub);label(537,366,'Rotor',21,white)
   title='Vitesse synchrone';formula='n = 60 f / p';stage='UN CYCLE AU RALENTI';body=a+' Hz · '+b+' paire(s) de pôles. Vitesse de rotation de '+n(60*a/b)+' tr/min.';question='Que devient n si p double ?'
 }else if(id===6||id===7){
   const relay=id===6,on=!relay||u>=.32&&u<.88
   for(const x of relay?[54,396]:[170]){
     const w=relay?230:340
     line(x,228,x,85,sub);line(x,85,x+w,85,sub);line(x+w,85,x+w,353,sub);line(x+w,353,x,353,sub);line(x,353,x,256,sub)
     line(x-30,228,x+30,228,white,6);line(x-16,256,x+16,256,white,6);label(x-32,206,'+',24,gold)
     if(relay){
       box(x+51,50,111,48,'#102940',0);dot(x+51,85,6,white);dot(x+162,85,6,white)
       line(x+51,85,x+162,on?85:32,on?mint:gold)
       if(x===54){
         box(x+w-16,146,32,130,ink)
         for(let i=0;i<7;i++)line(x+w-20,158+17*i,x+w+20,165+17*i,on?mint:sub,8)
         label(x+88,222,'Bobine',22)
       }else{
         dot(x+w,212,44,on?gold:ink,white,4)
         for(const s of [-1,1])line(x+w-30,212+s*30,x+w+30,212-s*30,on?ink:sub)
         label(x+50,222,'Lampe',22)
       }
     }else{
       box(x+w-20,157,40,133,gold,2);label(x+w+35,230,b+' Ω',24,gold)
       label(65,247,a+' V',24,white);arrow(255,85,420,85,mint)
       dot(255+165*(u*4%1),85,9,mint);label(340,55,'I',25,mint,'middle')
     }
   }
   if(relay&&on)arrow(308,140,450,100,gold)
   title=relay?(on?'Contact fermé':'Contact ouvert'):'Courant continu'
   formula=relay?(on?'Lampe allumée':'Lampe éteinte'):'I = U / R'
   stage=relay?'CONTACT NORMALEMENT OUVERT':'CIRCUIT RÉSISTIF'
   body=relay?'La bobine commande le contact par attraction magnétique. Les circuits sont isolés.':a+' V ÷ '+b+' Ω ≈ '+n(a/b)+' A. La flèche indique le sens conventionnel.'
   question=relay?'Que se passe-t-il si on coupe la commande ?':'Que se passe-t-il si R double ?'
 }else if(id===8){
   const force=a*u
   const def=(s:number)=>{const x=Math.min(s,1-s);return 65*u*x*(3-4*x*x)}
   for(let i=0;i<60;i++)line(75+9*i,145+def(i/60),84+9*i,145+def((i+1)/60),blue,16)
   for(const x of [75,615]){
     poly([[x,153],[x-25,193],[x+25,193]],sub)
     if(x===615)for(const d of [-14,14])dot(x+d,201,7,white)
     arrow(x,259,x,208,mint)
     label(x,286,n(force/2)+' kN',20,mint,'middle')
   }
   arrow(345,56,345,133+def(.5),gold);label(345,42,n(force)+' kN',24,gold,'middle')
   label(345,268,'L = '+b+' m',23,white,'middle')
   poly([[75,409],[345,409-91*u],[615,409]],'#20676a',mint)
   label(345,306,'M (kN·m)',19,mint,'middle')
   title='Charge centrée';formula='M max = F L / 4';stage='FLÈCHE AMPLIFIÉE';body='Poutre sur deux appuis. Moment maximal à mi-portée ≈ '+n(force*b/4)+' kN·m. Poids propre négligé.';question='Pourquoi les réactions sont-elles égales ?'
 }else if(id===9||id===10){
   const m=id===9,origin=m?80:346,y0=m?300:217
   const x=(s:number)=>origin+s*(m?510:90)
   const y=(s:number)=>y0-(m?235*s:(a*s+b)*158/(3*Math.abs(a)+Math.abs(b)||1))
   for(let i=0;i<=6;i++){line(76+90*i,52,76+90*i,m?303:381,grid,1);line(76,53+i*(m?41:54),616,53+i*(m?41:54),grid,1)}
   arrow(origin,m?305:389,origin,28,sub);arrow(65,y0,642,y0,sub)
   label(origin-15,31,m?'d (m)':'y',20,white,'end');label(654,y0+7,m?'t (s)':'x',18)
   const s=m?u:6*u-3
   line(x(m?0:-3),y(m?0:-3),x(s),y(s),mint,6)
   dot(x(s),y(s),10,gold);label(650,28,m?n(u*b)+' s · '+n(a*b*u)+' m':'('+n(s)+' ; '+n(a*s+b)+')',20,gold,'end')
   if(m){
     label(54,73,String(a*b),18,sub,'end');label(590,331,String(b),19,sub,'middle')
     line(46,411,653,411,sub);const pos=x(s)
     box(pos-39,368,78,28,gold);box(pos-24,351,43,24,blue)
     for(const h of [-24,24])dot(pos+h,399,11,ink,white,3)
   }else{
     for(const i of [-3,-2,-1,1,2,3])label(x(i),y0+28,String(i),18,sub,'middle')
     dot(x(0),y(0),6,blue);label(366,y(0)-8,'b = '+b,18,blue)
   }
   title=m?'Vitesse constante':'Pente et origine';formula=m?'d = v × t':'y = '+a+'x '+(b<0?'− ':'+ ')+Math.abs(b)
   stage=m?'DÉPART À ZÉRO':'LECTURE DU GRAPHIQUE';body=m?'À '+a+' m/s pendant '+b+' s, le mobile parcourt '+a*b+' m.':'Quand x augmente de 1, y varie de '+a+'. Pour x = 0, on obtient '+b+'.';question=m?'Comment reconnaître la vitesse sur le graphe ?':'Où la droite coupe-t-elle l’axe vertical ?'
 }else if(id===11){
   const k=Math.min(1,Math.max(0,2*u-.5))
   const atom=(x:number,y:number,o:boolean)=>{dot(x,y,o?46:29,o?red:blue,white);label(x,y+8,o?'O':'H',23,ink,'middle')}
   for(const sign of [-1,1]){
     const cx=346+sign*(51+113*k)
     atom(cx,165+45*k,true)
     for(const side of [-1,1])atom(346+sign*(215-51*k)+side*(30+29*k),315-59*k,false)
   }
   label(346,57,'2 H₂  +  O₂   →   2 H₂O',35,white,'middle')
   label(346,401,'H × 4     O × 2',24,mint,'middle')
   title='Bilan atomique';formula='2 H₂ + O₂ → 2 H₂O';stage='RÉARRANGEMENT SCHÉMATIQUE';body='Les atomes se conservent. Le schéma illustre le bilan global de la réaction.';question='Pourquoi faut-il deux molécules de dihydrogène ?'
 }else if(id===12){
   const nodes=[[350,61],[533,217],[350,380],[167,217]]
   nodes.forEach(([x,y],i)=>{
     const [xx,yy]=nodes[(i+1)%4],c=i<2?red:blue,k=(u*4)%1
     arrow(x,y,(x+xx)/2,(y+yy)/2,c);line((x+xx)/2,(y+yy)/2,xx,yy,c)
     if(Math.floor(u*4)%4===i)dot(x+k*(xx-x),y+k*(yy-y),13,white)
   })
   nodes.forEach(([x,y],i)=>{box(x-90,y-27,180,54,ink);label(x,y+8,['Poumons','Cœur gauche','Organes','Cœur droit'][i],22,white,'middle')})
   title='Deux circuits';formula='O₂ et CO₂';stage='CIRCULATION SIMPLIFIÉE';body='Rouge · sang riche en oxygène. Bleu · sang pauvre en oxygène. Le sang reste rouge dans le corps.';question='Quel côté du cœur envoie le sang aux poumons ?'
 }else if(id===13){
   for(let i=0;i<=12;i++)line(47+i*50,65,47+i*50,365,i===6?mint:grid,2)
   for(let i=0;i<=6;i++)line(47,65+i*50,647,65+i*50,i===3?gold:grid,2)
   const x=347+b*5/3*Math.min(1,2*u),y=215-a*5/3*Math.max(0,2*u-1)
   line(347,215,x,215,white);line(x,215,x,y,white);dot(x,y,10,red)
   label(347,42,'Nord',20,white,'middle');label(347,399,'Sud',20,white,'middle');label(48,393,'180° O',19,sub);label(647,393,'180° E',19,sub,'end')
   title='Repérer un point';formula=a+'°  /  '+b+'°';stage='GRILLE ÉQUIRECTANGULAIRE';body='Jaune · équateur. Vert · Greenwich. Les latitudes sud et longitudes ouest sont négatives.';question='Dans quels hémisphères se situe ce point ?'
 }else if(id===15){
   const h=Math.min(1,Math.max(0,3*u-1)),diam=2*a,depth=2*b,cx=282,y=99
   const l=cx-diam/2,r=cx+diam/2,theta=h*Math.PI
   const pin=depth/2*(1-Math.cos(theta))+2*depth-Math.sqrt((2*depth)**2-(depth/2*Math.sin(theta))**2)
   box(l-15,y-18,diam+30,depth+75,'#516a7e')
   box(l,y-12,diam,depth+69,ink,0)
   box(l,y,diam,pin,'#216973',0)
   for(const end of [y,y+depth])line(l-65,end,r+45,end,sub,2)
   label(l-80,y+6,'PMH',19,sub,'end')
   label(l-80,y+depth+6,'PMB',19,sub,'end')
   arrow(cx,54,l,54,mint);arrow(cx,54,r,54,mint)
   label(cx,35,'D = '+a+' mm',22,mint,'middle')
   arrow(r+54,y+depth/2,r+54,y,gold);arrow(r+54,y+depth/2,r+54,y+depth,gold)
   label(r+75,y+depth/2,'C = '+b+' mm',22,gold)
   box(l+2,y+pin,diam-4,38,white,3)
   line(l+4,y+pin+7,r-4,y+pin+7,grid,3)
   line(cx,y+pin+23,cx,399,sub,13)
   dot(cx,y+pin+23,9,grid)
   label(655,409,n(displacement(a,pin/2))+' cm³',26,mint,'end')
   title='Cylindrée unitaire';formula='V = π D² C / 4';stage='VOLUME BALAYÉ'
   body='D = '+a+' mm et C = '+b+' mm. Sur toute la course, V ≈ '+n(displacement(a,b))+' cm³.'
   question='Quelle cylindrée pour quatre cylindres identiques ?'
 }else if(id===16){
   const unit=Math.min(144/Math.max(a,b),276/(a+b)),r1=unit*a,r2=unit*b
   const x1=350-r2,x2=350+r1,cy=219
   function wheel(x:number,r:number,count:number,angle:number,c:string){
     const points:number[][]=[]
     for(let i=0;i<count;i++)for(const [offset,t] of [[-.36,-2.2],[-.15,1.8],[.15,1.8],[.36,-2.2]]){
       const th=angle+(i+offset)*tau/count
       points.push([x+(r+t*unit)*Math.cos(th),cy+(r+t*unit)*Math.sin(th)])
     }
     poly(points,c)
     dot(x,cy,r*.69,ink)
     for(let j=0;j<5;j++){
       const th=angle+j*tau/5
       line(x,cy,x+.72*r*Math.cos(th),cy+.72*r*Math.sin(th),c,Math.max(5,r*.11))
     }
     dot(x,cy,.25*r,c);dot(x,cy,.12*r,ink)
     dot(x+.79*r*Math.cos(angle),cy+.79*r*Math.sin(angle),6,white,ink)
   }
   wheel(x1,r1,a,tau*u,mint)
   wheel(x2,r2,b,Math.PI+Math.PI/b-tau*u*a/b,gold)
   label(40,40,'1   Menante · '+a+' dents',22,mint)
   label(656,40,'2   Menée · '+b+' dents',22,gold,'end')
   arrow(58,396,123,396,mint);label(135,404,'600 tr/min',23,mint)
   arrow(451,396,386,396,gold);label(465,404,n(600*a/b)+' tr/min',23,gold)
   title=a===b?'Vitesses égales':a<b?'Réduction':'Multiplication';formula='n₂ = n₁ × Z₁ / Z₂'
   stage='ENGRENAGE EXTÉRIEUR · RALENTI'
   body='Pour un tour de la roue 1, la roue 2 effectue environ '+n(a/b)+' tour(s) en sens inverse.'
   question='Que se passe-t-il si on inverse les deux roues ?'
 }else if(id===17){
   const {x,left,right,moment}=beam(a,b),point=65+95*x,part=Math.min(1,Math.floor(p*3+1e-9)/2)
   line(65,136,635,136,blue,15)
   for(const pos of [65,635]){
     poly([[pos,145],[pos-23,181],[pos+23,181]],sub)
     if(pos===635)for(const s of [-1,1])dot(pos+12*s,189,7,white)
     label(pos,118,pos===65?'A':'B',19,sub,'middle')
   }
   arrow(point,52,point,126,gold)
   label(point,38,a+' kN',25,gold,'middle')
   label(350,182,'x = '+n(x)+' m depuis A',21,white,'middle')
   label(350,214,'L = 6 m',20,sub,'middle')
   if(part>=.5){
     arrow(65,260,65,195,mint);arrow(635,260,635,204,mint)
     label(30,290,n(left)+' kN',22,mint)
     label(665,290,n(right)+' kN',22,mint,'end')
   }
   line(65,406,635,406,grid,3)
   if(part===1){
     const height=102*moment/(1.5*a)
     poly([[65,406],[point,406-height],[635,406]],'#216973',mint)
     line(point,299,point,402,sub,1)
     label(350,287,n(moment)+' kN·m',22,gold,'middle')
   }else label(350,364,'Diagramme du moment',21,sub,'middle')
   title='Charge décentrée';formula='Rᴮ = F × x / L';stage='POIDS PROPRE NÉGLIGÉ'
   body=part===0?'Quelle réaction est la plus grande ? Observez la position de la charge.':part<1?'Rᴮ ≈ '+n(right)+' kN. Par équilibre vertical, Rᴬ = F − Rᴮ ≈ '+n(left)+' kN.':'M max = Rᴬ × x ≈ '+n(moment)+' kN·m. Le maximum se trouve sous la charge.'
   question='Où placer F pour égaliser les réactions ?'
 }else if(id===18){
   box(180,64,340,296,'#617a90',28);box(238,122,224,180,'#102940',13)
   const strength=Math.cos(2*tau*u)
   for(let j=0;j<4;j++){
     const corners=[[209,94],[491,94],[491,330],[209,330]]
     const [x,y]=corners[j],[xx,yy]=corners[(j+1)%4]
     line(x,y,xx,yy,strength>=0?mint:gold,2+6*Math.abs(strength))
   }
   arrow(strength>=0?300:400,94,strength>=0?400:300,94,white)
   for(const [x,turns,side,c] of [[209,a,-1,blue],[491,b,1,gold]] as const){
     const count=Math.max(2,Math.round(turns/10))
     for(let j=0;j<count;j++)line(x-46,142+140*j/count,x+46,149+140*j/count,c,Math.min(9,90/count))
     for(const yy of [142+(side>0?7:0),142+(side>0?7:0)+140*(count-1)/count]){
       line(x+side*46,yy,x+side*134,yy,c)
       dot(x+side*134,yy,6,ink,c,3)
     }
     label(x,40,turns+' spires',23,c,'middle')
     label(x,402,side<0?'24 V ~':n(24*b/a)+' V ~',24,c,'middle')
   }
   label(350,200,'Flux alternatif',20,white,'middle')
   label(350,235,'Φ',32,mint,'middle')
   title=b>a?'Élévateur':b===a?'Rapport unitaire':'Abaisseur';formula='U₂ / U₁ = N₂ / N₁'
   stage='TRANSFORMATEUR IDÉAL'
   body='Tensions efficaces. U₂ = 24 × '+b+' / '+a+' ≈ '+n(24*b/a)+' V. Enroulements schématisés.'
   question='Quelle tension si N₂ double à N₁ constant ?'
 }else if(id===19){
   const steps=addition(a,b),i=Math.min(3,Math.floor(4*p+1e-9)),row=steps[i]
   label(35,42,'POIDS',19,sub)
   label(35,105,'Retenue',19,gold)
   label(35,171,'A = '+a,22,blue)
   label(35,237,'B = '+b,22,blue)
   label(35,323,'Somme',20,mint)
   label(164,237,'+',28,white)
   for(let j=0;j<5;j++){
     const x=596-91*j
     if(i===j)box(x-34,59,68,292,'#214a62',13)
     label(x,42,String(1<<j),22,sub,'middle')
     if(j<=i+1)label(x,108,String(j?steps[j-1].carry:0),25,gold,'middle')
     if(j<4){
       label(x,173,String(steps[j].x),34,white,'middle')
       label(x,239,String(steps[j].y),34,white,'middle')
     }
     if(j<=i||j===4&&i===3)label(x,325,String(j<4?steps[j].bit:steps[3].carry),36,mint,'middle')
   }
   line(154,268,650,268,sub,3)
   arrow(567-91*i,86,539-91*i,86,gold)
   label(350,406,i===3?(a+b).toString(2).padStart(5,'0')+' en binaire = '+(a+b)+' en décimal':'Lecture de droite à gauche',24,mint,'middle')
   title='Poids '+(1<<i);formula=row.x+' + '+row.y+' + '+row.input+' = '+row.sum
   stage='CALCUL DE LA COLONNE EN BASE DIX'
   body='Bit écrit · '+row.bit+'. Retenue vers la gauche · '+row.carry+'. La somme de cette colonne vaut '+row.sum+' en décimal.'
   question='Pourquoi prévoir un cinquième bit ?'
 }else if(id===20){
   const ratio=Math.sqrt(b),dy=70*Math.min(1,Math.max(0,(p-.25)/.65)),w=80*ratio
   box(85,322,430,52,blue,0)
   line(85,374,515,374,sub,7)
   for(const [cx,width,y,c] of [[125,80,167+dy,gold],[490,w,183-dy/b,mint]] as const){
     const l=cx-width/2,r=cx+width/2
     box(l,y,width,374-y,blue,0)
     line(l,97,l,cx===125?374:322,sub,7)
     line(r,97,r,cx===125?322:374,sub,7)
     box(l,y-12,width,20,white,3)
     line(cx,y-11,cx,y-69,c,17)
     box(l-7,y-82,width+14,14,c)
   }
   line(85,374,490+w/2,374,sub,6)
   arrow(125,54,125,78+dy,gold)
   arrow(490,93-dy/b,490,43,mint)
   label(125,35,a+' N',23,gold,'middle')
   label(490,28,a*b+' N',23,mint,'middle')
   label(125,411,'10 cm²',22,gold,'middle');label(490,411,10*b+' cm²',22,mint,'middle')
   label(291,295,a+' kPa',23,white,'middle')
   title='Principe de Pascal';formula='F₂ = F₁ × S₂ / S₁';stage='PRESSE IDÉALE · SANS PERTES'
   body='Section multipliée par '+b+'. Pour 10 cm de descente, le grand piston monte de '+n(10/b)+' cm environ.'
   question='Gagne-t-on aussi du travail mécanique ?'
 }else if(id===21){
   const {intake,exhaust,degrees}=valves(u,b)
   const phase=Math.min(3,Math.floor(u*4))
   title=phases[id][phase];formula=degrees+'°  ·  '+a/2+' tr/min'
   stage='ANGLE VILEBREQUIN · RÉGIME ARBRE À CAMES'
   question='Combien de tours fait l’arbre pour deux tours du vilebrequin ?'
   body=guide(lab)[phase]
   box(55,86,590,65,'#587186',6)
   box(103,151,494,88,'#0a1e32',0)
   for(const [j,x] of [198,502].entries()){
     const c=j?gold:mint,h=j?exhaust:intake,dyValve=h*3.8
     label(x,28,j?'Échappement':'Admission',24,c,'middle')
     box(x-87,101,174,50,ink,3)
     box(x-56,91,112,54,'#415971',3)
     line(x,47+dyValve,x,151+dyValve,white,12)
     for(let k=0;k<5;k++)line(x-26,50+dyValve+k*(68-dyValve)/5,x+26,50+dyValve+(k+1)*(68-dyValve)/5,sub,3)
     line(x-32,47+dyValve,x+32,47+dyValve,white,6)
     poly([[x-66,144+dyValve],[x+66,144+dyValve],[x+78,155+dyValve],[x-78,155+dyValve]],c)
     label(x,228,n(h)+' mm',23,c,'middle')
     if(h>0.3)for(const sign of [-1,1]){
       const xp=x+sign*70
       if(j)arrow(xp+sign*34,185,xp,124,c)
       else arrow(xp,124,xp+sign*34,185,c)
     }
   }
   label(350,271,'Levée idéale · sans croisement',21,sub,'middle')
   for(let k=0;k<=4;k++){
     const x=62+k*144
     line(x,288,x,383,grid,2);label(x,416,180*k+'°',19,sub,'middle')
   }
   for(let k=0;k<96;k++){
     const y=(t:number)=>383-7*Math.max(valves(t,b).intake,valves(t,b).exhaust)
     line(62+6*k,y(k/96),68+6*k,y((k+1)/96),k<24?mint:k>=72?gold:sub,4)
   }
   line(62+576*u,288,62+576*u,385,white,2)
   dot(62+576*u,383-7*Math.max(intake,exhaust),7,white)
 }else if(id===22){
   const {sync,rotor}=induction(a,b)
   const phase=Math.min(2,Math.floor(3*u))
   title=phases[id][phase];stage='DEUX PAIRES DE PÔLES'
   formula=['nₛ = 60 f / 2','n = nₛ (1 − g)','Δn = '+n(sync-rotor)+' tr/min'][phase]
   body=guide(lab)[phase];question='À fréquence fixe, que devient la vitesse si le glissement augmente ?'
   const angle=tau*4*u*a/50
   const radial=(r:number,t:number):[number,number]=>[215+r*Math.sin(t),215-r*Math.cos(t)]
   dot(215,215,176,ink,grid,22)
   for(let k=0;k<36;k++)line(...radial(155,k*tau/36),...radial(180,k*tau/36),sub,5)
   dot(215,215,120,'#234961',blue,3)
   for(let k=0;k<20;k++)dot(...radial(106,k*tau/20+angle*rotor/sync),6,gold)
   for(let k=0;k<4;k++){
     const t=angle+k*tau/4
     dot(...radial(143,t),19,k%2?blue:mint)
     const [x,y]=radial(143,t)
     label(x,y+7,k%2?'S':'N',19,ink,'middle')
   }
   arrow(215,215,...radial(173,angle),mint)
   arrow(215,215,...radial(100,angle*rotor/sync),gold)
   dot(215,215,14,white)
   for(const [j,v] of [sync,rotor].entries()){
     const y=90+j*138,c=j?gold:mint
     label(440,y,j?'Rotor':'Champ',24,c)
     label(440,y+39,n(v)+' tr/min',26,white,'start',236)
     box(440,y+60,218,10,grid);box(440,y+60,218*v/1800,10,c)
   }
   label(440,362,'g = '+b+' %',27,white)
   label(348,430,'Repères de vitesse · rotation ralentie',19,sub,'middle')
 }else if(id===23){
   const {moment,mm}=cantilever(a,b)
   const phase=Math.min(2,Math.floor(3*u)),f=Math.min(1,3*u)
   title=phases[id][phase];stage='ACIER · E = 210 GPa · I = 800 cm⁴'
   formula=['F = '+a+' kN','|M₀| = '+n(moment)+' kN·m','δ ≈ '+n(mm)+' mm'][phase]
   body=guide(lab)[phase];question='Si la longueur double à force constante, par combien multiplie-t-on la flèche ?'
   const length=125*b,end=110+length
   const y=(s:number)=>142+mm*f*2*s*s*(3-s)/2
   box(75,65,35,181,'#627d92',3)
   for(let i=0;i<8;i++)line(53,96+i*20,75,74+i*20,sub,3)
   line(110,142,end,142,sub,2)
   for(let k=0;k<50;k++)line(110+length*k/50,y(k/50),110+length*(k+1)/50,y((k+1)/50),mint,14)
   arrow(end,y(1)-80,end,y(1)-12,gold)
   label(end,y(1)-95,n(a*f)+' kN',23,gold,'middle')
   label(110+length/2,263,'L = '+b+' m',22,white,'middle')
   line(110,305,610,305,grid,2)
   if(phase>0){
     poly([[110,305],[end,305],[110,305+moment*4]],'#286072',mint)
     label(125,337,'|M|',21,white)
     label(595,379,'Moment maximal à gauche',21,sub,'end')
   }
   label(349,429,'Déformée amplifiée · charge en bout',19,sub,'middle')
 }else{
   const events=['Table ronde','Élections','Indépendance']
   const i=Math.min(2,Math.floor(3*u))
   line(98,223,588,223,grid,9);line(98,223,98+i*245,223,mint,8)
   events.forEach((e,j)=>{dot(98+j*245,223,14,j<=i?gold:sub);label(98+j*245,179,['Janv. – fév.','Mai','30 juin'][j],24,j===i?gold:sub,'middle');label(98+j*245,272,e,23,j<=i?white:sub,'middle',202)})
   title=events[i];formula='Congo · 1960';stage='REPÈRES CHRONOLOGIQUES';body=['La Table ronde politique se tient à Bruxelles.','Les élections législatives préparent la transition.','Le Congo accède à l’indépendance le 30 juin.'][i];question='Quels événements précèdent le 30 juin ?'
 }
 dx=portrait?160:760;dy=portrait?590:110;z=1
 if(cinema&&!reduced)dy+=9*(1-Math.min(1,elapsed*lab.seconds/.42))**3
 box(0,0,436,465,'#132f49',20)
 if(cinema)box(26,143,Math.max(4,384*(reduced?1:Math.min(1,beat*4))),4,mint,2)
 const directed=lab.directed&&id>=3
 const lines=directed?guide(lab):[]
 const cue=Math.min(segment,lines.length-1)
 if(directed){
   stage='ÉTAPE '+(cue+1)+' / '+lines.length
   body=lines[cue]
   if(id===7){
     title=cue===0?'Lire les données':'Calculer l’intensité'
     formula=cue===0?'U = '+a+' V    R = '+b+' Ω':'I = '+a+' ÷ '+b+' ≈ '+n(a/b)+' A'
   }
 }
 label(26,51,title,30,white,'start',384)
 label(26,117,formula,35,gold,'start',384,id<3)
 if(!cinema)line(26,145,410,145,grid,2)
 label(26,185,stage,18,mint,'start',384)
 if(id<3){
   const rows=body.split('   ')
   rows.forEach((t,i)=>label(26+i%2*195,218+Math.floor(i/2)*28,t,19,white,'start',184,true))
 }else if(directed)wrap(26,224,body,32)
 else wrap(26,224,body)
 if(directed&&cue<lines.length-1){
   label(26,405,'SUITE',16,sub)
   for(let j=0;j<lines.length;j++)box(95+j*70,393,59,9,j<=cue?mint:grid,4)
 }else{
 label(26,351,id<3?'CONSOLE':'À VOUS DE JOUER',18,mint)
 if(id<3){
   const outs=question.split('   ')
   outs.forEach((t,i)=>label(26+i%3*131,384+Math.floor(i/3)*29,t,22,white,'start',123,true))
 }else wrap(26,389,style?.question.trim()||question,30)
 }
 dx=0;dy=0
 box(26,H-23,W-52,6,grid);box(26,H-23,(W-52)*elapsed,6,mint)
 if(cinema)for(const mark of marks.slice(1,-1))dot(26+(W-52)*mark,H-20,5,mark<=elapsed?mint:sub,ink,1)
 return {W,H,shapes}
}
