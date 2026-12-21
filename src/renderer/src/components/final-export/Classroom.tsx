import {useState} from 'react'
import {unwrapIpc} from '../../lib/ipc'

type Chapter={ms:number;name:string;question:string;answer:string}
export function Classroom({projectId,exportId,title,duration}:{projectId:string;exportId:string;title:string;duration:number}):JSX.Element{
 const [rows,setRows]=useState<Chapter[]>([])
 const [message,setMessage]=useState('')
 const [busy,setBusy]=useState(false)
 async function prepare(){
  if(!window.electronAPI)return
  setBusy(true)
  try{
   const scenes=unwrapIpc(await window.electronAPI.scenesLoadSequence(projectId))
   let time=0
   const result=scenes.map((s,i)=>{
    const row={ms:time,name:s.titre?.trim().slice(0,160)||'Chapitre '+(i+1),question:'',answer:''}
    time+=s.dureeMs
    return row
   })
   if(!result.length||Math.abs(time-duration)>500)throw Error('Le minutage a changé. Créez un nouveau MP4 pour ce cours.')
   setRows(result);setMessage('')
  }catch(e){setMessage(e instanceof Error?e.message:'Lecture des scènes impossible.')}
  finally{setBusy(false)}
 }
 async function save(){
  if(!window.electronAPI)return
  setBusy(true);setMessage('Choisissez le dossier de destination…')
  try{
   const result=unwrapIpc(await window.electronAPI.classroomSave({projectId,exportId,title:title.slice(0,240),chapters:rows.map(r=>r.question.trim()?r:{...r,answer:''})}))
   setMessage(result.folder?'Dossier créé • '+result.folder+' — Ouvrez Classe.html.':'Création annulée.')
  }catch(e){setMessage(e instanceof Error?e.message:'Copie impossible. Vérifiez l’espace disponible.')}
  finally{setBusy(false)}
 }
 function change(i:number,key:keyof Omit<Chapter,'ms'>,value:string){
  setRows(old=>old.map((r,j)=>i===j?{...r,[key]:value}:r))
 }
 return <details style={{padding:'10px 0'}}>
  <summary style={{cursor:'pointer',fontWeight:650}}>Présenter en classe</summary>
  <p>Le lecteur hors ligne et la vidéo seront copiés dans un nouveau dossier. Gardez les deux fichiers ensemble.</p>
  {!rows.length?<button className="btn" disabled={busy} onClick={()=>void prepare()}>Préparer les chapitres</button>:<>
   <p>Une question interrompt la vidéo au début du chapitre. Laissez-la vide pour continuer sans pause. Les modifications concernent uniquement ce dossier.</p>
   {rows.map((r,i)=><fieldset key={i} disabled={busy} style={{display:'grid',gap:6,border:'1px solid #8ba6bc',borderRadius:10,marginBottom:8,minWidth:0}}>
    <legend>Chapitre {i+1} · {Math.floor(r.ms/60000)}:{String(Math.floor(r.ms/1000)%60).padStart(2,'0')}</legend>
    <input aria-label={'Titre '+(i+1)} maxLength={160} value={r.name} onChange={e=>change(i,'name',e.target.value)}/>
    <input aria-label={'Question '+(i+1)} placeholder="Question à poser avant ce chapitre" maxLength={500} value={r.question} onChange={e=>change(i,'question',e.target.value)}/>
    {r.question.trim()&&<textarea aria-label={'Réponse '+(i+1)} placeholder="Réponse à dévoiler en classe (facultative)" maxLength={1500} value={r.answer} onChange={e=>change(i,'answer',e.target.value)}/>}
   </fieldset>)}
   <button className="btn btn-primary" disabled={busy||rows.some(r=>!r.name.trim())} onClick={()=>void save()}>Créer le dossier de classe</button>
  </>}
  {message&&<p role="status" style={{overflowWrap:'anywhere'}}>{message}</p>}
 </details>
}
