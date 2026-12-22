import {economy} from './eco'
import {createHash} from 'node:crypto'
import {createReadStream} from 'node:fs'
import {readFile,statfs} from 'node:fs/promises'
import {freemem,totalmem,tmpdir} from 'node:os'
import {setTimeout as sleep} from 'node:timers/promises'
import {buildTimeline} from '../../../../remotion/utils/timeline'
import type {RenderEngineRequest} from '../../application/ports/moteur-rendu.port'

const MiB=1024*1024
export async function digestImage(path:string){
 const hash=createHash('sha256')
 for await(const chunk of createReadStream(path))hash.update(chunk)
 return hash.digest('hex')
}

// Only the current interval needs pixels. Never include a local path in browser props.
export async function propsForRange(request:RenderEngineRequest,range:[number,number]|undefined,fps:number,signal:AbortSignal){
 const {images,inputProps}=request
 if(!images?.size)return inputProps
 const {scenes}=buildTimeline(inputProps.scenes,fps)
 const urls=new Map<string,string>()
 const output=[]
 for(const {scene,from,durationInFrames} of scenes){
  signal.throwIfAborted()
  const media=scene.media
  const source=media?images.get(media.id):undefined
  if(!source||!media||(range&&(from>range[1]||from+durationInFrames<=range[0]))){
   output.push(scene)
   continue
  }
  let previewUrl=urls.get(media.id)
  if(!previewUrl){
   const bytes=await readFile(source.path,{signal})
   if(createHash('sha256').update(bytes).digest('hex')!==source.digest)throw Error('RENDER_IMAGE_CHANGED')
   previewUrl='data:'+media.mimeType+';base64,'+bytes.toString('base64')
   urls.set(media.id,previewUrl)
  }
  output.push({...scene,media:{...media,previewUrl}})
 }
 return {...inputProps,scenes:output}
}

export function checkBudget(freeMiB:number,diskMiB:number,requiredMiB:number,reserveMiB=640){
 if(diskMiB<requiredMiB)return 'disk'
 if(freeMiB<reserveMiB)return 'memory'
 return 'ok'
}
export function cacheBudget(bytes=totalmem()){
 return economy(bytes).cacheMiB*MiB
}
async function space(path:string){
 const info=await statfs(path).catch(()=>null)
 return info?Math.floor(info.bavail*info.bsize/MiB):Infinity
}
export async function waitForBudget(folder:string,signal:AbortSignal,report:RenderEngineRequest['report'],mergeBytes=0){
 const required=384+Math.ceil(mergeBytes/MiB)
 for(let i=0;i<=6;i++){
  signal.throwIfAborted()
  const disk=await space(folder)
  const temporary=await space(tmpdir())
  const free=Math.floor(freemem()/MiB)
  const status=checkBudget(free,disk,required,economy().reserveMiB)
  if(status==='disk'||temporary<384){
   await report?.({event:'disk-low',disk,temporary,required})
   throw Error(temporary<384?'RENDER_TEMP_SPACE_LOW':'RENDER_SPACE_LOW')
  }
  if(status==='ok')return
  await report?.({event:'memory-wait',freeMiB:free,seconds:i*5})
  if(i===6)throw Error('RENDER_MEMORY_PRESSURE')
  await sleep(5000,undefined,{signal})
 }
}
export function transient(message:string){
 return /browser (?:has )?(?:disconnected|closed)|target closed|page crashed|renderer process crashed|browser process exited|protocol error.*closed/i.test(message)
}
