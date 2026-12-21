import {controls,preset,standardLook,topics,type Lab} from '../../../../remotion/scenes/atelier'

// Match whole statements. No numbers from the sample presets enter a calculation.
const pairs:[number,RegExp,string][]=[
 [21,/^distribution\s*:\s*régime\s*=\s*(\d+)\s*tr\/min\s*[,;]\s*levée\s*=\s*(\d+)\s*mm$/u,'Cycle idéal à quatre temps'],
 [22,/^moteur asynchrone\s*:\s*f\s*=\s*(\d+)\s*hz\s*[,;]\s*glissement\s*=\s*(\d+)\s*%$/u,'Deux paires de pôles'],
 [23,/^poutre encastrée\s*:\s*force\s*=\s*(\d+)\s*kn\s*[,;]\s*longueur\s*=\s*(\d+)\s*m$/u,'Charge ponctuelle en bout, acier, inertie de 800 cm⁴'],
 [7,/^(?:loi d'ohm\s*[:–-]\s*)?(?:u|tension)\s*[=:]\s*(\d+)\s*(?:v|volts?)\s*[,;]\s*(?:r|résistance)\s*[=:]\s*(\d+)\s*(?:ω|ohms?)$/u,'Circuit résistif en courant continu'],
 [9,/^(?:mru|mouvement uniforme|mouvement rectiligne uniforme)\s*[:–-]\s*(?:v|vitesse)\s*[=:]\s*(\d+)\s*m\/s\s*[,;]\s*(?:t|durée)\s*[=:]\s*(\d+)\s*s$/u,'Trajet rectiligne depuis zéro'],
 [15,/^(?:cylindrée(?: unitaire)?\s*[:–-]\s*)?alésage\s*[=:]\s*(\d+)\s*mm\s*[,;]\s*course\s*[=:]\s*(\d+)\s*mm$/u,'Volume balayé par un piston'],
 [16,/^engrenages?\s*:\s*(?:roue )?menante\s*[=:]\s*(\d+)\s*dents\s*[,;]\s*(?:roue )?menée\s*[=:]\s*(\d+)\s*dents\s*[,;]\s*(?:n1\s*=\s*)?600\s*tr\/min$/u,'Deux roues extérieures, entrée à 600 tr/min'],
 [18,/^transformateur\s*:\s*primaire\s*[=:]\s*(\d+)\s*spires\s*[,;]\s*secondaire\s*[=:]\s*(\d+)\s*spires\s*[,;]\s*(?:u1\s*=\s*)?24\s*v$/u,'Transformateur idéal, primaire sous 24 V alternatifs'],
 [8,/^poutre sur deux appuis\s*:\s*charge centrale\s*[=:]\s*(\d+)\s*kn\s*[,;]\s*portée\s*[=:]\s*(\d+)\s*m$/u,'Poutre simplement appuyée, charge au centre'],
 [5,/^moteur synchrone\s*:\s*(?:f|fréquence)\s*[=:]\s*(\d+)\s*hz\s*[,;]\s*(\d+)\s*paires? de pôles$/u,'Champ tournant triphasé'],
 [13,/^latitude\s*[=:]\s*([+-]?\d+)\s*°\s*[,;]\s*longitude\s*[=:]\s*([+-]?\d+)\s*°$/u,'Coordonnées en degrés signés'],
 [10,/^(?:fonction affine\s*:\s*)?(?:y|f\(x\))\s*=\s*([+-]?\d+)\s*x\s*([+-]\s*\d+)$/u,'Droite dans un repère cartésien'],
 [19,/^addition binaire\s*:\s*([01]{1,4})\s*\+\s*([01]{1,4})$/u,'Addition sur quatre bits et retenue']
]

export function direct(source:string):{lab?:Lab;reason:string}|undefined{
 if(source.length>500)return
 const line=source.toLowerCase().trim().replace(/[’]/gu,"'").replace(/−/gu,'-').replace(/\s+/gu,' ').replace(/\.$/u,'')
 for(const [id,pattern,context] of pairs){
   const m=pattern.exec(line)
   if(!m)continue
   const [a,b]=m.slice(1).map(v=>Number.parseInt(v.replaceAll(' ',''),id===19?2:10))
   const range=controls[id]
   const invalid=range.find(([,min,max],i)=>[a,b][i]<min||[a,b][i]>max)
   if(invalid)return {reason:invalid[0]+' hors plage ('+invalid[1]+' à '+invalid[2]+'). Texte conservé.'}
   return {lab:{...preset(id),a,b,directed:true,look:{...standardLook}},reason:context+' · '+range.map(([name],i)=>name+' = '+[a,b][i]).join(' · ')}
 }
 if(/^(?:distribution|moteur asynchrone|poutre encastrée|mru|loi d'ohm|cylindrée|addition binaire|engrenages?|transformateur|moteur synchrone|fonction affine)\s*:/u.test(line))
   return {reason:'Données incomplètes ou notation non reconnue. Texte conservé.'}
 if(line==='cycle à quatre temps'||line==='moteur à essence à quatre temps')
   return {lab:{...preset(3),directed:true,look:{...standardLook}},reason:topics[3][0]+' · cycle à essence idéal'}
}

