import {describe,it,expect} from 'vitest'
import {compose,courseLimit,output,valid} from './course'
import {decode} from '../../../../remotion/scenes/atelier'
import {readLesson} from '../../../../remotion/scenes/lesson'

const plan=(text:string)=>compose([{origin:'Page 2',text}],130,true)
describe('Cours en scènes',()=>{
 it('conserve les étapes et les données du professeur',()=>{
   const labels=['Données','Inconnue','Formule','Résolution','Résultat']
   const rows=plan('Données : 15 m/s\nInconnue : d\nFormule : d = v × t\nRésolution : 15 × 7\nRésultat : 105 m')
   expect(rows.map(x=>x.title)).toEqual(labels)
   expect(rows.every(x=>x.origin==='Page 2'&&valid(x))).toBe(true)
   expect(rows[4].voice).toContain('105 m')
 })
 it('sépare la voix et l’écran sans perdre la deuxième phrase',()=>{
   const [row]=plan('Le piston descend. Le mélange entre.')
   expect(row.screen).toBe('Le piston descend.')
   expect(row.voice).toContain('Le mélange entre.')
 })
 it.each(['int n = 7;\nSystem.out.println(n * 6);','n = 7\nprint(n * 6)','const n = 7;\nconsole.log(n * 6);'])('réutilise les valeurs du code %s',code=>{
   const [row]=plan(code)
   expect(decode(output(row))?.code).toBe(code)
   expect(row.voice).toContain('42')
   expect(output({...row,animate:false})).toBe(code)
 })
 it('conserve le texte des commandes non prises en charge',()=>{
   const [row]=plan('print("Bonjour")')
   expect(row.animate).toBe(false)
   expect(output(row)).toBe('print("Bonjour")')
 })
 it('résout une équation à partir du document',()=>{
   const [row]=plan('5x + 2 = 47')
   expect(readLesson(output(row))?.lines).toEqual(['5','2','47'])
   expect(row.voice).toContain('x = 9')
 })
 it('ne crée aucune correction absente pour une question ouverte',()=>{
   const [row]=plan('Où se trouve la culasse ?')
   expect(row.voice).toBe(row.source)
   expect(row.animate).toBe(false)
 })
 it('signale les limites au lieu de tronquer',()=>{
   expect(()=>plan('  ')).toThrow()
   expect(()=>plan('Cours\n\n'.repeat(courseLimit+1))).toThrow()
   expect(()=>plan('SCPT-LAB/1 {}')).toThrow()
 })
})
