import { LessonSlide } from '../../../../remotion/scenes/LessonSlide'
import { modelIssue, hints, examples, fields, formats, limit, readLesson, encodeLesson, validLesson, type Lesson } from '../../../../remotion/scenes/lesson'
import { useRef, useState } from 'react'
import { encodeMotion, motion, readMotion } from '../../../../remotion/scenes/mru'
import { MruBoard } from '../../../../remotion/scenes/MruBoard'

interface Props {
  text: string | null
  apply: (text: string, duration: number) => void
}

export function MotionEditor({ text, apply }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [values, setValues] = useState(['50','72','15'])
  const [percent, setPercent] = useState(50)
  const current = readMotion(text)
  const saved = readLesson(text)
  const [draft, setDraft] = useState<Lesson | null>(null)
  const [portrait, setPortrait] = useState(false)
  const [drafts, setDrafts] = useState<Partial<typeof examples>>({})
  const parse = (s: string) => /^-?\d+(?:[.,]\d)?$/u.test(s.trim()) ? Number(s.replace(',', '.')) : NaN
  const model = motion(parse(values[0]), parse(values[1]), parse(values[2]))
  const blocked = Boolean(text?.trim() && !current && !saved)
  return <>
    <button type="button" className="btn btn-ghost" onClick={() => {
      setValues(current ? [current.origin, current.kmh, current.seconds].map(String) : ['50','72','15'])
      setDraft(saved)
      setDrafts({})
      setPercent(saved ? 0 : 50)
      dialog.current?.showModal()
    }}>{current ? 'Modifier le MRU' : saved ? 'Modifier le modèle' : 'Modèles pédagogiques'}</button>
    <dialog className="lesson-import" ref={dialog} aria-label="Modèles pédagogiques" style={{width:'min(780px, 92vw)'}}>
      <header><strong>Modèles pédagogiques</strong>
        <button className="btn" type="button" onClick={() => dialog.current?.close()}>Fermer</button>
      </header>
      <div style={{display:'flex',flexWrap:'wrap',gap:8}}>
        <button type="button" className="btn" aria-pressed={!draft} style={!draft?{background:'#11324c',color:'#fff'}:undefined} onClick={() => {
          if (draft) setDrafts({...drafts,[draft.format]:draft})
          setDraft(null)
          setPercent(50)
        }}>MRU</button>
        {formats.map(format => <button type="button" className="btn" key={format}
          aria-pressed={draft?.format === format} style={draft?.format===format?{background:'#11324c',color:'#fff'}:undefined}
          onClick={() => {
            if (draft?.format === format) return
            if (draft) setDrafts({...drafts,[draft.format]:draft})
            setDraft(drafts[format] ?? examples[format])
            setPercent(0)
          }}>{format}</button>)}
      </div>
      {draft ? <>
        <p>{hints[draft.format] ?? 'Adaptez cet exemple à votre matière. Le premier champ sert de titre à l’écran.'}</p>
        <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(240px,1fr))',gap:10}}>
          {fields[draft.format].map((label,i) => <label key={label}>{label}
            <textarea aria-label={label} rows={draft.format === 'Graphique' && i===3 ? 6 : 2} value={draft.lines[i]} maxLength={limit(draft.format,i)}
              onChange={event => {
                const lines = draft.lines.slice()
                lines[i] = event.currentTarget.value
                setDraft({...draft,lines})
              }}/>
          </label>)}
          <label>Durée totale (s)
            <input type="number" min={6} max={300} value={draft.seconds || ''}
              onChange={event => setDraft({...draft,seconds:Number(event.currentTarget.value),delay:draft.format === 'Question' ? draft.delay : 1})}/>
          </label>
          {draft.format === 'Question' && <label>Temps de réflexion (s)
            <input type="number" min={1} max={draft.seconds-3} value={draft.delay || ''}
              onChange={event => setDraft({...draft,delay:Number(event.currentTarget.value)})}/>
          </label>}
        </div>
        {validLesson(draft) ? <>
          <button type="button" className="btn" onClick={()=>setPortrait(!portrait)}>
            {portrait?'Aperçu paysage':'Aperçu portrait'}
          </button>
          <div style={{height:'min(38vh,340px)',background:'#091b30'}}>
            <LessonSlide lesson={draft} elapsed={draft.seconds*percent/100} portrait={portrait}/>
          </div>
          <label>Avancement de l’aperçu · {Math.round(draft.seconds*percent/10)/10} s
            <input type="range" min={0} max={100} value={percent}
              onChange={event => setPercent(event.currentTarget.valueAsNumber)}/>
          </label>
        </> : <p role="alert">{modelIssue(draft) || 'Complétez les champs. Choisissez de 6 à 300 secondes entières et laissez au moins 3 secondes pour la correction.'}</p>}
      </> : <>
      <p>Choisissez un exemple ou saisissez vos valeurs. Une vitesse négative inverse le sens du mouvement.</p>
      <div style={{display:'flex',flexWrap:'wrap',gap:8}}>
        {['Aller','Retour','Arrêt'].map((name,i) => <button key={name} type="button" className="btn"
          onClick={() => setValues([i===1?'350':'50',['72','-72','0'][i],'15'])}>{name}</button>)}
      </div>
      <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(145px,1fr))',gap:10}}>
        {['Départ (m)','Vitesse (km/h)','Durée (s)'].map((label,i) => <label key={label}>{label}
          <input value={values[i]} maxLength={10} onChange={event => {
            const next = values.slice()
            next[i] = event.currentTarget.value
            setValues(next)
          }}/>
        </label>)}
      </div>
      {model ? <>
        <div style={{height:'min(38vh,360px)'}}><MruBoard model={model} fraction={percent/100}/></div>
        <label>Instant de la simulation
          <input type="range" min={0} max={100} value={percent}
            onChange={event => setPercent(event.currentTarget.valueAsNumber)}/>
        </label>
      </> : <p role="alert">Départ entre −10 000 et 10 000 m, vitesse entre −360 et 360 km/h, durée de 1 à 300 s. Une décimale maximum.</p>}
      </>}
      {blocked ? <p role="alert">Cette scène contient du texte. Utilisez une nouvelle scène Texte pour le conserver.</p>
        : <p>Le modèle règle la durée de la scène et désactive la transition pour afficher chaque étape. Le titre et la narration sont conservés.</p>}
      <button className="btn btn-primary" type="button" disabled={blocked || (draft ? !validLesson(draft) : !model)} onClick={() => {
        if (blocked) return
        if (draft && validLesson(draft)) apply(encodeLesson(draft),draft.seconds*1000)
        else if (!draft && model) apply(encodeMotion(model), Math.round(model.seconds*1000))
        else return
        dialog.current?.close()
      }}>Appliquer le modèle</button>
    </dialog>
  </>
}
