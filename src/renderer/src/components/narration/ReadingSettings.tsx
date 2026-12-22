import { useEffect, useRef, useState } from 'react'
import { BookA, Plus, Trash2, X } from 'lucide-react'
import { defaultSpeech, speak, type SpeechEntry, type SpeechSettings } from '../../../../shared/speech'
import { unwrapIpc } from '../../lib/ipc'
import './reading.css'

const example = '72 + 8 = 80 ; 3,5 ; x² ; 3/4 ; √16 ; log₅(32)'

export function ReadingSettings({ text, disabled }: { text: string; disabled: boolean }): JSX.Element {
  const dialog = useRef<HTMLDialogElement>(null)
  const [saved, setSaved] = useState<SpeechSettings>(defaultSpeech)
  const [draft, setDraft] = useState<SpeechSettings>(defaultSpeech)
  const [trial, setTrial] = useState(example)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    void (async () => {
      try {
        const answer = await window.electronAPI?.preferencesGet('speech')
        if (active && answer?.ok && answer.data.value) setSaved(answer.data.value as SpeechSettings)
      } catch { /* Les réglages par défaut restent utilisables. */ }
    })()
    return () => { active = false }
  }, [])

  const complete = draft.dictionary.filter(entry => entry.write.trim() || entry.say.trim())
  const invalid = complete.some(entry => !entry.write.trim() || !entry.say.trim())
  const change = (index: number, patch: Partial<SpeechEntry>): void =>
    setDraft(old => ({ ...old, dictionary: old.dictionary.map((entry, i) => i === index ? { ...entry, ...patch } : entry) }))

  async function save(): Promise<void> {
    const next = { ...draft, dictionary: complete.map(entry => ({ write: entry.write.trim(), say: entry.say.trim() })) }
    try {
      unwrapIpc(await window.electronAPI!.preferencesSet({ speech: next }))
      setSaved(next); dialog.current?.close()
    } catch (e) { setError(e instanceof Error ? e.message : 'Enregistrement impossible') }
  }

  const spoken = speak(text, saved)
  return <div className="reading">
    <button className="btn btn-sm" disabled={disabled} onClick={() => { setDraft(saved); setError(''); dialog.current?.showModal() }}><BookA size={14} /> Ma façon de lire</button>
    {saved.enabled && !!text.trim() && spoken !== text && <details><summary>Voir le texte que la voix dira</summary><p className="reading-text">{spoken}</p></details>}
    <dialog ref={dialog} className="route reading-dialog" aria-label="Ma façon de lire">
      <header><div><h2>Ma façon de lire</h2><span>Valable pour tous vos cours. Le texte affiché ne change pas.</span></div>
        <button aria-label="Fermer sans enregistrer" onClick={() => dialog.current?.close()}><X size={18} /></button></header>
      <div className="reading-body">
        <label className="reading-check"><input type="checkbox" checked={draft.enabled} onChange={e => setDraft({ ...draft, enabled: e.target.checked })} /> Lire les nombres et les formules en toutes lettres</label>
        <div className="reading-grid">
          <label>70 et 90<select disabled={!draft.enabled} value={draft.tens} onChange={e => setDraft({ ...draft, tens: e.target.value as SpeechSettings['tens'] })}>
            <option value="septante">septante, nonante</option><option value="soixante-dix">soixante-dix, quatre-vingt-dix</option></select></label>
          <label>Fraction 3/4<select disabled={!draft.enabled} value={draft.fractions} onChange={e => setDraft({ ...draft, fractions: e.target.value as SpeechSettings['fractions'] })}>
            <option value="sur">trois sur quatre</option><option value="quarts">trois quarts</option></select></label>
        </div>
        <h3>Mon dictionnaire</h3>
        <p>Écrivez un mot, un sigle ou un symbole, puis ce que la voix doit dire.</p>
        {draft.dictionary.map((entry, i) => <div className="reading-row" key={i}>
          <input aria-label={'Texte écrit ' + (i + 1)} placeholder="MRU" maxLength={60} value={entry.write} disabled={!draft.enabled} onChange={e => change(i, { write: e.target.value })} />
          <input aria-label={'Lecture ' + (i + 1)} placeholder="mouvement rectiligne uniforme" maxLength={200} value={entry.say} disabled={!draft.enabled} onChange={e => change(i, { say: e.target.value })} />
          <button aria-label={'Supprimer la ligne ' + (i + 1)} onClick={() => setDraft(old => ({ ...old, dictionary: old.dictionary.filter((_, k) => k !== i) }))}><Trash2 size={15} /></button>
        </div>)}
        <button disabled={!draft.enabled || draft.dictionary.length >= 300} onClick={() => setDraft(old => ({ ...old, dictionary: [...old.dictionary, { write: '', say: '' }] }))}><Plus size={14} /> Ajouter un mot</button>
        <h3>Essayer</h3>
        <input aria-label="Texte à essayer" value={trial} maxLength={400} onChange={e => setTrial(e.target.value)} />
        <p className="reading-text" aria-live="polite">{speak(trial, { ...draft, dictionary: complete })}</p>
        {invalid && <p role="status">Remplissez les deux cases de chaque ligne.</p>}
        {error && <p role="alert">{error}</p>}
      </div>
      <footer><button onClick={() => dialog.current?.close()}>Annuler</button><button disabled={invalid} onClick={() => void save()}>Enregistrer</button></footer>
    </dialog>
  </div>
}
