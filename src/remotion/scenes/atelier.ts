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
  ['Indépendance du Congo','Histoire','indépendance|histoire|congo','En mille neuf cent soixante, la Table ronde puis les élections précèdent la proclamation de l’indépendance du Congo le trente juin.']
] as const
export const controls:Record<number,[string,number,number,number][]> = {
  5:[['Fréquence (Hz)',1,60,50],['Paires de pôles',1,4,1]],
  7:[['Tension (V)',1,48,12],['Résistance (Ω)',1,100,6]],
  8:[['Force (kN)',1,50,10],['Portée (m)',1,12,4]],
  9:[['Vitesse (m/s)',1,40,20],['Durée physique (s)',1,60,15]],
  10:[['Coefficient a',-6,6,2],['Ordonnée b',-6,6,1]],
  13:[['Latitude (°)',-90,90,-12],['Longitude (°)',-180,180,27]]
}
export type Lab={id:number;a:number;b:number;code:string;seconds:number;focus:boolean;partMs?:number[]}
export function preset(id:number):Lab{
  const [a,b]=controls[id]??[]
  return {id,a:a?.[3]??0,b:b?.[3]??0,seconds:id===3?24:15,focus:true,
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
    const {id,a,b,seconds,code,focus,partMs}=JSON.parse(s.slice(marker.length))
    if(!Number.isInteger(id)||!topics[id]||typeof code!=='string'||typeof focus!=='boolean'||!Number.isInteger(seconds)||seconds<6||seconds>60)return null
    if(![a,b].every(Number.isInteger)||(controls[id]??[]).some(([,lo,hi],i)=>[a,b][i]<lo||[a,b][i]>hi))return null
    if(id<3)run(id,code)
    const model={id,a,b,seconds,code,focus}
    if(partMs!==undefined){
      if(!Array.isArray(partMs)||partMs.length!==guide(model).length||partMs.some(t=>!Number.isInteger(t)||t<100||t>300000)||partMs.reduce((x,y)=>x+y,0)>300000)return null
      return {...model,partMs}
    }
    return model
  }catch{return null}
}
export function guide(l:Lab):string[]{
  const {id,a,b,code}=l
  const n=(x:number)=>String(Math.round(x*100)/100).replace('.',',')
  if(id<3)return ['Saisissons ce programme. Observez les valeurs en mémoire.',...run(id,code).map(s=>{
    const [k,v]=s.hint.split(' ← ')
    if(!v)return 'La console affiche '+s.hint.slice('Affichage de '.length)+'.'
    const expr=s.line.split('=')[1].replace(';','').trim().replaceAll('*',' fois ').replaceAll('+',' plus ').replaceAll('-',' moins ')
    return k+' reçoit '+expr+(expr.trim()===v?'':', soit '+v)+'.'
  })]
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
 const shapes:Shape[]=[]
 let dx=0,dy=0,z=1
 const X=(x:number)=>dx+x*z,Y=(y:number)=>dy+y*z
 const mint='#58efcf',gold='#ffbf69',blue='#6eb9ff',red='#ff796b',white='#f3f8ff',sub='#a3bbd2',grid='#294862',ink='#081828'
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
 label(54,81,topic[0],35,white,'start',W-270)
 label(W-30,44,'VOLCANO TECH',19,gold,'end')
 label(W-30,78,Math.floor(elapsed*lab.seconds)+' / '+Math.round(lab.seconds)+' s',21,sub,'end')
 box(24,110,712,465,'#102940',20)
 const zoom=lab.focus&&!reduced&&id>=3?0.045*Math.sin(Math.PI*p)**2:0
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
 }else{
   const events=['Table ronde','Élections','Indépendance']
   const i=Math.min(2,Math.floor(3*u))
   line(98,223,588,223,grid,9);line(98,223,98+i*245,223,mint,8)
   events.forEach((e,j)=>{dot(98+j*245,223,14,j<=i?gold:sub);label(98+j*245,179,['Janv. – fév.','Mai','30 juin'][j],24,j===i?gold:sub,'middle');label(98+j*245,272,e,23,j<=i?white:sub,'middle',202)})
   title=events[i];formula='Congo · 1960';stage='REPÈRES CHRONOLOGIQUES';body=['La Table ronde politique se tient à Bruxelles.','Les élections législatives préparent la transition.','Le Congo accède à l’indépendance le 30 juin.'][i];question='Quels événements précèdent le 30 juin ?'
 }
 dx=portrait?160:760;dy=portrait?590:110;z=1
 box(0,0,436,465,'#132f49',20)
 label(26,51,title,30,white,'start',384)
 label(26,117,formula,35,gold,'start',384,id<3)
 line(26,145,410,145,grid,2);label(26,185,stage,18,mint,'start',384)
 if(id<3){
   const rows=body.split('   ')
   rows.forEach((t,i)=>label(26+i%2*195,218+Math.floor(i/2)*28,t,19,white,'start',184,true))
 }else wrap(26,224,body)
 label(26,351,id<3?'CONSOLE':'À VOUS DE JOUER',18,mint)
 if(id<3){
   const outs=question.split('   ')
   outs.forEach((t,i)=>label(26+i%3*131,384+Math.floor(i/3)*29,t,22,white,'start',123,true))
 }else wrap(26,389,question,30)
 dx=0;dy=0
 box(26,H-23,W-52,6,grid);box(26,H-23,(W-52)*elapsed,6,mint)
 return {W,H,shapes}
}
