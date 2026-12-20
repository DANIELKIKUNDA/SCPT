import { describe, expect, it } from 'vitest'
import { review } from './review'
import { propose, selectVisual } from './storyboard'

const sample=propose([{origin:'Bloc Word 1',text:'Un court exemple.'}],130)[0]
describe('Relecture du scénario',()=>{
  it('calcule un objectif facultatif sans raccourcir les scènes',()=>{
    const rows=[{...sample,seconds:22},{...sample,seconds:18}]
    expect(review(rows,130,30).over).toBe(10)
    expect(review(rows,130,0).over).toBe(0)
    expect(rows[0].seconds).toBe(22)
  })
  it('localise la narration trop longue et le texte dense',()=>{
    const rows=[sample,{...sample,voice:'mot '.repeat(30),screen:'a'.repeat(166)}]
    expect(review(rows,100,0).notes.map(n=>n.scene)).toEqual([2,2])
  })
  it('signale une réponse précoce et respecte le texte corrigé',()=>{
    const question=selectVisual(propose([{origin:'Page 1',text:'Quel résultat ?\nRéponse : quatre\nExplication : deux plus deux.'}],130)[0],true)
    expect(review([question],130,0).notes.some(n=>n.message.includes('Réponse'))).toBe(true)
    expect(review([{...question,voice:'Quel résultat ?'}],130,0).notes.length).toBe(0)
  })
})
