import {classSteps} from './classroom-cues'
import {suggestQuestions,type Proposal} from './classroom-suggestions'
import {useState} from 'react'
import {unwrapIpc} from '../../lib/ipc'

type Chapter={ms:number;steps?:ReturnType<typeof classSteps>;name:string;question:string;answer:string}
export function Classroom({projectId,exportId,title,duration}:{projectId:string;exportId:string;title:string;duration:number}):JSX.Element{
 const [rows,setRows]=useState<Chapter[]>([])
 const [ideas,setIdeas]=useState<Proposal[][]>([])
 const [drafts,setDrafts]=useState<Record<number,Proposal>>({})
 const [message,setMessage]=useState('')
 const [busy,setBusy]=useState(false)
 async function prepare(){
  if(!window.electronAPI)return
  setBusy(true)
  try{
   const scenes=unwrapIpc(await window.electronAPI.scenesLoadSequence(projectId))
   let time=0
   const result=scenes.map((s,i)=>{
    const row={ms:time,steps:classSteps(s.texteAffiche,s.dureeMs),name:s.titre?.trim().slice(0,160)||'Chapitre '+(i+1),question:'',answer:''}
    time+=s.dureeMs
    return row
   })
   if(!result.length||Math.abs(time-duration)>500)throw Error('Le minutage a changé. Créez un nouveau MP4 pour ce cours.')
   setIdeas(scenes.map((s,i)=>suggestQuestions(s,scenes[i-1])))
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
 function dismiss(i:number){
  setDrafts(old=>{const next={...old};delete next[i];return next})
 }
 function approve(i:number){
  const draft=drafts[i]
  if(!draft?.question.trim()||rows[i].question.trim())return
  setRows(old=>old.map((r,j)=>i===j?{...r,question:draft.question.trim(),answer:draft.answer.trim()}:r))
  dismiss(i)
 }
 function change(i:number,key:keyof Omit<Chapter,'ms'|'steps'>,value:string){
  setRows(old=>old.map((r,j)=>i===j?{...r,[key]:value}:r))
 }
 return <details style={{padding:'10px 0'}}>
  <summary style={{cursor:'pointer',fontWeight:650}}>Présenter en classe</summary>
  <p>Le lecteur hors ligne et la vidéo seront copiés dans un nouveau dossier. Gardez les deux fichiers ensemble.</p>
  {!rows.length?<button className="btn" disabled={busy} onClick={()=>void prepare()}>Préparer les chapitres</button>:<>
   <p>Une question interrompt la vidéo au début du chapitre. Laissez-la vide pour continuer sans pause. Les modifications concernent uniquement ce dossier.</p>
   <p>Les propositions sont préparées sur cet ordinateur. Sélectionnez une proposition, vérifiez le corrigé et validez-la. Vous pouvez aussi saisir directement votre question.</p>
   {rows.map((r,i)=><fieldset key={i} disabled={busy} style={{display:'grid',gap:6,border:'1px solid #8ba6bc',borderRadius:10,marginBottom:8,minWidth:0}}>
    <legend>Chapitre {i+1} · {Math.floor(r.ms/60000)}:{String(Math.floor(r.ms/1000)%60).padStart(2,'0')}</legend>
    {r.steps&&<small>{r.steps.length} étapes à réécouter séparément dans le lecteur de classe</small>}
    <input aria-label={'Titre '+(i+1)} maxLength={160} value={r.name} onChange={e=>change(i,'name',e.target.value)}/>
    {!r.question.trim()&&!!ideas[i]?.length&&<div style={{background:'#12857d10',padding:12,borderRadius:10,display:'grid',gap:8,minWidth:0}}>
     <strong>Propositions du cours</strong>
     <div style={{display:'flex',gap:6,flexWrap:'wrap'}}>{ideas[i].map(item=><button key={item.kind} className="btn" aria-label={item.kind+' · chapitre '+(i+1)} disabled={!!drafts[i]} onClick={()=>setDrafts(old=>({...old,[i]:item}))}>{item.kind}</button>)}</div>
     {drafts[i]&&<>
      <small style={{overflowWrap:'anywhere'}}>Repère · {drafts[i].source}</small>
      <label>Énoncé proposé<textarea aria-label={'Énoncé proposé '+(i+1)} style={{width:'100%',display:'block'}} rows={3} maxLength={500} value={drafts[i].question} onChange={e=>{const question=e.target.value;setDrafts(old=>({...old,[i]:{...old[i],question}}))}}/></label>
      <label>Corrigé proposé<textarea aria-label={'Corrigé proposé '+(i+1)} style={{width:'100%',display:'block'}} rows={6} maxLength={1500} value={drafts[i].answer} onChange={e=>{const answer=e.target.value;setDrafts(old=>({...old,[i]:{...old[i],answer}}))}}/></label>
      <div style={{display:'flex',gap:8,flexWrap:'wrap'}}>
       <button className="btn btn-primary" aria-label={'Valider la proposition '+(i+1)} disabled={!drafts[i].question.trim()} onClick={()=>approve(i)}>Valider la proposition</button>
       <button className="btn" aria-label={'Écarter la proposition '+(i+1)} onClick={()=>dismiss(i)}>Écarter</button>
      </div>
     </>}
    </div>}
    <input disabled={!!drafts[i]} aria-label={'Question '+(i+1)} placeholder="Question à poser avant ce chapitre" maxLength={500} value={r.question} onChange={e=>change(i,'question',e.target.value)}/>
    {r.question.trim()&&<textarea aria-label={'Réponse '+(i+1)} placeholder="Réponse à dévoiler en classe (facultative)" maxLength={1500} value={r.answer} onChange={e=>change(i,'answer',e.target.value)}/>}
   </fieldset>)}
   {Object.keys(drafts).length>0&&<p role="status">Validez ou écartez chaque proposition ouverte avant de créer le dossier.</p>}
   <button className="btn btn-primary" disabled={busy||Object.keys(drafts).length>0||rows.some(r=>!r.name.trim())} onClick={()=>void save()}>Créer le dossier de classe</button>
  </>}
  {message&&<p role="status" style={{overflowWrap:'anywhere'}}>{message}</p>}
 </details>
}
