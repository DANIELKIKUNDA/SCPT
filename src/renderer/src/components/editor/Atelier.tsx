import {samples} from '../../../../remotion/scenes/program'
import {canSolve,stages} from '../../../../remotion/scenes/exercise'
import {useEffect,useRef,useState} from 'react'
import {standardLook,type Look,controls,decode,marker,guide,clock,phases,preset,run,suggest,topics,type Lab} from '../../../../remotion/scenes/atelier'
import {AtelierSlide} from '../../../../remotion/scenes/AtelierSlide'
import {useEditorStore} from '../../stores/editor-store'
import {unwrapIpc} from '../../lib/ipc'
import './atelier.css'

function fresh(id:number){
 return {...preset(id),look:{...standardLook,brand:(localStorage.getItem('scpt:signature')??standardLook.brand).slice(0,22)}}
}
export function Atelier({initial,reduceMotion}:{initial?:number;reduceMotion?:boolean}={}){
 const started=useRef(false)
 const dialog=useRef<HTMLDialogElement>(null)
 const current=useEditorStore(s=>s.scenes.find(x=>x.id===s.selectedSceneId))
 const projectId=useEditorStore(s=>s.projectId)
 const previous=current?.type==='texte'?decode(current.texteAffiche):null
 const [lab,setLab]=useState<Lab>(preset(0))
 const [family,setFamily]=useState('')
 const [q,search]=useState('')
 const [p,seek]=useState(.96)
 const [visible,show]=useState(false)
 const [playing,play]=useState(false)
 const [portrait,rotate]=useState(false)
 const [busy,lock]=useState(false)
 const [error,report]=useState('')
 const [drafts,setDrafts]=useState<Record<number,Lab>>({})
 const [custom,personal]=useState(false)
 const [voice,setVoice]=useState('')
 const [voices,setVoices]=useState<Record<number,string>>({})
 const {id,code,seconds}=lab
 const recommended=suggest(q||[current?.titre,current?.narrationTexte,previous?'':current?.texteAffiche].join(' '))
 const task=topics[id]
 const reduced=!!reduceMotion||!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
 const look=lab.look??{...standardLook,cinema:false}
 function style(patch:Partial<Look>){change({look:{...look,...patch}})}
 let problem=''
 try{if(id<3)run(id,code)}catch(e){problem=(e as Error).message}
 const lines=problem?[]:guide(lab)
 const points=problem?[]:clock(lab)
 const script=lines.join('\n')
 const aligned=lines.length===voice.split(/\r?\n/).filter(x=>x.trim()).length
 const measured=lab.partMs?.reduce((a,b)=>a+b,0)
 const duration=measured?measured/1000:seconds
 useEffect(()=>{
   if(!playing)return
   const start=performance.now()
   const timer=setInterval(()=>{
     const f=p+(performance.now()-start)/(1000*duration)
     if(f>=1)play(false)
     seek(Math.min(1,f))
   },50)
   return ()=>clearInterval(timer)
 },[playing,duration,id]) // eslint-disable-line react-hooks/exhaustive-deps
 function change(patch:Partial<Lab>){
   play(false);report('')
   const next={...lab,...patch}
   if(patch.focus===undefined&&!patch.look)next.partMs=undefined
   if(!custom||(lab.worked&&voice===script)){
     try{setVoice(guide(next).join('\n'))}catch{setVoice('')}
   }
   setLab(next)
 }
 function pick(i:number){
   if(i===id)return
   setDrafts({...drafts,[id]:lab});setVoices(old=>{const next={...old};if(custom)next[id]=voice;else delete next[id];return next})
   const next=drafts[i]??fresh(i)
   play(false);setLab(next);personal(voices[i]!==undefined)
   try{setVoice(voices[i]??guide(next).join('\n'))}catch{setVoice('')}
   seek(i<3?0:.56);report('')
 }
 useEffect(()=>{
   if(initial!==undefined&&!started.current){started.current=true;open(initial)}
 },[initial]) // eslint-disable-line react-hooks/exhaustive-deps
 function open(start?:number){
   show(true);setFamily('')
   const model=previous?{...previous,seconds:Math.min(60,Math.max(6,Math.round((current?.dureeMs??15000)/1000)))}:fresh(start??Math.max(0,suggest([current?.titre,current?.narrationTexte,current?.texteAffiche].join(' '))))
   setLab(model);setDrafts({});setVoices({});personal(!!previous);setVoice(previous?current?.narrationTexte??'':guide(model).join('\n'))
   seek(model.id<3?0:.56);report('');search('');dialog.current?.showModal()
 }
 function position(f:number){play(false);seek(Math.max(0,Math.min(1,f)))}
 function advance(){
   if(lab.worked||id<3||id===3||id===6||id===12||id>=14){
     const next=points.find(x=>x>p+.0001&&x<1)
     position(next??0)
   }else position(p>=.99?0:p+.125)
 }
 async function save(edit:boolean){
   const api=window.electronAPI
   if(!projectId||busy||problem||!api)return
   const texteAffiche=marker+JSON.stringify(lab)
   if(!decode(texteAffiche)){report('Vérifiez la durée et les valeurs entières des paramètres.');return}
   play(false);lock(true)
   try{
     const scene=edit?current:unwrapIpc(await api.scenesCreate({projetId:projectId,type:'texte'}))
     if(!scene)return
     const store=useEditorStore.getState()
     if(!edit)store.addScene(scene)
     store.updateScene(scene.id,{texteAffiche,dureeMs:Math.round(1000*duration),titre:look.heading.trim()||(edit?scene.titre:task[0]),narrationTexte:voice||null,transition:{type:'none',durationMs:0}})
     dialog.current?.close()
   }catch(e){report((e as Error).message)}finally{lock(false)}
 }
 return <>
 <button className="vt-open" type="button" onClick={()=>open()}>{current?"✦ Ateliers":"Explorer les ateliers →"}</button>
 <dialog ref={dialog} className="vt" aria-label="Ateliers Volcano Tech" onCancel={e=>{if(busy)e.preventDefault()}} onClose={()=>{play(false);show(false)}}>{visible&&<>
 <header><div><small>VOLCANO TECH   /   STUDIO</small><h2>Ateliers pédagogiques</h2></div>
 <button disabled={busy} onClick={()=>dialog.current?.close()}>Fermer</button></header>
 <div className="vt-body">
 <nav aria-label="Disciplines">
 <select aria-label="Filtrer par discipline" className="vt-family" value={family} onChange={e=>{setFamily(e.target.value);search('')}}>
 <option value="">Toutes les disciplines</option>
 {[...new Set(topics.map(t=>t[1]))].sort((a,b)=>a.localeCompare(b,'fr')).map(group=><option key={group}>{group}</option>)}
 </select>
 <input aria-label="Rechercher un sujet" type="search" value={q} placeholder="Moteur, Java, poutre…" onChange={e=>search(e.target.value)}/>
 {!family&&recommended>=0&&<button className="vt-pick" onClick={()=>pick(recommended)}>Suggestion · {topics[recommended][0]}</button>}
 {topics.map(([name,group,words],i)=>(!family||family===group)&&[name,group,words].join(' ').toLowerCase().includes(q.toLowerCase().trim())?
 <button key={i} aria-pressed={i===id} onClick={()=>pick(i)}><small>{group}</small>{name}</button>:null)}
 {(q||family)&&<button onClick={()=>{search('');setFamily('')}}>Voir tous les ateliers</button>}
 </nav>
 <main>
 <div className="vt-stage">{problem?<p role="alert">{problem}</p>:<AtelierSlide lab={{...lab,seconds:duration}} p={p} portrait={portrait} reduced={reduced}/>}</div>
 <input type="range" aria-label="Position dans la scène" min="0" max="1000" value={Math.round(p*1000)} onChange={e=>position(+e.target.value/1000)}/>
 <div className="vt-line">
 <button disabled={!!problem} onClick={()=>{if(!playing&&p>=.95)seek(0);play(!playing)}}>{playing?'Pause':'Lire'}</button>
 <button onClick={()=>position(0)}>Début</button>{id<3&&<button disabled={!!problem||p<=0} onClick={()=>position(points.slice(0,-1).filter(x=>x<=p+.000001).at(-2)??0)}>Pas précédent</button>}<button disabled={!!problem} onClick={advance}>Pas suivant</button>
 <button aria-pressed={portrait} onClick={()=>rotate(!portrait)}>Portrait</button></div>
 <div className="vt-cues" aria-label="Étapes de la scène">
 {lines.map((line,i)=><button key={i} title={line} aria-pressed={p>=points[i]&&(p<points[i+1]||i===lines.length-1)}
 onClick={()=>position(points[i])}>{lab.worked?stages[i]:phases[id]?.[i]??(id===3?['Admission','Compression','Détente','Échappement'][i]:id<3?(i?'Ligne '+i:'Saisie'):'Étape '+(i+1))} · {(points[i]*duration).toFixed(1)} s</button>)}</div>
 <label>Narration par étapes<textarea aria-label="Narration par étapes" rows={5} maxLength={2000} value={voice} onChange={e=>{play(false);personal(true);setVoice(e.target.value);setLab({...lab,partMs:undefined})}}/></label>
 <p>{measured?'Repères mesurés sur la voix · '+duration.toFixed(2)+' s':aligned?'Une ligne par étape. Dans Narration, générez avec minutage puis adaptez les durées.':'Pour synchroniser, prévoyez '+lines.length+' lignes non vides, une par étape.'}</p>
 {custom&&<><p>Texte conservé. Après modification des valeurs, vérifiez les explications.</p>
 <button disabled={!!problem} onClick={()=>{if(voice&&voice!==script&&!window.confirm('Remplacer les explications par celles du modèle ?'))return;setVoice(script);personal(false);setLab({...lab,partMs:undefined})}}>Recalculer la narration</button></>}
 
 </main>
 <aside>
 <small>RÉGLAGES</small><h3>{task[0]}</h3>
 {id<3&&<><label>Charger un exemple<select value="" onChange={e=>{
   const sample=samples[Number(e.target.value)]
   if(!sample||!window.confirm('Remplacer le code et sa narration par cet exemple ?'))return
   const next={...lab,code:sample[id+1],partMs:undefined,seconds:28}
   position(0);personal(false);setLab(next);setVoice(guide(next).join('\n'))
 }}><option value="" disabled>Choisir un exemple…</option>{samples.map(([title],i)=><option key={title} value={i}>{title}</option>)}</select></label>
 <label>Extrait à exécuter<textarea rows={7} spellCheck={false} className="vt-code" maxLength={230} value={code} onChange={e=>{change({code:e.target.value});seek(0)}}/></label>
 <button disabled={!!problem} onClick={()=>{seek(1);play(false)}}>Exécuter</button>
 <button disabled={!problem} onClick={()=>{
   const field=dialog.current?.querySelector<HTMLTextAreaElement>('.vt-code')
   if(!field)return
   const row=Number(problem.match(/Ligne (\d+)/)?.[1]??1)-1
   const start=code.length-code.trimStart().length+code.trimStart().split('\n').slice(0,row).reduce((n,t)=>n+t.length+1,0)
   field.focus();field.setSelectionRange(start,code.indexOf('\n',start)<0?code.length:code.indexOf('\n',start))
 }}>Repérer l’erreur</button>
 <p>Interpréteur pédagogique local · 7 lignes de 32 caractères. Entiers, +, −, *, %, parenthèses{id===0?' et division entière /':''}. {id===2?'Une constante ne peut pas changer.':''}</p></>}
 {canSolve(id)&&<label className="worked-switch"><input type="checkbox" checked={!!lab.worked} onChange={e=>{
   if(voice!==script&&!window.confirm('Remplacer la narration modifiée par les étapes du nouveau mode ?'))return
   const next={...lab,worked:e.target.checked,partMs:undefined}
   play(false);seek(0);personal(false);setLab(next);setVoice(guide(next).join('\n'))
 }}/> Exercice résolu en 5 étapes</label>}
 {(controls[id]??[]).map(([name,min,max],i)=><label key={name}>{name} · {i?lab.b:lab.a}{id===17&&i===1?' = '+(lab.b/10).toLocaleString('fr')+' m':''}<input aria-label={name} type="range" min={min} max={max} value={i?lab.b:lab.a} onChange={e=>change(i?{b:+e.target.value}:{a:+e.target.value})}/></label>)}
 <label>{measured?'Durée manuelle · remplace le minutage':'Durée · '+seconds+' s'}<input type="range" min="6" max="60" value={seconds} onChange={e=>change({seconds:+e.target.value})}/></label>
 {id>=3&&!lab.worked&&<label><input type="checkbox" checked={lab.focus} onChange={e=>change({focus:e.target.checked})}/> Zoom progressif</label>}
 <details className="vt-art"><summary>Habillage et animation</summary>
 <label>Titre à l’écran<input maxLength={42} placeholder={task[0]} value={look.heading} onChange={e=>style({heading:e.target.value})}/></label>
 <label>Signature<input maxLength={22} value={look.brand} onChange={e=>style({brand:e.target.value})}/></label>
 <button onClick={()=>{localStorage.setItem('scpt:signature',look.brand);report('Signature mémorisée pour les prochains ateliers.')}}>Mémoriser la signature</button>
 {id>=3&&<label>Question à la classe<input maxLength={46} placeholder="Question du modèle" value={look.question} onChange={e=>style({question:e.target.value})}/></label>}
 <label>Couleur d’accent<select value={look.accent} onChange={e=>style({accent:e.target.value as Look['accent']})}><option value="lagon">Lagon</option><option value="iris">Iris</option><option value="ciel">Ciel</option></select></label>
 <label><input type="checkbox" checked={look.cinema} onChange={e=>style({cinema:e.target.checked})}/> Mise en scène rythmée</label>
 </details>
 <p>Vérifiez la durée après la génération de la voix. Le format d’export se règle dans Formats.</p>
 </aside></div>
 <footer>{error&&<span role="alert">{error}</span>}
 {previous&&previous.id===id&&<button disabled={busy||!!problem} onClick={()=>void save(true)}>Modifier cette scène</button>}
 <button className="vt-primary" disabled={busy||!!problem} onClick={()=>void save(false)}>Ajouter une scène</button>
 </footer>
 </>}</dialog></>
}
