// @vitest-environment node
import { createRequire } from 'node:module'
import { describe, expect, it } from 'vitest'
import { isKokoroVoice, kokoroIds, voiceIds } from './narration-voices'

const { profile, pauseSeconds, spellLetters, cleanForPocket } = createRequire(import.meta.url)('../../resources/kokoro/worker.cjs')
describe('Voix locales', () => {
  it('conserve la prise classique et son débit', () => {
    expect(profile()).toEqual({ sid: 30, speed: 0.94, classic: true })
    expect(pauseSeconds(true, 'Pourquoi ?', true)).toBe(0.18)
  })
  it('réserve trois couples Kokoro de voix et de débit distincts au moteur', () => {
    expect(voiceIds.filter(isKokoroVoice)).toEqual([...kokoroIds])
    expect(kokoroIds.slice(0, 3).map(id => [profile(id).sid, profile(id).speed])).toEqual([[30, 0.94], [30, 0.99], [16, 0.99]])
    expect(() => profile('unknown')).toThrow()
  })
  it('réserve trois voix Pocket et lit les lettres isolées', () => {
    expect(kokoroIds.slice(3).map(id => profile(id).pocket)).toEqual(['estelle.wav', 'fabien.wav', 'personal'])
    expect(spellLetters('deux x plusse cinq, f de x, l’eau, n’est, c’est, a-t-il')).toBe('deux ixe plusse cinq, effe de ixe, l’eau, n’est, c’est, a-t-il')
  })
  it('retire les signes que la voix naturelle ne sait pas lire', () => {
    expect(cleanForPocket('L’élève : « Aujourd’hui ; c’est l’heure ! » (suite)…')).toBe("L'élève, Aujourd'hui, c'est l'heure! suite.")
  })
  it('laisse davantage de temps après une question ou une scène', () => {
    expect(pauseSeconds(false, 'Observons.', false)).toBe(0.25)
    expect(pauseSeconds(false, 'Observons.', true)).toBe(0.45)
    expect(pauseSeconds(false, 'Combien ? »', false)).toBe(0.65)
  })
})

import {splitForVoice} from './atelier-timing'
const {pauseFor,pronounce,soften}=createRequire(import.meta.url)('../../resources/kokoro/worker.cjs')
describe('Rythme de classe',()=>{
 it('distingue les consignes, les étapes et les changements de scène',()=>{
   const plan=splitForVoice([{id:'s',text:'Observer.\nCalculer.',atelier:true}],'classe')
   expect(pauseFor(plan.items[0],false,'Observer.',true)).toBe(.38)
   expect(pauseFor(plan.items[1],false,'Calculer.',true)).toBe(.7)
   expect(pauseFor(plan.items[1],true,'Combien ? »',true)).toBe(2.5)
   expect(pauseFor({rhythm:'revision'},false,'Combien ?',true)).toBe(.85)
   expect(pauseFor({},true,'Combien ?',true)).toBe(.18)
   expect(plan.merge([{sceneId:'s#0',dureeMs:1250},{sceneId:'s#1',dureeMs:2020}])).toEqual([{sceneId:'s',partMs:[1250,2020],dureeMs:3270}])
 })
 it('lit les grandeurs sans confondre les symboles',()=>{
   expect(pronounce('18 V, 6 Ω et 3 A à 50 Hz.')).toBe('18 volts, 6 ohms et 3 ampères à 50 hertz.')
   expect(pronounce('1 m/s, 2 m², 3 mm et 1.5 A')).toBe('1 mètre par seconde, 2 m², 3 millimètres et 1,5 ampère')
 })
 it('adoucit les raccords sans modifier le cache ni le minutage',()=>{
   const b=Buffer.alloc(1200,1)
   const c=soften(b,24000)
   expect(c.length).toBe(b.length)
   expect(c.readInt16LE(0)).toBe(0)
   expect(c.readInt16LE(1198)).toBe(0)
   expect(c.readInt16LE(600)).toBe(257)
   expect(b.readInt16LE(0)).toBe(257)
 })
})
