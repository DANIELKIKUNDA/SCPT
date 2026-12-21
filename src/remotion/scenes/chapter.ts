export const chapterPrefix='SCPT-CHAPTER/1 '
export const roles=['Ouverture','Observation','Explication','Question','Synthèse'] as const
export type Chapter={role:typeof roles[number];brand:string;body:string}
export function readChapter(value?:string|null):Chapter|null{
 if(!value?.startsWith(chapterPrefix)||value.length>2200)return null
 try{
   const {role,brand,body}=JSON.parse(value.slice(chapterPrefix.length))
   if(!roles.includes(role)||typeof brand!=='string'||brand.length>22||typeof body!=='string'||body.length>260)return null
   return {role,brand,body}
 }catch{return null}
}

export function linesOf(value:string,max:number){
 const lines:string[]=[]
 let line=''
 for(const word of value.trim().split(/\s+/u)){
   if(line&&line.length+1+word.length>max){lines.push(line);line=''}
   for(const ch of word.length>max?Array.from(word):[]){
     if(line.length>=max){lines.push(line);line=''}
     line+=ch
   }
   if(word.length<=max)line+=(line?' ':'')+word
 }
 if(line)lines.push(line)
 return lines
}
