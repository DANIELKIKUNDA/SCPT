import type {Lab,Shape} from './atelier'
import {hasMath,markMath,mathShapes} from '../utils/math-text'

export const stages=['Données','Inconnue','Formule','Calcul','Résultat']
export const canSolve=(id:number)=>[7,9,15,16,18].includes(id)
export function solution({id,a,b}:Lab){
 const problem=(()=>{
   switch(id){
     case 7:return {given:'U = '+a+' V     R = '+b+' Ω',ask:'I = ?   (A)',rule:'I = U / R',calc:'I = '+a+' ÷ '+b,key:'I',value:a/b,unit:'A',name:'l’intensité du courant',spoken:'ampères',
       words:['Une résistance de '+b+' ohms est soumise à une tension de '+a+' volts.','Quelle est l’intensité du courant qui la traverse ?','La loi d’Ohm donne l’intensité en divisant la tension par la résistance.','Divisons '+a+' par '+b+'.'],question:'Et si la résistance doublait à tension constante ?'}
     case 9:return {given:'v = '+a+' m/s     t = '+b+' s',ask:'d = ?   (m)',rule:'d = v × t',calc:'d = '+a+' × '+b,key:'d',value:a*b,unit:'m',name:'la distance parcourue',spoken:'mètres',
       words:['Une voiture roule à vitesse constante, à '+a+' mètres par seconde pendant '+b+' secondes.','Quelle distance parcourt-elle ?','Multiplions la vitesse par la durée du trajet.','Calculons '+a+' fois '+b+'.'],question:'Même vitesse, durée doublée. Quelle distance ?'}
     case 15:return {given:'D = '+a+' mm    C = '+b+' mm',ask:'V = ?   (cm³)',rule:'V = π D² C / 4',calc:'π × '+a+'² × '+b+' ÷ 4 000',key:'V',value:Math.PI*a*a*b/4000,unit:'cm³',name:'la cylindrée unitaire',spoken:'centimètres cubes',
       words:['L’alésage mesure '+a+' millimètres et la course du piston mesure '+b+' millimètres.','Quelle est la cylindrée de ce cylindre en centimètres cubes ?','Multiplions la surface du piston par sa course. La surface vaut pi fois le diamètre au carré divisé par quatre.','Multiplions pi par '+a+' au carré et par '+b+'. Divisons par quatre, puis par mille pour convertir en centimètres cubes.'],question:'Que devient le volume si la course double ?'}
     case 16:return {given:'Z₁ = '+a+'    Z₂ = '+b+'    n₁ = 600 tr/min',ask:'n₂ = ?   (tr/min)',rule:'n₂ = n₁ × Z₁ / Z₂',calc:'n₂ = 600 × '+a+' ÷ '+b,key:'n₂',value:600*a/b,unit:'tr/min',name:'la vitesse de la roue menée',spoken:'tours par minute',
       words:['La menante possède '+a+' dents et tourne à six cents tours par minute. La menée possède '+b+' dents.','Quelle est la vitesse de la roue menée ?','La vitesse de sortie est égale à la vitesse d’entrée multipliée par le rapport des nombres de dents de la menante et de la menée.','Multiplions six cents par '+a+' et divisons par '+b+'.'],question:'Dans quel sens tourne la roue menée ?'}
     case 18:return {given:'N₁ = '+a+'    N₂ = '+b+'    U₁ = 24 V',ask:'U₂ = ?   (V)',rule:'U₂ = U₁ × N₂ / N₁',calc:'U₂ = 24 × '+b+' ÷ '+a,key:'U₂',value:24*b/a,unit:'V',name:'la tension au secondaire',spoken:'volts',
       words:['Un transformateur idéal reçoit vingt-quatre volts alternatifs. Il a '+a+' spires au primaire et '+b+' au secondaire.','Quelle tension obtient-on au secondaire ?','Le rapport des tensions est égal au rapport des nombres de spires.','Multiplions vingt-quatre par '+b+' et divisons par '+a+'.'],question:'Que se passe-t-il si on inverse les bobinages ?'}
     default:throw Error('Exercice indisponible')
   }
 })()
 const rounded=Math.round(problem.value*100)/100
 const approx=rounded!==problem.value
 const number=String(rounded).replace('.',',')
 const result=problem.key+(approx?' ≈ ':' = ')+number+' '+problem.unit
 const spoken=rounded<2?problem.spoken.replace('mètres cubes','mètre cube').replace('tours par minute','tour par minute').replace(/s$/u,''):problem.spoken
 const words=[...problem.words,'On obtient pour '+problem.name+(approx?' environ ':' ')+number+' '+spoken+'.']
 return {words,values:[problem.given,problem.ask,problem.rule,problem.calc,result],question:problem.question}
}

