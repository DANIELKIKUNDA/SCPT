export type CueTiming={sceneId:string;dureeMs:number;partMs?:number[]}
type Section={id:string;text:string;atelier?:boolean}
export type Rhythm='original'|'classe'|'revision'
export function splitForVoice(items:Section[],rhythm:Rhythm='original'){
  const groups=items.map(({id,text,atelier})=>{
    const lines=atelier?text.split(/\r?\n/).map(s=>s.trim()).filter(Boolean):[]
    return lines.length>=2&&lines.length<=8?lines.map((line,i)=>({id:id+'#'+i,text:line})):[{id,text}]
  })
  const planned=groups.flatMap(group=>group.map((row,index)=>rhythm==='original'?row:{
    ...row,rhythm,internal:index<group.length-1
  }))
  return {items:planned,merge(measured:CueTiming[]):CueTiming[]{
    let offset=0
    const output=groups.map((group,i)=>{
      const parts=group.map(row=>{
        const next=measured[offset++]
        if(!next||next.sceneId!==row.id||!Number.isInteger(next.dureeMs)||next.dureeMs<100)throw Error('Invalid voice markers')
        return next.dureeMs
      })
      const dureeMs=parts.reduce((sum,n)=>sum+n,0)
      if(dureeMs>300000)throw Error('Scene too long')
      return {sceneId:items[i].id,dureeMs,...(parts.length>1?{partMs:parts}:{})}
    })
    if(offset!==measured.length)throw Error('Unexpected voice marker')
    return output
  }}
}
