import type { LessonAdvice, LessonRequest } from '../../../../shared/types/ai'
import { review } from './review'
import { analyse } from './insights'
import { LessonSlide } from '../../../../remotion/scenes/LessonSlide'
import { MruBoard } from '../../../../remotion/scenes/MruBoard'
import { useRef, useState } from 'react'
import { unwrapIpc } from '../../lib/ipc'
import { useEditorStore } from '../../stores/editor-store'
import type { DocumentSource } from '../../../../shared/types/document-source'
import { digest } from './digest'
import { displayText, revise, selectVisual, estimate, propose, ready, type PlanItem } from './storyboard'

type Props = {
  pages: {origin:string; text:string}[]
  index: number
  excerpt: string
  file: string
  hash: string
  mode: DocumentSource['mode']
  finish: () => void
}

export function Storyboard({pages,index,excerpt,file,hash,mode,finish}: Props) {
  const dialog=useRef<HTMLDialogElement>(null)
  const lock=useRef(false)
  const [rows,setRows]=useState<PlanItem[]>([])
  const [last,setLast]=useState(index)
  const [targetSeconds,setTargetSeconds]=useState(0)
  const [pace,setPace]=useState(130)
  const [error,setError]=useState('')
  const [busy,setBusy]=useState(false)
  const [done,setDone]=useState(0)
  const [percent,setPercent]=useState(90)
  const [level,setLevel]=useState<LessonRequest['level']>('secondaire')
  const [proposal,setProposal]=useState<{row:PlanItem; advice:LessonAdvice} | null>(null)
  const [pending,setPending]=useState<number|null>(null)
  const [empty,setEmpty]=useState(0)
  function build() {
    try {
      const passages=pages.slice(index,last+1).map((page,i)=>({
        origin:page.origin, text:i===0 ? excerpt : page.text
      }))
      const next=propose(passages,pace)
      setRows(next)
      setEmpty(passages.filter(item=>!item.text.trim()).length)
      setError('')
    } catch (err) {
      setError(err instanceof Error?err.message:'Découpage impossible.')
    }
  }
  function change(i:number,patch:Partial<PlanItem>) {
    setRows(rows.map((row,j)=>i===j?revise(row,patch):row))
  }
  function move(i:number,direction:number) {
    const next=rows.slice()
    const [removed]=next.splice(i,1)
    next.splice(i+direction,0,removed)
    setRows(next)
  }
  async function analyseScene(row:PlanItem,index:number) {
    if(lock.current || !window.electronAPI?.aiLesson) return
    setError('')
    setProposal(null)
    lock.current=true
    setPending(index)
    try {
      const advice=unwrapIpc(await window.electronAPI.aiLesson({level,excerpt:row.screen.trim()}))
      setProposal({row,advice})
    } catch(err) {
      setError(err instanceof Error?err.message:'Analyse indisponible. Vous pouvez continuer sans IA.')
    } finally {
      lock.current=false
      setPending(null)
    }
  }
  async function create() {
    const {projectId}=useEditorStore.getState()
    if (lock.current || !rows.length || !rows.every(ready)) return
    if (!projectId || !window.electronAPI) {
      setError('Ouvrez un projet avant de créer les scènes.')
      return
    }
    lock.current=true
    setProposal(null)
    setBusy(true)
    setError('')
    try {
      for (const row of rows) {
        const sources=await Promise.all((['texteAffiche','narrationTexte'] as const).map(async target=>{
          const value=(target==='texteAffiche'?displayText(row):row.voice).trim()
          return {file:file.replace(/[/\\:\p{Cc}]/gu,'_').slice(-255),sha256:hash,
            location:row.origin,target,mode:row.origin===pages[index].origin?mode:'text' as const,
            start:0,length:value.length,excerptHash:await digest(new TextEncoder().encode(value).buffer)}
        }))
        if (useEditorStore.getState().projectId!==projectId) throw new Error('Projet changé.')
        const scene=unwrapIpc(await window.electronAPI.scenesCreate({
          projetId:projectId,type:'texte',titre:row.title.trim(),texteAffiche:displayText(row),
          narrationTexte:row.voice.trim(),dureeMs:row.seconds*1000,sources
        }))
        useEditorStore.setState(state=>state.projectId!==projectId?state:{
          scenes:[...state.scenes,scene],
          undoStack:state.undoStack.map(snapshot=>[...snapshot,scene])
        })
        setRows(previous=>previous.slice(1))
        setDone(n=>n+1)
      }
    } catch (err) {
      setError(err instanceof Error?err.message:'Création interrompue. Vérifiez les scènes déjà ajoutées.')
    } finally {
      lock.current=false
      setBusy(false)
    }
  }
  function close() {
    if (lock.current) return
    dialog.current?.close()
    if (done) finish()
  }
  const disabled=busy||pending!==null
  const check=review(rows,pace,targetSeconds)
  const readings=rows.map(row=>analyse(row.screen))
  return <>
    <button type="button" className="btn" disabled={!hash} onClick={()=>{
      setProposal(null);setRows([]);setLast(index);setDone(0);setEmpty(0);setError('')
      dialog.current?.showModal()
    }}>Préparer un scénario</button>
    <dialog ref={dialog} className="lesson-import" aria-label="Scénario du cours"
      onCancel={event=>{event.preventDefault();close()}}
      style={{width:'min(850px,94vw)'}}>
      <header><strong>Scénario du cours</strong>
        <button type="button" className="btn" disabled={busy||pending!==null} onClick={close}>Fermer le scénario</button>
      </header>
      {!rows.length && !done && <>
        <p>Le premier passage reprend votre extrait corrigé. Les suivants utilisent le texte extrait du document. Le découpage local propose des titres et des durées sans ajouter de contenu.</p>
        <strong>{file} · À partir de {pages[index].origin}</strong>
        <label>Dernier passage (30 passages maximum)
          <select aria-label="Dernier passage" value={last} onChange={event=>setLast(Number(event.currentTarget.value))}>
            {pages.slice(index,index+30).map((page,i)=><option key={i} value={index+i}>{page.origin} · {page.text.slice(0,40)}</option>)}
          </select>
        </label>
        <label>Débit estimé
          <select aria-label="Débit estimé" value={pace} onChange={event=>setPace(Number(event.currentTarget.value))}>
            {[100,130,160].map(n=><option key={n} value={n}>{n} mots par minute</option>)}
          </select>
        </label>
        <button type="button" className="btn btn-primary" onClick={build}>Proposer le découpage</button>
      </>}
      {done>0 && <p role="status">Scènes ajoutées au projet · {done}</p>}
      {error && <p role="alert">{error}</p>}
      {rows.length>0 && <>
        <section style={{background:'#edf6fb',padding:14,borderRadius:12,display:'grid',gap:8}}>
          <strong>À ajouter · {rows.length} · Durée prévue {check.seconds} s</strong>
          <label>Objectif pour les scènes à ajouter
            <select aria-label="Durée cible" value={targetSeconds} disabled={disabled}
              onChange={event=>setTargetSeconds(Number(event.currentTarget.value))}>
              <option value={0}>Sans limite</option>
              {[30,60,90,180].map(n=><option key={n} value={n}>{n} secondes</option>)}
            </select>
          </label>
          {targetSeconds>0 && <p>{check.over>0?'Dépassement de '+check.over+' s':'Temps disponible · '+(targetSeconds-check.seconds)+' s'}</p>}
          <p>Relecture indicative à {pace} mots par minute. Les prises de voix restent à écouter.</p>
          {check.notes.length>0 && <details><summary>Points à vérifier · {check.notes.length}</summary>
            <ul>{check.notes.map((n,k)=><li key={k}>Scène {n.scene} · {n.message}</li>)}</ul>
          </details>}
        </section>
        {empty>0 && <p role="alert">Passages sans texte ignorés · {empty}</p>}
        <p>Analyse locale · {readings.filter(item=>item.visual).length} modèle(s) proposé(s), {rows.filter(row=>row.visual).length} retenu(s). Le texte reste actif tant que vous ne choisissez pas un modèle.</p>
        {rows.some(row=>row.visual) && <label>Avancement des aperçus · {percent} %
          <input type="range" min={0} max={100} value={percent} aria-label="Avancement des aperçus"
            onChange={event=>setPercent(event.currentTarget.valueAsNumber)}/>
        </label>}
        <details>
          <summary>Analyse pédagogique par IA · facultative</summary>
          <p>Enregistrez un moteur dans « Socle IA hybride ». Le bouton de chaque scène demande une confirmation avant tout envoi du niveau et du texte à l’écran. Évitez les données personnelles. Les règles locales restent disponibles sans modèle.</p>
          <label>Niveau des élèves
            <select aria-label="Niveau des élèves" disabled={disabled} value={level}
              onChange={event=>{setLevel(event.currentTarget.value as LessonRequest['level']);setProposal(null)}}>
              <option value="primaire">Primaire</option><option value="secondaire">Secondaire</option>
              <option value="supérieur">Supérieur</option>
            </select>
          </label>
        </details>
        {pending!==null && <div role="status" style={{position:'sticky',top:0,zIndex:2,background:'#fff',padding:8}}>
          Analyse de la scène {pending+1}…
          <button type="button" className="btn" onClick={()=>void window.electronAPI?.aiCancel?.()}>Annuler la demande</button>
        </div>}
        <p>Vérifiez les titres et les formules. Adaptez la narration à l’oral. Les scènes seront ajoutées en fin de projet. Fermer abandonne les propositions non créées.</p>
        {rows.map((row,i)=><fieldset key={i} disabled={disabled}
          style={{minWidth:0,border:'1px solid #c4d3ea',borderRadius:14,display:'grid',gap:10,padding:16}}>
          <legend>Scène {i+1} · {row.origin}</legend>
          <label>Titre<input aria-label={'Titre '+(i+1)} maxLength={300} value={row.title}
            onChange={event=>change(i,{title:event.currentTarget.value})}/></label>
          <label>À l’écran<textarea aria-label={'Écran '+(i+1)} rows={3} maxLength={20000} value={row.screen}
            onChange={event=>change(i,{screen:event.currentTarget.value})}/></label>
          {row.screen.length>165 && <p>Écran dense. Pensez à raccourcir ce texte.</p>}
          <div style={{background:'#edf6fb',borderRadius:12,padding:14,display:'grid',gap:8}}>
            <strong>{readings[i].intent} · {readings[i].visual?.name ?? 'Texte'}</strong>
            {readings[i].notions.length>0 && <p>Termes repérés · {readings[i].notions.join(' · ')}</p>}
            <p>{readings[i].tip}</p>
            {readings[i].visual && <button type="button" className="btn" aria-pressed={!!row.visual}
              onClick={()=>change(i,selectVisual(row,!row.visual))}>
              {row.visual?'Revenir au texte':'Utiliser le modèle '+readings[i].visual?.name}
            </button>}
            {row.visual && <>
              <div style={{height:'min(32vh,290px)',background:'#091b30'}}>
                {row.visual.lesson && <LessonSlide lesson={row.visual.lesson} elapsed={row.seconds*percent/100}/>}
                {row.visual.motion && <MruBoard model={row.visual.motion} fraction={percent/100}/>}
              </div>
              <p>Le modèle remplace le texte à l’écran. Modifier le texte désactive ce choix. La narration reste à relire.</p>
              {estimate(row.voice,pace)>row.seconds && <p role="alert">La narration estimée dépasse la durée du modèle. Raccourcissez-la.</p>}
            </>}
          </div>
          <button type="button" className="btn" disabled={row.screen.trim().length<3 || row.screen.trim().length>1800}
            onClick={()=>void analyseScene(row,i)}>Analyser la scène {i+1} avec l’IA</button>
          {row.screen.trim().length>1800 && <p>Scindez ce texte pour l’analyse IA.</p>}
          {proposal?.row===row && <section aria-label={'Proposition IA '+(i+1)}
            style={{background:'#f1f8f4',border:'1px solid #afcfc2',borderRadius:12,padding:14,display:'grid',gap:10}}>
            <strong>Proposition à vérifier · {proposal.advice.titre}</strong>
            <p>Notion · {proposal.advice.notion}</p>
            <p>Objectif · {proposal.advice.objectif}</p>
            <p>Extrait cité · « {proposal.advice.preuve} »</p>
            <p>À dire · {proposal.advice.oral}</p>
            <p>Question de contrôle · {proposal.advice.question}</p>
            <p>Vérifiez les faits et les unités. Seuls les champs choisis seront remplacés. Le texte à l’écran et son modèle restent inchangés.</p>
            <div style={{display:'flex',gap:8,flexWrap:'wrap'}}>
              <button type="button" className="btn" onClick={()=>change(i,{title:proposal.advice.titre})}>Utiliser le titre</button>
              <button type="button" className="btn" onClick={()=>change(i,{voice:proposal.advice.oral})}>Utiliser la narration</button>
              <button type="button" className="btn" onClick={()=>change(i,{title:proposal.advice.titre,voice:proposal.advice.oral})}>Utiliser les deux</button>
              <button type="button" className="btn" onClick={()=>setProposal(null)}>Ignorer</button>
            </div>
          </section>}
          <label>Narration<textarea aria-label={'Narration '+(i+1)} rows={3} maxLength={20000} value={row.voice}
            onChange={event=>change(i,{voice:event.currentTarget.value})}/></label>
          <label>Durée en secondes<input aria-label={'Durée '+(i+1)} readOnly={!!row.visual} type="number" min={1} max={300}
            value={row.seconds||''} onChange={event=>change(i,{seconds:Number(event.currentTarget.value)})}/></label>
          <div style={{display:'flex',gap:8,flexWrap:'wrap'}}>
            <button type="button" className="btn" disabled={!!row.visual} onClick={()=>change(i,{seconds:estimate(row.voice,pace)})}>Recalculer la durée</button>
            <button type="button" className="btn" disabled={!i} onClick={()=>move(i,-1)}>Monter</button>
            <button type="button" className="btn" disabled={i===rows.length-1} onClick={()=>move(i,1)}>Descendre</button>
            <button type="button" className="btn" onClick={()=>setRows(rows.filter((_,j)=>j!==i))}>Écarter</button>
          </div>
          {!ready(row) && <p role="alert">Tous les champs sont requis. Durée entière de 1 à 300 secondes.</p>}
        </fieldset>)}
        <button type="button" className="btn btn-primary" disabled={disabled||!rows.every(ready)} onClick={()=>void create()}>
          {busy?'Création en cours…':'Ajouter les scènes au projet'}
        </button>
      </>}
    </dialog>
  </>
}