export function exerciseFrame(lab:Lab,t:number,portrait:boolean,reduced:boolean,marks:number[],accent:string,name:string){
 const {id,a,b}=lab, {values,question}=solution(lab)
 const W=portrait?720:1280,H=portrait?1210:680
 const shapes:Shape[]=[]
 const step=Math.min(4,marks.filter(m=>m<=t).length-1)
 const phase=(t-marks[step])/(marks[step+1]-marks[step])
 const motion=!reduced&&lab.look?.cinema!==false
 const u=motion?t:0
 const enter=motion?1-(1-Math.min(1,phase*5))**3:1
 const ink='#071827',panel='#102b43',sub='#abc6da',white='#f4faff',gold='#ffbf66',grid='#29475e'
 let dx=0,dy=0
 function box(x:number,y:number,width:number,height:number,fill:string,rx=10){shapes.push({tag:'rect',props:{x:x+dx,y:y+dy,width,height,fill,rx}})}
 function line(x:number,y:number,X:number,Y:number,stroke:string,strokeWidth=3){shapes.push({tag:'line',props:{x1:x+dx,y1:y+dy,x2:X+dx,y2:Y+dy,stroke,strokeWidth,strokeLinecap:'round'}})}
 function dot(x:number,y:number,r:number,fill:string,stroke='none',strokeWidth=2){shapes.push({tag:'circle',props:{cx:x+dx,cy:y+dy,r,fill,stroke,strokeWidth}})}
 function poly(data:number[][],fill:string){shapes.push({tag:'polygon',props:{points:data.map(([x,y])=>(x+dx)+','+(y+dy)).join(' '),fill}})}
 function text(x:number,y:number,content:string,size:number,fill=white,width=600,textAnchor='start',height=Infinity){
   const formula=mathShapes(content,x+dx,y+dy-(height<Infinity?8:0),size,fill,width,textAnchor,height)
   if(formula){shapes.push(...formula);return}
   shapes.push({tag:'text',content,props:{x:x+dx,y:y+dy,fontSize:Math.min(size,width/(Math.max(1,content.length)*.60)),fontFamily:'Segoe UI, Arial, sans-serif',fontWeight:650,textAnchor,fill}})
 }
 const tau=Math.PI*2
 box(0,0,W,H,ink,22)
 box(30,24,7,63,accent,3)
 text(54,42,'EXERCICE RÉSOLU',18,accent)
 text(54,84,lab.look?.heading.trim()||name,38,white,W-260)
 text(W-32,43,lab.look?.brand??'VOLCANO TECH',19,gold,230,'end')
 text(W-32,83,'0'+(step+1)+' sur 05',23,sub,140,'end')
 dx=30;dy=113
 box(0,0,660,458,panel,20)
 for(let x=30;x<650;x+=30)for(let y=24;y<440;y+=30)dot(x,y,1.3,grid)
 if(id===7){
   text(28,46,'CIRCUIT EN COURANT CONTINU',18,sub)
   for(const w of [12,4]){
     const c=w===12?'#214660':accent
     line(130,210,130,106,c,w);line(130,106,526,106,c,w);line(526,106,526,355,c,w);line(526,355,130,355,c,w);line(130,355,130,251,c,w)
   }
   for(let i=0;i<6;i++)dot(146+((i/6+u*3)%1)*358,106,6,white)
   box(72,199,116,14,gold,5);box(96,244,68,12,sub,5)
   text(71,187,'+',30,gold);text(74,280,'−',30,sub);text(201,237,a+' V',32,gold)
   box(495,149,62,160,'#ffbc63',9);box(503,158,46,142,'#ffdd98',6)
   line(513,173,513,285,'#fff0cc',6)
   text(566,240,b+' Ω',24,gold,78)
   line(262,150,379,150,white,4);poly([[379,140],[399,150],[379,160]],white)
   dot(330,243,54,ink,step===4?accent:grid,5)
   text(330,255,step===4?values[4].replace(/^I = /,'').replace(/^I ≈ /,'≈ '):'I ?',32,accent,94,'middle')
   text(330,414,'Sens conventionnel du courant',21,sub,500,'middle')
 }else if(id===9){
   dot(526,86,42,gold)
   poly([[0,216],[143,104],[243,184],[364,69],[545,209],[660,138],[660,295],[0,295]],'#244965')
   poly([[0,250],[128,177],[284,237],[413,163],[660,258],[660,312],[0,312]],'#247273')
   box(0,287,660,66,'#22384b',0)
   for(let i=0;i<11;i++)line(i*60+10,327,i*60+38,327,sub,4)
   const travel=motion?Math.min(1,t/marks[4]):step/4
   const x=92+476*travel
   poly([[x-67,282],[x-63,251],[x-32,244],[x-11,211],[x+30,211],[x+51,246],[x+71,253],[x+73,282]],gold)
   poly([[x-21,243],[x-5,217],[x+25,217],[x+41,243]],ink)
   line(x+8,217,x+8,243,gold,5)
   for(const cx of [x-38,x+43]){dot(cx,282,19,ink);dot(cx,282,11,sub);line(cx,282,cx+10*Math.cos(476*travel/19),282+10*Math.sin(476*travel/19),ink)}
   line(92,383,568,383,grid,6);line(92,383,x,383,accent,6);dot(x,383,8,accent)
   text(92,422,'0',22,sub);text(568,422,step===4?values[4]:'d = ?',25,accent,220,'end')
   text(26,46,'v = '+a+' m/s',25);text(632,46,'t = '+String(Math.round(travel*b*10)/10).replace('.',',')+' s',24,accent,230,'end')
 }else if(id===16){
   const scale=450/(a+b),angle=tau*u*1.5
   function gear(cx:number,n:number,theta:number,c:string){
     const r=n*scale/2,points:number[][]=[]
     for(let i=0;i<n;i++)for(const [offset,radius] of [[-.38,r-scale],[-.13,r+scale],[.13,r+scale],[.38,r-scale]]){
       const phi=theta+tau*(i+offset)/n
       points.push([cx+radius*Math.cos(phi),222+radius*Math.sin(phi)])
     }
     poly(points,c);dot(cx,222,r*.72,panel)
     for(let i=0;i<6;i++){const phi=theta+tau*i/6;line(cx,222,cx+r*.74*Math.cos(phi),222+r*.74*Math.sin(phi),c,r*.14)}
     dot(cx,222,r*.24,c);dot(cx,222,r*.12,ink)
     dot(cx+r*.83*Math.cos(theta),222+r*.83*Math.sin(theta),4,ink)
   }
   gear(105+scale*a/2,a,angle,accent);gear(555-scale*b/2,b,Math.PI+Math.PI/b-angle*a/b,gold)
   text(26,43,'Menante · '+a+' dents',22,accent);text(632,43,'Menée · '+b+' dents',22,gold,290,'end')
   text(330,427,'600 tr/min en entrée   ·   rotation ralentie',21,sub,590,'middle')
 }else if(id===15){
   const width=a*2.25,x=330-width/2,stroke=b*1.85
   const depth=stroke*(1-Math.cos(Math.PI*(motion?Math.min(1,t/marks[4]):step/4)))/2
   box(x-16,89,width+32,328,'#4c6980',5)
   box(x,89,width,328,ink,0)
   box(x,105,width,depth,'#206e7d',0)
   box(317,120+depth,26,290-depth,sub,3)
   box(x+3,105+depth,width-6,66,'#b6d4ea',8)
   for(const off of [12,21,30])line(x+6,105+depth+off,x+width-6,105+depth+off,grid,4)
   dot(330,152+depth,11,ink)
   line(x,75,x+width,75,accent);text(330,55,'D = '+a+' mm',24,accent,260,'middle')
   line(500,105,500,105+stroke,gold)
   for(const y of [105,105+stroke])line(490,y,510,y,gold)
   text(514,112+stroke/2,'C = '+b+' mm',23,gold,135)
   text(26,114,'PMH',20,sub);text(26,114+stroke,'PMB',20,sub)
   text(25,392,'Volume balayé',20,accent,160)
 }else{
   box(137,74,386,306,'#597589',22);box(206,135,248,183,panel,10)
   for(let j=0;j<2;j++){
     const turns=5+Math.round((j?b:a)/20),x=j?438:120
     for(let i=0;i<turns;i++)line(x,141+i*161/turns,x+103,149+i*161/turns,j?gold:accent,8)
     text(j?625:35,45,(j?'N₂ = ':'N₁ = ')+(j?b:a),25,j?gold:accent,220,j?'end':'start')
   }
   for(let i=0;i<11;i++){
     const x=179+((i/11+.08*Math.sin(u*tau*3)+1)%1)*300
     dot(x,104,5,white);dot(658-x,350,5,white)
   }
   text(330,222,'Flux alternatif',22,white,230,'middle')
   text(330,253,'Schéma de principe',17,sub,230,'middle')
   text(35,427,'U₁ = 24 V',25,accent);text(625,427,step===4?values[4]:'U₂ = ?',25,gold,250,'end')
 }
 dx=portrait?30:716;dy=portrait?595:113
 const width=portrait?660:534
 for(let i=0;i<5;i++){
   const y=i*94,active=step===i,visible=i<=step,c=i===4?gold:accent
   box(0,y,width,83,active?'#19435a':visible?panel:'#0d2337',13)
   if(active){
     box(0,y+10,6,63,c,3)
     box(74,y+74,width-94,3,grid,1)
     box(74,y+74,(width-94)*(motion?Math.min(1,Math.max(0,phase)):1),3,c,1)
   }
   dot(38,y+42,19,active?c:grid)
   text(38,y+49,String(i+1),20,active?ink:sub,35,'middle')
   text(74,y+28,stages[i].toUpperCase(),16,visible?c:sub)
   const tall=hasMath(markMath(values[i])),at=tall?186:74 // Une fraction occupe la hauteur : elle se place à droite de l’intitulé.
   if(visible)text(at+(active?12*(1-enter):0),y+(tall?59:64),values[i],active?32:28,active?white:'#cfe2f2',width-28-at,'start',tall?64:48)
   else line(76,y+55,166,y+55,grid,4)
 }
 dx=0;dy=0
 const instructions:Record<number,string[]>={
  7:['Repérez la tension U et la résistance R.','Cherchez le courant I, en ampères.','Isolez I dans la relation U = R × I.','Divisez la tension par la résistance.'],
  9:['Relevez la vitesse et la durée du trajet.','Cherchez la distance parcourue.','À vitesse constante, la distance est proportionnelle au temps.','Multipliez les mètres par seconde par les secondes.'],
  15:['Repérez le diamètre D et la course C.','Cherchez le volume balayé par un piston.','Multipliez la surface du piston par la course.','Convertissez les mm³ en cm³ en divisant par 1 000.'],
  16:['Comparez les nombres de dents des deux roues.','Cherchez la vitesse de la roue menée.','La vitesse varie en raison inverse du nombre de dents.','Multipliez la vitesse d’entrée par le rapport Z₁ / Z₂.'],
  18:['Identifiez le primaire et le secondaire.','Cherchez la tension de sortie U₂.','Pour un transformateur idéal, U₂ / U₁ = N₂ / N₁.','Multipliez la tension d’entrée par le rapport N₂ / N₁.']
 }
 const footer=step===4?(lab.look?.question.trim()||question):instructions[id][step]
 text(W/2,H-57,footer,25,step===4?gold:sub,W-80,'middle',46)
 box(30,H-28,W-60,6,grid,3);box(30,H-28,(W-60)*t,6,accent,3)
 for(const mark of marks.slice(1,-1))dot(30+(W-60)*mark,H-25,6,t>=mark?accent:sub,ink)
 return {W,H,shapes}
}
