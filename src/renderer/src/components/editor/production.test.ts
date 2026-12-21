import {describe,it,expect} from 'vitest'
import {review,currentRender,type Snapshot} from './production'

const ready:Snapshot={
 scenes:[{id:'s',texteAffiche:'Cours',mediaId:null}],media:[],
 voice:{priseFinaleId:'voix',statut:'validee'},
 formats:[{id:'f',version:2,versionProjetSource:5,pretPourRendu:true,obsolete:false}],
 renders:[{id:'r',statut:'termine',actif:false,cheminFichier:'r.mp4',declinaisonId:'f',versionDeclinaisonSource:2,versionProjetSource:5,checksum:'source'}],
 exports:[{statut:'termine',renderJobId:'r',narrationTakeId:'voix',actif:false,sourceRenderChecksum:'source'}]
}
describe('Parcours de production',()=>{
 it('retrouve une vidéo et ignore les options facultatives',()=>{
   expect(review(ready,false).steps.every(x=>x.ok)).toBe(true)
 })
 it('donne priorité aux modifications locales',()=>{
   expect(review(ready,true).next.target).toBe('scenes')
   expect(review({...ready,scenes:[]},false).next.target).toBe('scenes')
 })
 it('repère la première scène vide',()=>{
   expect(review({...ready,scenes:[...ready.scenes,{id:'b',texteAffiche:' ',mediaId:null}]},false).sceneId).toBe('b')
 })
 it('repère les médias interdits et les informations manquantes',()=>{
   for(const droits of ['interdite','inconnue'] as const)expect(review({...ready,media:[{droits,nomOriginal:'photo'}]},false).next.target).toBe('media')
 })
 it('demande une prise à jour',()=>{
   expect(review({...ready,voice:{...ready.voice,statut:'obsolete'}},false).next.target).toBe('narration')
 })
 it('écarte les rendus de versions différentes ou sans fichier',()=>{
   for(const patch of [{versionProjetSource:4},{versionDeclinaisonSource:1},{cheminFichier:null},{declinaisonId:'autre'}]){
     const job={...ready.renders[0]!,...patch}
     expect(currentRender(job,ready.formats)).toBe(false)
     expect(review({...ready,renders:[job]},false).next.target).toBe('rendering')
   }
 })
 it('ne valide pas un ancien export si la voix change',()=>{
   expect(review({...ready,voice:{...ready.voice,priseFinaleId:'bis'}},false).next.ok).toBe(false)
 })
})
