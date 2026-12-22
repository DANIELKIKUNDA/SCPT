import type { DeclinaisonDto, RenderJobDto, FinalExportDto, MediaDto, NarrationTrackDto, SceneDto } from '../../../../shared/types/electron-api'

export type Destination = 'scenes'|'narration'|'subtitles'|'media'|'declinaisons'|'rendering'|'final-export'
export interface Snapshot {
  scenes: Pick<SceneDto,'id'|'texteAffiche'|'mediaId'>[]
  media: Pick<MediaDto,'droits'|'nomOriginal'>[]
  voice: Pick<NarrationTrackDto,'priseFinaleId'|'statut'>
  formats: Pick<DeclinaisonDto,'id'|'version'|'obsolete'|'pretPourRendu'|'versionProjetSource'>[]
  renders: Pick<RenderJobDto,'id'|'statut'|'cheminFichier'|'actif'|'declinaisonId'|'versionDeclinaisonSource'|'versionProjetSource'|'checksum'>[]
  exports: Pick<FinalExportDto,'statut'|'renderJobId'|'actif'|'narrationTakeId'|'sourceRenderChecksum'>[]
}
export function currentRender(job:Snapshot['renders'][number],formats:Snapshot['formats']){
  return job.statut==='termine' && !!job.cheminFichier && formats.some(f=>!f.obsolete &&
    f.id===job.declinaisonId && f.version===job.versionDeclinaisonSource && f.versionProjetSource===job.versionProjetSource)
}
export function review(s:Snapshot,dirty:boolean){
  const blank=s.scenes.findIndex(x=>!x.texteAffiche?.trim()&&!x.mediaId)
  const missing=s.media.filter(x=>!['autorisee','libre','originale'].includes(x.droits))
  const voiced=!!s.voice.priseFinaleId && s.voice.statut!=='obsolete'
  const ready=s.formats.filter(x=>!x.obsolete&&x.pretPourRendu)
  const rendered=s.renders.filter(job=>currentRender(job,s.formats))
  const done=s.exports.some(x=>x.statut==='termine' && x.narrationTakeId===s.voice.priseFinaleId &&
    rendered.some(r=>r.id===x.renderJobId&&r.checksum===x.sourceRenderChecksum))
  const steps:{target:Destination;title:string;detail:string;ok:boolean}[]=[]
  function add(target:Destination,title:string,ok:boolean,detail:string){steps.push({target,title,ok,detail})}
  add('scenes','Montage',!!s.scenes.length&&blank<0&&!dirty,
    !s.scenes.length?'Créez la première scène.':blank>=0?'Scène '+(blank+1)+' sans texte ni média. Vérifiez son contenu.':dirty?'Enregistrez les modifications.':'Contenu présent dans chaque scène.')
  add('media','Droits des médias',!missing.length,missing.length?
    (missing[0].droits==='interdite'?'Remplacez ce média interdit. ':'Précisez les droits de ')+missing[0].nomOriginal+(missing.length>1?' (+'+(missing.length-1)+')':''):
    s.media.length?'Droits renseignés.':'Aucun média importé.')
  add('narration','Voix',voiced,voiced?'Prise finale sélectionnée.':s.voice.statut==='obsolete'?'Le texte a changé. Vérifiez la voix.':'Générez ou importez une voix, puis choisissez la prise finale.')
  add('declinaisons','Format',ready.length>0&&!dirty,dirty?'À vérifier après sauvegarde.':ready.length?'Au moins un format prêt.':'Validez un format et marquez-le prêt pour le rendu.')
  add('rendering','Rendu',!!rendered.length&&!dirty,dirty?'À vérifier après sauvegarde.':rendered.length?'Rendu de la version actuelle disponible.':s.renders.some(x=>x.actif)?'Calcul en cours. Suivez sa progression.':s.renders.some(x=>x.statut==='termine')?'Ancienne version. Relancez le rendu.':'Calculez la vidéo au format choisi.')
  add('final-export','Fichier MP4',done&&voiced&&!dirty,dirty?'À vérifier après sauvegarde.':done&&voiced?'Export enregistré. Ouvrez le dossier pour le retrouver.':s.exports.some(x=>x.actif)?'Création du MP4 en cours.':'Créez le fichier final à partir du rendu.')
  return {steps,next:steps.find(x=>!x.ok)??steps[steps.length-1],sceneId:s.scenes[blank]?.id}
}
