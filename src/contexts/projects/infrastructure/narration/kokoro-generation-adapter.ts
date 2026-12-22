import {productionLane,economy} from '../rendering/eco'
import { isKokoroVoice, personalVoice } from '../../../../shared/narration-voices'
import { createHash } from 'node:crypto'
import { createReadStream, existsSync } from 'node:fs'
import { mkdir, rename, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { execa } from 'execa'
import { parseFile } from 'music-metadata'
import { ulid } from 'ulid'
import PQueue from 'p-queue'
import type { GenerateVoiceInput, GeneratedVoiceFile, GenerationVoixPort } from '../../application/ports/generation-voix.port'

const queue = economy().compact?productionLane:new PQueue({ concurrency: 1 })
export class KokoroGenerationAdapter implements GenerationVoixPort {
  constructor(private readonly projectDir: string, private readonly resourceDir: string, private readonly personalPath?: string) {}
  async generate(input: GenerateVoiceInput): Promise<GeneratedVoiceFile> {
    if (!input.texte.trim()) throw new Error('EMPTY_TEXT')
    const worker = join(this.resourceDir, 'worker.cjs')
    if (!isKokoroVoice(input.voixId) || !existsSync(worker) || !existsSync(join(this.resourceDir,'runtime','sherpa-onnx.node'))) throw new Error('KOKORO_NOT_FOUND')
    if (input.voixId === personalVoice && !(this.personalPath && existsSync(this.personalPath))) throw new Error('VOICE_NOT_RECORDED')
    if (input.voixId.includes('-pocket-') && !existsSync(join(this.resourceDir,'pocket','lm_main.int8.onnx'))) throw new Error('KOKORO_NOT_FOUND')
    const result = await queue.add(async () => {
      if (input.signal?.aborted) throw new Error('NARRATION_CANCELLED')
      const temporaryDir = join(this.projectDir, 'audio', 'temp')
      const finalDir = join(this.projectDir, 'audio', 'narration')
      await Promise.all([mkdir(temporaryDir,{recursive:true}),mkdir(finalDir,{recursive:true})])
      const name = `kokoro-${ulid()}.wav`
      const output = join(temporaryDir,name)
      try {
        const generated = await execa(process.execPath,[worker], {
          env:{ ELECTRON_RUN_AS_NODE:'1', SCPT_ECO_8GB:economy().compact?'1':'0' }, shell:false, cwd:this.resourceDir,
          input:JSON.stringify({voiceId:input.voixId,text:input.texte,output,scenes:input.scenes,...(input.voixId===personalVoice?{reference:this.personalPath}:{})}), cancelSignal:input.signal, timeout: Math.min(4*3600_000,30*60_000+input.texte.length*150), // Un chapitre entier peut demander plus d’une heure sur un poste lent. Le cache permet de reprendre.
          windowsHide:true, stdout:'pipe', stderr:'ignore'
        })
        const metadata=await parseFile(output)
        const duration=metadata.format.duration
        if (!duration || !Number.isFinite(duration) || duration<=0) throw new Error('PIPER_INVALID_WAV')
        const hash=createHash('sha256')
        for await(const chunk of createReadStream(output))hash.update(chunk)
        const checksum=hash.digest('hex')
        const sceneTimings = input.scenes ? JSON.parse(generated.stdout) as Array<{sceneId:string; dureeMs:number}> : undefined
        if (sceneTimings && (sceneTimings.length !== input.scenes!.length || sceneTimings.some((entry,i) => entry.sceneId !== input.scenes![i]?.id || !Number.isInteger(entry.dureeMs) || entry.dureeMs < 100 || entry.dureeMs > 300000))) throw new Error('Invalid scene timing')
        await rename(output,join(finalDir,name))
        return {cheminRelatif:`audio/narration/${name}`,dureeMs:Math.round(duration*1000),checksum,sceneTimings}
      } catch(error) {
        if(input.signal?.aborted) throw new Error('NARRATION_CANCELLED')
        if((error as {timedOut?:boolean}).timedOut) throw new Error('PIPER_TIMEOUT')
        throw new Error('KOKORO_GENERATION_ERROR')
      } finally { await rm(output,{force:true}) }
    })
    if(!result) throw new Error('KOKORO_GENERATION_ERROR')
    return result
  }
}
