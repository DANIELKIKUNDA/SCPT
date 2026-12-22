import {useRef,useState} from 'react'
import {ArrowRight,Check,Compass,RefreshCw,X} from 'lucide-react'
import type {ProjectDto} from '../../../../shared/types/electron-api'
import {unwrapIpc} from '../../lib/ipc'
import {useEditorStore} from '../../stores/editor-store'
import {AutoProduce} from './AutoProduce'
import {review,type Destination,type Snapshot} from './production'

export function ProductionGuide({project,go,refreshed}:{refreshed:()=>void;project:ProjectDto;go:(tab:Destination)=>void}){
  const dialog=useRef<HTMLDialogElement>(null)
  const seq=useRef(0)
  const scenes=useEditorStore(s=>s.scenes)
  const dirty=useEditorStore(s=>s.isDirty)
  const [snapshot,setSnapshot]=useState<Omit<Snapshot,'scenes'>>()
  const [error,report]=useState('')
  const [working,setWorking]=useState(false)
  async function refresh(){
    const token=++seq.current
    setSnapshot(undefined)
    report('')
    try{
      const api=window.electronAPI
      if(!api)throw Error('Studio indisponible')
      const id=project.id
      const [media,voice,formats,renders,exports]=await Promise.all([api.mediaList(id),
        api.narrationGet({projectId:id,langue:project.langueSource}),api.declinaisonsList(id),api.renderList(id),api.finalExportList(id)])
      if(seq.current===token)setSnapshot({media:unwrapIpc(media),voice:unwrapIpc(voice),formats:unwrapIpc(formats),renders:unwrapIpc(renders),exports:unwrapIpc(exports)})
    }catch(e){if(seq.current===token)report(e instanceof Error?e.message:'Vérification indisponible')}
  }
  const plan=snapshot?review({...snapshot,scenes},dirty):null
  function jump(target:Destination){
    dialog.current?.close()
    if(target==='scenes'&&plan?.sceneId)useEditorStore.getState().selectScene(plan.sceneId)
    go(target)
  }
  const seconds=Math.round(scenes.reduce((n,x)=>n+x.dureeMs,0)/1000)
  return <>
    <button className="route-open" aria-label={working?'Mon parcours, vidéo en préparation':undefined} onClick={()=>{dialog.current?.showModal();void refresh()}}><Compass size={16}/> {working?'Vidéo en préparation…':'Mon parcours'}</button>
    <dialog className="route" ref={dialog} aria-label="Parcours de production">
      <header><div><small>VOLCANO TECH &nbsp; / &nbsp; PRODUCTION</small><h2>{project.titre}</h2>
      <span>{scenes.length} scène{scenes.length===1?'':'s'} · {Math.floor(seconds/60)} min {seconds%60} s</span></div>
      <button aria-label="Fermer le parcours" onClick={()=>dialog.current?.close()}><X size={18}/></button></header>
      <AutoProduce project={project} busy={setWorking} refreshed={()=>{refreshed();void refresh()}}/>
      {error?<p role="alert">{error}</p>:plan?<div className="route-grid">{plan.steps.map((item,i)=>
        <button key={item.target} className={item===plan.next?'suggested':''} onClick={()=>jump(item.target)}>
          <span className={item.ok?'checked':''}>{item.ok?<Check aria-label="Vérifié" size={15}/>:i+1}</span>
          <div><strong>{item.title}</strong><small>{item.detail}</small></div><ArrowRight size={15}/>
        </button>)}</div>:<p role="status">Vérification du projet…</p>}
      <footer><button onClick={()=>void refresh()}><RefreshCw size={14}/> Actualiser</button>
      {plan&&<button onClick={()=>jump(plan.next.target)}>Ouvrir · {plan.next.title} <ArrowRight size={15}/></button>}</footer>
    </dialog>
  </>
}
