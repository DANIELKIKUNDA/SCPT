import {describe,it,expect} from 'vitest'
import {readChapter,chapterPrefix,linesOf} from '../../../../remotion/scenes/chapter'
import {compose,courseLimit,output,valid} from './course'
import {completeCourse} from './complete-course'

const info={name:'Électricité',goal:'Calculer le courant.',brand:'École A',summary:'',solve:true}
const plan=(text:string)=>compose([{origin:'Page 1',text}],130,true)
describe('Cours complet',()=>{
 it('assemble six scènes et conserve la synthèse de l’enseignant',()=>{
   const input=plan("Observation : Une lampe brille moins quand on ajoute une résistance en série dans un circuit alimenté à tension constante.\n\nPrincipe : Pour un conducteur ohmique, la tension est égale à la résistance multipliée par l’intensité du courant.\n\nLoi d’Ohm : U = 18 V, R = 6 Ω\n\nSi la résistance double et que la tension reste constante, que devient l’intensité ?\n\nÀ retenir : À tension constante, doubler la résistance divise l’intensité par deux. Dans notre exemple, elle passe de trois à un ampère et demi.")
   const rows=completeCourse(input,info,130)
   expect(rows.map(x=>x.chapter?.role??'Atelier')).toEqual(['Ouverture','Observation','Explication','Atelier','Question','Synthèse'])
   expect(rows.every(valid)).toBe(true)
   expect(rows[3].voice.split('\n')).toHaveLength(5)
   expect(rows[5].screen).toContain('un ampère et demi')
   expect(readChapter(output(rows[0]))?.brand).toBe('École A')
   expect(rows[3].lab?.look?.brand).toBe('École A')
   expect(input[2].lab?.worked).toBeUndefined()
   expect(rows[1].origin).toBe('Page 1')
   expect(rows[0].synthetic).toBe(true)
 })
 it('permet une synthèse libre et laisse le mode démonstration disponible',()=>{
   const rows=completeCourse(plan('U = 18 V, R = 6 Ω'),{...info,solve:false,summary:'Conclusion personnelle'},130)
   expect(rows[1].lab?.worked).toBeFalsy()
   expect(rows[2].voice).toBe('Conclusion personnelle')
 })
 it('reprend une formule de résolution sans inventer de nouvelles valeurs',()=>{
   const rows=completeCourse(plan('MRU : v = 12 m/s, t = 5 s'),info,130)
   expect(rows.at(-1)?.screen).toBe('d = v × t')
 })
 it('refuse les lots trop grands et un titre vide',()=>{
   expect(()=>completeCourse(plan('Sujet\n\n'.repeat(courseLimit+1)),info,130)).toThrow()
   expect(()=>completeCourse(plan('Sujet'),{...info,name:' '},130)).toThrow()
 })
 it('écarte une structure non valide et préserve les mots longs',()=>{
   expect(readChapter(chapterPrefix+'{}')).toBeNull()
   expect(readChapter(chapterPrefix+'{')).toBeNull()
   expect(linesOf('m'.repeat(90),32).join('')).toHaveLength(90)
 })
})
