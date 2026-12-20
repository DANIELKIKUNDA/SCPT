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
  const parse = (s: string) => /^-?\d+(?:[.,]\d)?$/u.test(s.trim()) ? Number(s.replace(',', '.')) : NaN
  const model = motion(parse(values[0]), parse(values[1]), parse(values[2]))
  const blocked = Boolean(text?.trim() && !current)
  return <>
    <button type="button" className="btn btn-ghost" onClick={() => {
      setValues(current ? [current.origin, current.kmh, current.seconds].map(String) : ['50','72','15'])
      setPercent(50)
      dialog.current?.showModal()
    }}>{current ? 'Modifier le MRU' : 'Modèles pédagogiques'}</button>
    <dialog className="lesson-import" ref={dialog} aria-label="Modèle MRU" style={{width:'min(780px, 92vw)'}}>
      <header><strong>MRU · Voiture et graphique</strong>
        <button className="btn" type="button" onClick={() => dialog.current?.close()}>Fermer</button>
      </header>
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
      {blocked ? <p role="alert">Cette scène contient du texte. Utilisez une nouvelle scène Texte pour le conserver.</p>
        : <p>Le modèle règle la durée de la scène et désactive la transition pour montrer les deux extrémités du trajet. Le titre et la narration sont conservés.</p>}
      <button className="btn btn-primary" type="button" disabled={blocked || !model} onClick={() => {
        if (!model || blocked) return
        apply(encodeMotion(model), Math.round(model.seconds*1000))
        dialog.current?.close()
      }}>Appliquer le modèle</button>
    </dialog>
  </>
}
