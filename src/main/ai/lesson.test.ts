// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { lessonPrompt, lessonRequest, validateAdvice } from './lesson'
import { HttpAiAdapter } from './http-adapter'
import { AiRouter } from '../../contexts/ai/application/ai-router'

const passage={level:'secondaire' as const,excerpt:'La voiture parcourt un trajet de 300 m en 15 s.'}
const answer={titre:'Le trajet',notion:'Distance',objectif:'Distinguer une distance et une durée.',
  preuve:'300 m en 15 s',amorce:'observer',question:'Quelle est la durée du trajet ?'}
const expected={titre:answer.titre,notion:answer.notion,objectif:answer.objectif,preuve:answer.preuve,question:answer.question}
describe('Lecture pédagogique',()=>{
  it('rejette une question vide ou une explication inventée',()=>{
    for (const patch of [{question:'?'},{question:'Pourquoi ?'},{amorce:'Un ballon roule sur une roue.'},{oral:'Donnée inventée'}]){
      expect(()=>validateAdvice({...answer,...patch},passage.excerpt)).toThrow()
    }
  })
  it('rejette une question ou un titre hors sujet malgré une citation exacte',()=>{
    for(const patch of [{question:'Quel est le nom du satellite ?'},{titre:'Les planètes'}]){
      expect(()=>validateAdvice({...answer,...patch},passage.excerpt)).toThrow()
    }
  })
  it('limite la sélection du moteur aux termes du cours',()=>{
    const choice={mot:'voiture',action:'identifier',amorce:'observer'}
    const result=validateAdvice(choice,passage.excerpt)
    expect(result.question).toContain('La ____ parcourt')
    expect(()=>validateAdvice({...choice,mot:'camion'},passage.excerpt)).toThrow()
  })
  it('transmet uniquement le passage et le niveau',()=>{
    expect(JSON.parse(lessonPrompt(passage))).toEqual({niveau:'secondaire',passage:passage.excerpt})
    expect(lessonRequest.safeParse({...passage,file:'secret.docx'}).success).toBe(false)
    expect(lessonRequest.safeParse({...passage,excerpt:'a'.repeat(1801)}).success).toBe(false)
  })
  it('exige une citation présente dans le passage',()=>{
    expect(validateAdvice(answer,passage.excerpt)).toEqual({...expected,oral:'Observons ensemble. '+passage.excerpt})
    expect(()=>validateAdvice({...answer,preuve:'vitesse constante'},passage.excerpt)).toThrow()
  })
  it('refuse les valeurs numériques ajoutées, y compris les signes',()=>{
    for (const oral of ['Elle parcourt 350 m.','La vitesse est de 20 m/s.','Le temps est de −15 s.']) {
      expect(()=>validateAdvice({...answer,objectif:oral},passage.excerpt)).toThrow()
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
    expect(validateAdvice(JSON.parse(result.answer),passage.excerpt)).toEqual({...expected,oral:'Observons ensemble. '+passage.excerpt})
    expect(router.remoteAttempts).toBe(0)
  })
})

if(process.env.SCPT_MODEL_SMOKE==='1'){
  const samples=[
    {level:'secondaire',excerpt:'La Terre tourne autour du Soleil.'},
    {level:'secondaire',excerpt:'En mouvement rectiligne uniforme, la vitesse reste constante.'},
    {level:'primaire',excerpt:'Un triangle possède trois côtés.'},
    {level:'supérieur',excerpt:'Une clé primaire identifie chaque ligne de manière unique dans une table.'},
    {level:'secondaire',excerpt:'La voiture parcourt 300 m en 15 s.'}
  ] as const
  it.each(samples)('analyse réelle avec Ollama, $excerpt',async(source)=>{
    const router=new AiRouter({ollama:new HttpAiAdapter('ollama',()=>undefined,fetch)})
    const result=await router.generate({provider:'ollama',model:'qwen2.5:3b',profile:'standard',
      task:'lesson',prompt:lessonPrompt(source)},true)
    console.log('SCPT SYNTHETIC RESULT',result.answer)
    const validated=validateAdvice(JSON.parse(result.answer),source.excerpt)
    console.log('SCPT SYNTHETIC RESULT EXPANDED',JSON.stringify(validated))
    expect(validated.oral.endsWith(source.excerpt)).toBe(true)
    if(source.excerpt.includes('Terre')) expect(validated.question).toMatch(/Terre|Soleil/iu)
    expect(validated.preuve).toBe(source.excerpt)
    expect(validated.question.replace('____',validated.notion)).toContain(source.excerpt)
    expect(validated.question).toContain('____')
    expect(router.remoteAttempts).toBe(0)
    console.log('PASS OLLAMA REAL',result.model)
  },105000)
}
