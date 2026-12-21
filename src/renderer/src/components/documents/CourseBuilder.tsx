import {useRef,useState} from 'react'
import {BookOpen,ArrowRight,X} from 'lucide-react'
import {extract,type Passage} from './extract'
import {digest} from './digest'
import {compose,duration,output,valid,type Draft} from './course'
import {unwrapIpc} from '../../lib/ipc'
import {useEditorStore} from '../../stores/editor-store'
import {AtelierSlide} from '../../../../remotion/scenes/AtelierSlide'
import {MruBoard} from '../../../../remotion/scenes/MruBoard'
import {LessonSlide} from '../../../../remotion/scenes/LessonSlide'
import './course.css'

export function CourseBuilder(){
 const modal=useRef<HTMLDialogElement>(null)
 const lock=useRef(false)
 const [open,show]=useState(false)
 const [text,write]=useState('')
 const [file,load]=useState<{pages:Passage[];name:string;hash:string}>()
 const [first,from]=useState(1)
 const [last,to]=useState(1)
 const [rows,set]=useState<Draft[]>([])
 const [index,select]=useState(0)
 const [pace,rate]=useState(130)
 const [short,condense]=useState(true)
 const [p,seek]=useState(90)
 const [busy,wait]=useState(false)
 const [error,report]=useState('')
 const [done,count]=useState(0)
 const [ignored,skip]=useState(0)
 const row=rows[index]
 const dirty=useEditorStore(s=>s.isDirty)
 const project=useEditorStore(s=>s.projectId)
 const seconds=rows.reduce((a,b)=>a+b.seconds,0)
 function close(){
   if(lock.current)return
   modal.current?.close()
   show(false)
 }
 async function read(input:File){
   if(lock.current)return
   lock.current=true;wait(true);report('')
   const request=new AbortController()
   const timer=setTimeout(()=>request.abort(),45000)
   try{
     const pages=await extract(input,request.signal)
     request.signal.throwIfAborted()
     if(!pages.length)throw Error('Aucun passage à lire.')
     const hash=await digest(await input.arrayBuffer())
     load({name:input.name,hash,pages:pages.map(({text,origin})=>({text,origin}))})
     from(1);to(Math.min(30,pages.length))
   }catch(e){report(e instanceof Error?e.message:'Lecture impossible.')}
   finally{clearTimeout(timer);wait(false);lock.current=false}
 }
 function build(){
   try{
     if(file&&(!Number.isInteger(first)||!Number.isInteger(last)||first<1||last>file.pages.length||last<first))throw Error('Vérifiez les numéros des passages.')
     const pages=file?file.pages.slice(first-1,last):[{origin:'Texte collé',text}]
     const plan=compose(pages,pace,short)
     set(plan);select(0);report('');skip(pages.filter(x=>!x.text.trim()).length);seek(90)
   }catch(e){report(e instanceof Error?e.message:'Découpage impossible.')}
 }
 function change(patch:Partial<Draft>){
   const item={...row,...patch}
   if(patch.voice!==undefined||patch.animate!==undefined)item.seconds=duration(item,pace)
   set(rows.map((x,i)=>i===index?item:x))
 }
 function move(delta:number){
   const next=rows.slice()
   next.splice(index,1)
   next.splice(index+delta,0,row)
   set(next);select(index+delta)
 }
 async function add(){
   const api=window.electronAPI
   if(!api||!project||lock.current||dirty||!rows.every(valid)||!rows.length)return
   lock.current=true;wait(true);report('')
   try{
     for(const item of rows){
       const texteAffiche=output(item),narrationTexte=item.voice.trim()
       const sources=file?await Promise.all((['texteAffiche','narrationTexte'] as const).map(async target=>{
         const value=target==='texteAffiche'?texteAffiche:narrationTexte
         return {file:file.name.replace(/[/\\:\p{Cc}]/gu,'_').slice(-255),sha256:file.hash,location:item.origin,
           mode:'text' as const,target,start:0,length:value.length,excerptHash:await digest(new TextEncoder().encode(value).buffer)}
       })):[]
       if(project!==useEditorStore.getState().projectId)throw Error('Le projet a changé.')
       const scene=unwrapIpc(await api.scenesCreate({projetId:project,type:'texte',titre:item.title.trim(),texteAffiche,narrationTexte,dureeMs:item.seconds*1000,sources}))
       useEditorStore.setState(state=>state.projectId!==project?state:{
         scenes:[...state.scenes,scene],selectedSceneId:scene.id,undoStack:state.undoStack.map(snapshot=>[...snapshot,scene])
       })
       select(0);set(old=>old.slice(1));count(n=>n+1)
     }
     write('');load(undefined)
   }catch(e){report(e instanceof Error?e.message:'Création interrompue. Vérifiez le projet.')}
   finally{wait(false);lock.current=false}
 }
 return <>
 <button className="course-open" onClick={()=>{show(true);report('');if(!rows.length)count(0);modal.current?.showModal()}}><BookOpen size={15}/> Cours en scènes</button>
 <dialog className="course" aria-label="Cours en scènes" ref={modal} onCancel={e=>{e.preventDefault();close()}}>
 {open&&<>
 <header><div><small>VOLCANO TECH &nbsp; / &nbsp; COURS EN SCÈNES</small>
 <h2>{row?'Relire le scénario':done?'Scènes ajoutées au projet':'Transformer un cours en vidéo'}</h2></div>
 <button disabled={busy} aria-label="Fermer le cours" onClick={close}><X size={18}/></button></header>
 {!row&&!done?<section className="course-input">
 <label className="course-file">Importer un cours · DOCX, PPTX ou PDF
 <input aria-label="Fichier du cours" type="file" accept=".pdf,.docx,.pptx" disabled={busy} onChange={e=>{const input=e.target.files?.[0];if(input)void read(input);e.target.value=''}}/></label>
 {file?<><strong>{file.name} · {file.pages.length} passages</strong>
 <div className="course-range"><label>Du passage<input type="number" min={1} max={file.pages.length} value={first} onChange={e=>from(+e.target.value)}/></label>
 <label>Au passage<input type="number" min={first} max={file.pages.length} value={last} onChange={e=>to(+e.target.value)}/></label>
 <button disabled={busy} onClick={()=>load(undefined)}>Revenir au texte</button></div>
 <pre>{file.pages.slice(first-1,Math.min(last,first+29)).map(x=>x.origin+' · '+(x.text||'Sans texte')).join('\n\n')}</pre>
 <p>Seul le texte extrait est utilisé. Vérifiez les formules et les pages sans texte.</p></>:<label>Ou collez votre cours
 <textarea rows={7} maxLength={60000} value={text} onChange={e=>write(e.target.value)} placeholder="Séparez les idées par une ligne vide. Regroupez les lignes d’un programme dans un même paragraphe."/></label>}
 <div className="course-range"><label>Débit de lecture<select value={pace} onChange={e=>rate(+e.target.value)}><option value={100}>Lent · 100 mots/min</option><option value={130}>Modéré · 130 mots/min</option><option value={160}>Rapide · 160 mots/min</option></select></label>
 <label><input type="checkbox" checked={short} onChange={e=>condense(e.target.checked)}/> Afficher la première phrase des paragraphes simples et lire la suite</label></div>
 <p>Traitement local · 30 scènes maximum par lot. Relisez le résultat avant de l’ajouter.</p>
 </section>:row?<section className="course-edit">
 <nav aria-label="Ordre des scènes">{rows.map((item,i)=><button key={i} disabled={busy} aria-pressed={i===index} onClick={()=>{select(i);seek(90)}}>{i+1} · {item.title}<small>{item.origin} · {item.seconds} s {!valid(item)&&' · à corriger'}</small></button>)}</nav>
 <main>
 <div className="course-preview">{row.animate&&row.lab?<AtelierSlide lab={{...row.lab,seconds:row.seconds}} p={p/100}/>:row.animate&&row.visual?.lesson?<LessonSlide lesson={{...row.visual.lesson,seconds:row.seconds}} elapsed={row.seconds*p/100}/>:row.animate&&row.visual?.motion?<MruBoard model={row.visual.motion} fraction={p/100}/>:<pre>{row.screen}</pre>}</div>
 {row.animate&&<input aria-label="Explorer le visuel" type="range" value={p} onChange={e=>seek(+e.target.value)}/>}
 <details><summary>Source · {row.origin}</summary><pre>{row.source}</pre></details>
 <div className="course-range"><button disabled={busy||!index} onClick={()=>move(-1)}>Monter</button><button disabled={busy||index===rows.length-1} onClick={()=>move(1)}>Descendre</button>
 <button disabled={busy||rows.length===1} onClick={()=>{set(rows.filter((_,i)=>i!==index));select(Math.min(index,rows.length-2))}}>Retirer</button></div>
 </main>
 <fieldset disabled={busy}>
 <label>Titre de la scène<input maxLength={300} value={row.title} onChange={e=>change({title:e.target.value})}/></label>
 {(row.visual||row.lab)&&<label><input type="checkbox" checked={row.animate} onChange={e=>change({animate:e.target.checked})}/> Animation · {row.visual?.name??'Programme pas à pas'}</label>}
 {row.animate?<p>{row.visual?.reason??'Simulation locale du code fourni. Vérifiez les valeurs calculées.'}</p>:<label>Texte à l’écran<textarea rows={4} maxLength={20000} value={row.screen} onChange={e=>change({screen:e.target.value,lab:undefined,visual:undefined})}/></label>}
 <label>Narration proposée<textarea rows={5} maxLength={20000} value={row.voice} onChange={e=>change({voice:e.target.value})}/></label>
 <label>Durée estimée en secondes<input type="number" min={4} max={row.animate&&row.lab?60:300} value={row.seconds} onChange={e=>change({seconds:+e.target.value})}/></label>
 {!valid(row)&&<p role="alert">Complétez les textes et vérifiez la durée. Un programme animé demande 6 à 60 secondes.</p>}
 </fieldset>
 </section>:<section className="course-input"><h3>{done} scène(s) ajoutée(s)</h3><p>Relisez le montage, puis ouvrez Mon parcours pour préparer la voix et le format.</p></section>}
 <footer><div role="status">{error||(busy?'Traitement local…':row?(dirty?'Sauvegarde en attente…':rows.length+' scène(s) · '+seconds+' s'+(ignored?' · '+ignored+' passage(s) sans texte':'')+(done?' · '+done+' déjà ajoutée(s)':'')):'')}</div>
 {row?<><button disabled={busy} onClick={()=>{if(window.confirm('Abandonner les propositions restantes ?')){set([]);report('')}}}>Retour</button>
 <button className="course-primary" disabled={busy||dirty||!rows.every(valid)} onClick={()=>void add()}>Ajouter au montage <ArrowRight size={15}/></button></>:done?<button className="course-primary" disabled={busy} onClick={close}>Voir le montage</button>:<button className="course-primary" disabled={busy||(!file&&!text.trim())} onClick={build}>Préparer les scènes <ArrowRight size={15}/></button>}
 </footer>
 </>}
 </dialog></>
}
