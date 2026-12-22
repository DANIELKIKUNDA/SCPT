import { useRef, useState } from 'react'
import { ArrowRight, ClipboardCheck, FileText, RefreshCw, X } from 'lucide-react'
import type { ProjectDto } from '../../../../shared/types/electron-api'
import { humanChecks, type HumanCheckId, type QualityFinding, type QualityLevel, type QualityRecord, type QualityReview } from '../../../../shared/types/quality'
import { unwrapIpc } from '../../lib/ipc'
import { useEditorStore } from '../../stores/editor-store'
import { saveEditor } from '../../stores/save-editor'
import type { Destination } from '../editor/production'
import { fingerprint, inspect } from './quality'
import './quality.css'

type Checked = Pick<QualityReview, 'fingerprint' | 'scenes' | 'durationMs' | 'findings'>
const groups: [QualityLevel, string][] = [['bloquant', 'À corriger'], ['verifier', 'À vérifier'], ['conseil', 'Conseils']]

export function QualityReviewDialog({ project, go }: { project: ProjectDto; go: (target: Destination) => void }): JSX.Element {
  const dialog = useRef<HTMLDialogElement>(null)
  const sequence = useRef(0)
  const [checked, setChecked] = useState<Checked | null>(null)
  const [record, setRecord] = useState<QualityRecord | null>(null)
  const [confirmed, setConfirmed] = useState<HumanCheckId[]>([])
  const [reviewer, setReviewer] = useState('')
  const [notes, setNotes] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  async function analyse(): Promise<Checked> {
    const api = window.electronAPI
    if (!api) throw new Error('Studio indisponible')
    // Le contrôle porte sur le contenu enregistré, celui qui servira au rendu.
    await saveEditor()
    const input = { projectId: project.id, langue: project.langueSource }
    const [scenes, media, voice, subtitles] = await Promise.all([
      api.scenesLoadSequence(project.id), api.mediaList(project.id), api.narrationGet(input), api.subtitlesGet(input)])
    const content = { scenes: unwrapIpc(scenes), media: unwrapIpc(media), voice: unwrapIpc(voice), subtitles: unwrapIpc(subtitles) }
    return { fingerprint: fingerprint(content), scenes: content.scenes.length,
      durationMs: content.scenes.reduce((sum, scene) => sum + scene.dureeMs, 0), findings: inspect(content) }
  }

  async function refresh(): Promise<void> {
    const token = ++sequence.current
    setChecked(null); setError(''); setMessage('')
    try {
      const result = await analyse()
      const saved = unwrapIpc(await window.electronAPI!.qualityGet(project.id))
      if (sequence.current !== token) return
      const current = saved?.fingerprint === result.fingerprint
      setChecked(result); setRecord(saved)
      // Une modification du cours annule les confirmations : elles portaient sur l’ancien contenu.
      setConfirmed(current ? saved.confirmed : [])
      if (saved) { setReviewer(saved.reviewer); setNotes(saved.notes) }
    } catch (e) {
      if (sequence.current === token) setError(e instanceof Error ? e.message : 'Contrôle impossible')
    }
  }

  async function run(action: (review: QualityReview) => Promise<void>): Promise<void> {
    if (!checked) return
    setBusy(true); setError(''); setMessage('')
    try {
      await action({ ...checked, confirmed, reviewer: reviewer.trim(), notes: notes.trim() })
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Opération impossible')
    } finally { setBusy(false) }
  }
  const validate = (): Promise<void> => run(async review => {
    const latest = await analyse()
    if (latest.fingerprint !== review.fingerprint) { await refresh(); setError('Le cours a changé pendant la relecture. Relisez les constats.'); return }
    setRecord(unwrapIpc(await window.electronAPI!.qualityValidate({ projectId: project.id, review })))
    setMessage('Cours validé. Toute modification demandera une nouvelle relecture.')
  })
  const report = (): Promise<void> => run(async review => {
    const { saved } = unwrapIpc(await window.electronAPI!.qualityReport({ projectId: project.id, review }))
    setMessage(saved ? 'Rapport enregistré.' : 'Enregistrement annulé.')
  })

  function open(item: QualityFinding): void {
    dialog.current?.close()
    if (item.sceneId) useEditorStore.getState().selectScene(item.sceneId)
    go(item.target)
  }

  const blocked = checked?.findings.some(item => item.level === 'bloquant') ?? false
  const valid = !!checked && record?.fingerprint === checked.fingerprint
  const status = valid ? `Validé par ${record.reviewer} le ${new Date(record.validatedAt).toLocaleDateString('fr-FR')}`
    : record ? 'Le cours a changé depuis la dernière validation.' : 'Ce cours n’est pas encore validé.'

  return <>
    <button className="quality-open" onClick={() => { dialog.current?.showModal(); void refresh() }}><ClipboardCheck size={16} /> Contrôle qualité</button>
    <dialog className="route quality" ref={dialog} aria-label="Contrôle qualité">
      <header><div><h2>Contrôle qualité</h2><span>{checked ? status : project.titre}</span></div>
        <button aria-label="Fermer le contrôle qualité" onClick={() => dialog.current?.close()}><X size={18} /></button></header>
      {error && <p className="quality-error" role="alert">{error}</p>}
      {message && <p role="status">{message}</p>}
      {!checked ? !error && <p role="status">Vérification du cours…</p> : <div className="quality-body">
        {!checked.findings.length && <p>Aucun défaut détecté par les contrôles automatiques. Votre relecture reste nécessaire.</p>}
        {groups.map(([level, title]) => {
          const items = checked.findings.filter(item => item.level === level)
          return items.length > 0 && <section key={level} aria-label={title}><h3>{title} ({items.length})</h3>
            <ul>{items.map((item, i) => <li key={i} className={'quality-' + level}><div><strong>{item.scene ? `Scène ${item.scene} · ` : ''}{item.title}</strong><small>{item.detail}</small></div>
              <button aria-label={`Ouvrir : ${item.title}${item.scene ? ', scène ' + item.scene : ''}`} onClick={() => open(item)}>Ouvrir <ArrowRight size={14} /></button></li>)}</ul></section>
        })}
        {checked.scenes > 0 && <section aria-label="Votre relecture"><h3>Votre relecture</h3>
          {humanChecks.map(([id, text]) => <label key={id} className="quality-check"><input type="checkbox" disabled={busy || valid} checked={confirmed.includes(id)}
            onChange={event => { const on = event.target.checked; setConfirmed(old => on ? [...old, id] : old.filter(x => x !== id)) }} /> {text}</label>)}
          <label className="quality-field">Relecteur<input value={reviewer} maxLength={80} disabled={busy || valid} onChange={event => setReviewer(event.target.value)} /></label>
          <label className="quality-field">Remarques (facultatif)<textarea rows={3} value={notes} maxLength={2000} disabled={busy || valid} onChange={event => setNotes(event.target.value)} /></label>
          {blocked && <p>Corrigez les points « À corriger » avant de valider.</p>}
        </section>}
      </div>}
      <footer><div className="quality-actions"><button disabled={busy} onClick={() => void refresh()}><RefreshCw size={14} /> Relancer</button>
        <button disabled={busy || !checked} onClick={() => void report()}><FileText size={14} /> Enregistrer le rapport</button></div>
        <button disabled={busy || valid || blocked || !checked?.scenes || confirmed.length < humanChecks.length || !reviewer.trim()} onClick={() => void validate()}>{valid ? 'Cours validé' : 'Valider le cours'}</button></footer>
    </dialog>
  </>
}
