import {ChapterSlide} from '../../../../remotion/scenes/ChapterSlide'
import {completeCourse} from './complete-course'
import {canSolve,stages} from '../../../../remotion/scenes/exercise'
import {clock,guide,topics} from '../../../../remotion/scenes/atelier'
import {useEffect,useRef,useState} from 'react'
import {BookOpen,ArrowRight,X} from 'lucide-react'
import {extract,type Passage} from './extract'
import {digest} from './digest'
import {courseLimit,compose,duration,output,valid,type Draft} from './course'
import {unwrapIpc} from '../../lib/ipc'
import {useEditorStore} from '../../stores/editor-store'
import {AtelierSlide} from '../../../../remotion/scenes/AtelierSlide'
import {MruBoard} from '../../../../remotion/scenes/MruBoard'
import {VisuelSlide} from '../../../../remotion/scenes/VisuelSlide'
import {catalogue} from '../../../../remotion/scenes/visuel'
import {LessonSlide} from '../../../../remotion/scenes/LessonSlide'
import './course.css'

export function CourseBuilder({start=false,name='',goal=''}:{start?:boolean;name?:string;goal?:string}={}){
 const [full,enable]=useState(start)
 const [info,edit]=useState({name,goal,brand:localStorage.getItem('scpt:signature')??'VOLCANO TECH',summary:'',solve:true})
 const [sequence,chain]=useState(false)
 const modal=useRef<HTMLDialogElement>(null)
 const lock=useRef(false)
 const autoStarted=useRef(false)
 const [open,show]=useState(false)
 useEffect(()=>{
   if(start&&!autoStarted.current&&modal.current){
     autoStarted.current=true
     show(true)
     modal.current.showModal()
   }
 },[start])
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
 const [playing,play]=useState(false)
 const cues=row?.animate&&row.lab?clock(row.lab):[]
 const narration=row?.voice.split(/\r?\n/u).filter(line=>line.trim())??[]
 const aligned=narration.length===cues.length-1
 const active=Math.min(cues.length-2,cues.filter(t=>t<=p/100).length-1)
 useEffect(()=>{
   if(!playing||!row||!open||(!row.animate&&!sequence)||!valid(row)){play(false);return}
   const start=performance.now()
   const timer=setInterval(()=>{
     const next=(performance.now()-start)/(10*row.seconds)
     seek(Math.min(100,next))
     if(next>=100){
       clearInterval(timer)
       if(sequence&&index+1<rows.length){select(index+1);seek(0);return}
       chain(false);play(false)
     }
   },60)
   return ()=>clearInterval(timer)
 },[playing,row,open,sequence,index,rows.length])
 const dirty=useEditorStore(s=>s.isDirty)
 const project=useEditorStore(s=>s.projectId)
 const seconds=rows.reduce((a,b)=>a+b.seconds,0)
 function close(){
   if(lock.current)return
   chain(false);play(false);modal.current?.close()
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
     from(1);to(Math.min(courseLimit,pages.length))
   }catch(e){report(e instanceof Error?e.message:'Lecture impossible.')}
   finally{clearTimeout(timer);wait(false);lock.current=false}
 }
 function build(){
   try{
     if(file&&(!Number.isInteger(first)||!Number.isInteger(last)||first<1||last>file.pages.length||last<first))throw Error('Vérifiez les numéros des passages.')
     const pages=file?file.pages.slice(first-1,last):[{origin:'Texte collé',text}]
     const plan=compose(pages,pace,short)
     set(full?completeCourse(plan,info,pace):plan);select(0);report('');skip(pages.filter(x=>!x.text.trim()).length);seek(90)
   }catch(e){report(e instanceof Error?e.message:'Découpage impossible.')}
 }
 function toggleExercise(enabled:boolean){
   if(!row.lab)return
   if(row.voice!==guide(row.lab).join('\n')&&!window.confirm('Remplacer la narration modifiée par les étapes du nouveau mode ?'))return
   const lab={...row.lab,worked:enabled,partMs:undefined}
   change({lab,voice:guide(lab).join('\n')})
   seek(0)
 }
 function change(patch:Partial<Draft>){
   chain(false);play(false)
   const item={...row,...patch}
   if(row.lab?.directed&&patch.animate!==undefined){
     if(!patch.animate&&row.voice===guide(row.lab).join('\n'))item.voice=row.source
     if(patch.animate&&row.voice===row.source)item.voice=guide(row.lab).join('\n')
   }
   if(patch.voice!==undefined||patch.animate!==undefined)item.seconds=duration(item,pace)
   set(rows.map((x,i)=>i===index?item:x))
 }
 function move(delta:number){
   chain(false);play(false)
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
     chain(false);play(false)
     for(const item of rows){
       const texteAffiche=output(item),narrationTexte=item.voice.trim()
       const sources=file&&!item.synthetic?await Promise.all((['texteAffiche','narrationTexte'] as const).map(async target=>{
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
 <label className="worked-switch"><input type="checkbox" checked={full} onChange={e=>enable(e.target.checked)}/> Cours complet</label>
 {full&&<div className="course-cover">
 <div className="course-range">
 <label>Titre du cours<input maxLength={80} value={info.name} onChange={e=>edit({...info,name:e.target.value})}/></label>
 <label>Signature du cours<input maxLength={22} value={info.brand} onChange={e=>edit({...info,brand:e.target.value})}/></label>
 </div>
 <label>Objectif à présenter<input maxLength={260} value={info.goal} onChange={e=>edit({...info,goal:e.target.value})}/></label>
 <label>Synthèse personnalisée<input maxLength={260} placeholder="Sinon, SCPT reprend la conclusion du cours ou propose un bilan." value={info.summary} onChange={e=>edit({...info,summary:e.target.value})}/></label>
 <label><input type="checkbox" checked={info.solve} onChange={e=>edit({...info,solve:e.target.checked})}/> Résoudre en cinq étapes les exercices compatibles</label>
 <p>Le titre ouvre la vidéo. Relisez les explications et le bilan avant de les ajouter au montage.</p>
 </div>}
 <label className="course-file">Importer un cours · DOCX, PPTX ou PDF
 <input aria-label="Fichier du cours" type="file" accept=".pdf,.docx,.pptx" disabled={busy} onChange={e=>{const input=e.target.files?.[0];if(input)void read(input);e.target.value=''}}/></label>
 {file?<><strong>{file.name} · {file.pages.length} passages</strong>
 <div className="course-range"><label>Du passage<input type="number" min={1} max={file.pages.length} value={first} onChange={e=>from(+e.target.value)}/></label>
 <label>Au passage<input type="number" min={first} max={file.pages.length} value={last} onChange={e=>to(+e.target.value)}/></label>
 <button disabled={busy} onClick={()=>load(undefined)}>Revenir au texte</button></div>
 <pre>{file.pages.slice(first-1,Math.min(last,first+29)).map(x=>x.origin+' · '+(x.text||'Sans texte')).join('\n\n')}</pre>
 <p>Seul le texte extrait est utilisé. Vérifiez les formules et les pages sans texte.</p></>:<label>Ou collez votre cours
 <textarea rows={7} maxLength={150000} value={text} onChange={e=>write(e.target.value)} placeholder="Séparez les idées par une ligne vide. Regroupez les lignes d’un programme dans un même paragraphe."/></label>}
 <div className="course-range"><label>Débit de lecture<select value={pace} onChange={e=>rate(+e.target.value)}><option value={100}>Lent · 100 mots/min</option><option value={130}>Modéré · 130 mots/min</option><option value={160}>Rapide · 160 mots/min</option></select></label>
 <label><input type="checkbox" checked={short} onChange={e=>condense(e.target.checked)}/> Afficher la première phrase des paragraphes simples et lire la suite</label></div>
 <details className="course-guidance"><summary>Comment obtenir un schéma animé ?</summary>
 <p>Utilisez un paragraphe par situation, avec les unités. Modifiez les nombres selon votre cours.</p>
 <details><summary>Bases de données, UML, comptabilité, Excel, biologie, chimie, examens</summary><pre>{catalogue.map(m=>m.domain+' · '+m.name+'\n'+m.sample).join('\n\n')}</pre></details>
 <pre>{['Loi d’Ohm : U = 18 V, R = 6 Ω','MRU : v = 18 m/s, t = 12 s','Alésage = 76 mm, course = 80 mm','Engrenages : menante = 18 dents, menée = 36 dents, 600 tr/min','Transformateur : primaire = 120 spires, secondaire = 60 spires, 24 V','Poutre sur deux appuis : charge centrale = 12 kN, portée = 4 m','Moteur synchrone : f = 50 Hz, 2 paires de pôles','Latitude = -12°, longitude = 27°','y = 2x + 3','Addition binaire : 1011 + 0110','Cycle à quatre temps'].join('\n\n')}</pre>
 </details>
 <p>Traitement local · {courseLimit} scènes maximum. Relisez le résultat avant de l’ajouter.</p>
 </section>:row?<section className="course-edit">
 <nav aria-label="Ordre des scènes">{rows.map((item,i)=><button key={i} disabled={busy} aria-pressed={i===index} onClick={()=>{chain(false);play(false);select(i);seek(90)}}>{i+1} · {item.title}<small>{item.origin} · {item.seconds} s {!valid(item)&&' · à corriger'}</small></button>)}</nav>
 <main>
 {full&&<div className="course-chain"><button disabled={busy||!rows.every(valid)} onClick={()=>{if(sequence&&playing){chain(false);play(false)}else{select(0);seek(0);chain(true);play(true)}}}>{sequence&&playing?'Arrêter le cours':'Lire tout le cours'}</button><span>{index+1} / {rows.length} · {seconds} s estimées</span></div>}
 <div className="course-preview">{row.chapter?<ChapterSlide chapter={{...row.chapter,body:row.screen}} title={row.title} progress={p/100}/>:row.animate&&row.visuel?<VisuelSlide visuel={row.visuel} p={p/100}/>:row.animate&&row.lab?<AtelierSlide lab={{...row.lab,seconds:row.seconds}} p={p/100}/>:row.animate&&row.visual?.lesson?<LessonSlide lesson={{...row.visual.lesson,seconds:row.seconds}} elapsed={row.seconds*p/100}/>:row.animate&&row.visual?.motion?<MruBoard model={row.visual.motion} fraction={p/100}/>:<pre>{row.screen}</pre>}</div>
 {row.animate&&<input aria-label="Explorer le visuel" type="range" value={p} step="0.01" onChange={e=>{play(false);seek(+e.target.value)}}/>}
 {row.animate&&<div className="course-rehearse">
 <button disabled={busy||!valid(row)} onClick={()=>{chain(false);if(!playing)seek(0);play(!playing)}}>{playing?'Pause':'Lire depuis le début'}</button>
 {aligned&&cues.slice(0,-1).map((t,i)=><button aria-pressed={i===active} key={i} title={narration[i]} onClick={()=>{play(false);seek(Math.min(100,t*100+.01))}}>{row.lab?.worked?stages[i]:i+1}</button>)}
 {aligned&&<div aria-live="polite">{narration[active]}</div>}
 <small>Aperçu sans son · {aligned?'repères estimés. Pour les ajuster, générez la voix avec minutage.':row.lab?'Gardez une ligne de narration par étape pour synchroniser la voix.':'durée estimée'}</small>
 </div>}
 <details><summary>Source · {row.origin}</summary><pre>{row.source}</pre></details>
 <div className="course-range"><button disabled={busy||!index} onClick={()=>move(-1)}>Monter</button><button disabled={busy||index===rows.length-1} onClick={()=>move(1)}>Descendre</button>
 <button disabled={busy||rows.length===1} onClick={()=>{set(rows.filter((_,i)=>i!==index));select(Math.min(index,rows.length-2))}}>Retirer</button></div>
 </main>
 <fieldset disabled={busy}>
 <label>Titre de la scène<input maxLength={row.chapter?80:300} value={row.title} onChange={e=>change({title:e.target.value})}/></label>
 {(row.visual||row.lab||row.visuel)&&<label><input type="checkbox" checked={row.animate} onChange={e=>change({animate:e.target.checked})}/> Animation · {row.visuel?row.title:row.visual?.name??(row.lab?.directed?topics[row.lab.id][0]:'Programme pas à pas')}</label>}
 {row.animate&&row.lab&&canSolve(row.lab.id)&&<label className="worked-switch"><input type="checkbox" checked={!!row.lab.worked} onChange={e=>toggleExercise(e.target.checked)}/> Exercice résolu en 5 étapes</label>}
 {row.chapter?<label>Texte du carton<textarea rows={5} maxLength={260} value={row.screen} onChange={e=>change({screen:e.target.value})}/></label>:row.animate?<p>{row.reason??row.visual?.reason??(row.visuel?'Schéma construit à partir de votre texte. Vérifiez chaque étape.':'Simulation locale du code fourni. Vérifiez les valeurs calculées.')}</p>:<label>Texte à l’écran<textarea rows={4} maxLength={20000} value={row.screen} onChange={e=>change({screen:e.target.value,lab:undefined,visual:undefined})}/></label>}
 {!row.lab&&row.reason&&<p role="status">{row.reason}</p>}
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
