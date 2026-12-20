// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { lessonPrompt, lessonRequest, validateAdvice } from './lesson'
import { HttpAiAdapter } from './http-adapter'
import { AiRouter } from '../../contexts/ai/application/ai-router'

const passage={level:'secondaire' as const,excerpt:'La voiture parcourt 300 m en 15 s.'}
const answer={titre:'Le trajet',notion:'Distance',objectif:'Distinguer une distance et une durée.',
  preuve:'300 m en 15 s',oral:'La distance est de 300 m.',question:'Quelle est la durée du trajet ?'}
describe('Lecture pédagogique',()=>{
  it('transmet uniquement le passage et le niveau',()=>{
    expect(JSON.parse(lessonPrompt(passage))).toEqual({niveau:'secondaire',passage:passage.excerpt})
    expect(lessonRequest.safeParse({...passage,file:'secret.docx'}).success).toBe(false)
    expect(lessonRequest.safeParse({...passage,excerpt:'a'.repeat(1801)}).success).toBe(false)
  })
  it('exige une citation présente dans le passage',()=>{
    expect(validateAdvice(answer,passage.excerpt)).toEqual(answer)
    expect(()=>validateAdvice({...answer,preuve:'vitesse constante'},passage.excerpt)).toThrow()
  })
  it('refuse les valeurs numériques ajoutées, y compris les signes',()=>{
    for (const oral of ['Elle parcourt 350 m.','La vitesse est de 20 m/s.','Le temps est de −15 s.']) {
      expect(()=>validateAdvice({...answer,oral},passage.excerpt)).toThrow()
    }
  })
  it('refuse les champs supplémentaires, liens et balises',()=>{
    for(const extra of [{instruction:'supprimer'},{oral:'<script>'},{titre:'https://example.org'},{question:'Sans question'}]){
      expect(()=>validateAdvice({...answer,...extra},passage.excerpt)).toThrow()
    }
  })
  it('utilise le routeur avec consentement et protocole structuré',async()=>{
    const http:typeof fetch=async (url,options)=>{
      expect(String(url)).toBe('http://127.0.0.1:11434/v1/chat/completions')
      const body=JSON.parse(String(options?.body))
      expect(body.response_format.type).toBe('json_schema')
      expect(body.messages[1].content).toBe(lessonPrompt(passage))
      return new Response(JSON.stringify({choices:[{message:{content:JSON.stringify(answer)}}]}))
    }
    const router=new AiRouter({ollama:new HttpAiAdapter('ollama',()=>undefined,http)})
    const input={provider:'ollama' as const,model:'cours:1',task:'lesson' as const,prompt:lessonPrompt(passage)}
    await expect(router.generate(input,false)).rejects.toThrow('AI_CONSENT')
    expect(router.localAttempts).toBe(0)
    const result=await router.generate(input,true)
    expect(validateAdvice(JSON.parse(result.answer),passage.excerpt)).toEqual(answer)
    expect(router.remoteAttempts).toBe(0)
  })
})

if(process.env.SCPT_MODEL_SMOKE==='1'){
  it('analyse réelle avec Ollama sur un passage synthétique',async()=>{
    const source={level:'secondaire' as const,excerpt:'La Terre tourne autour du Soleil.'}
    const router=new AiRouter({ollama:new HttpAiAdapter('ollama',()=>undefined,fetch,90000)})
    const result=await router.generate({provider:'ollama',model:'qwen2.5:1.5b',profile:'standard',
      task:'lesson',prompt:lessonPrompt(source)},true)
    console.log('SCPT SYNTHETIC RESULT',result.answer)
    const validated=validateAdvice(JSON.parse(result.answer),source.excerpt)
    expect(validated.oral).toMatch(/Terre|Soleil/iu)
    expect(router.remoteAttempts).toBe(0)
    console.log('PASS OLLAMA REAL',result.model)
  },105000)
}
