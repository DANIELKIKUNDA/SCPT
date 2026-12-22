import { useEffect, useRef, useState } from 'react'
import { VisuelSlide } from '../../../../remotion/scenes/VisuelSlide'
import { catalogue, decodeVisuel, encodeVisuel, model, progressAt, visuelIssue, visuelNarration, type Visuel, type VisuelKind } from '../../../../remotion/scenes/visuel'
import { unwrapIpc } from '../../lib/ipc'
import { useEditorStore } from '../../stores/editor-store'
import { estimate } from '../documents/storyboard'
import './atelier.css'
import '../pictures/pictures.css'

const domains = [...new Set(catalogue.map(c => c.domain))]

/** Schémas exacts dessinés à partir du texte de l’enseignant : le texte est la seule source des valeurs. */
export function VisuelGallery({ reduced = false }: { reduced?: boolean }): JSX.Element {
  const dialog = useRef<HTMLDialogElement>(null)
  const current = useEditorStore(s => s.scenes.find(x => x.id === s.selectedSceneId)), projectId = useEditorStore(s => s.projectId)
  const existing = current?.type === 'texte' ? decodeVisuel(current.texteAffiche) : null
  const [open, setOpen] = useState(false), [kind, setKind] = useState<VisuelKind>('courbe'), [name, setName] = useState(0), [source, setSource] = useState(catalogue[0].sample)
  const [voice, setVoice] = useState(''), [custom, setCustom] = useState(false), [p, seek] = useState(.95), [playing, play] = useState(false), [portrait, rotate] = useState(false)
  const [filter, setFilter] = useState(''), [busy, setBusy] = useState(false), [error, setError] = useState('')
  const issue = visuelIssue(kind, source), brand = (localStorage.getItem('scpt:signature') ?? '').slice(0, 22) || undefined
  const visuel: Visuel = { kind, source, ...(brand ? { brand } : {}) }
  const steps = issue ? [] : model(kind, source).steps, marks = issue ? [] : progressAt(visuel, p).marks
  const seconds = Math.min(300, Math.max(8, estimate(voice, 130)))

  useEffect(() => {
    if (!playing) return
    const from = performance.now(), base = p
    const timer = setInterval(() => { const next = base + (performance.now() - from) / (1000 * seconds); if (next >= 1) play(false); seek(Math.min(1, next)) }, 50)
    return () => clearInterval(timer)
  }, [playing, seconds]) // eslint-disable-line react-hooks/exhaustive-deps

  function load(k: VisuelKind, text: string, i: number, said?: string | null): void {
    play(false); setKind(k); setName(i); setSource(text); seek(.95); setError('')
    const auto = visuelIssue(k, text) ? '' : visuelNarration({ kind: k, source: text })
    setVoice(said ?? auto); setCustom(!!said && said !== auto)
  }
  function start(): void {
    setFilter('')
    if (existing) load(existing.kind, existing.source, Math.max(0, catalogue.findIndex(c => c.kind === existing.kind)), current?.narrationTexte)
    else load(catalogue[0].kind, catalogue[0].sample, 0)
    setOpen(true); dialog.current?.showModal()
  }
  function write(text: string): void {
    play(false); setSource(text)
    if (!custom && !visuelIssue(kind, text)) setVoice(visuelNarration({ kind, source: text }))
  }
  async function save(edit: boolean): Promise<void> {
    const api = window.electronAPI
    if (!api || !projectId || busy || issue) return
    play(false); setBusy(true); setError('')
    try {
      const patch = { titre: model(kind, source).title.slice(0, 80), texteAffiche: encodeVisuel(visuel), narrationTexte: voice.trim() || null, dureeMs: Math.round(seconds * 1000) }
      if (edit && current) useEditorStore.getState().updateScene(current.id, patch)
      else {
        const scene = unwrapIpc(await api.scenesCreate({ projetId: projectId, type: 'texte', ...patch })), store = useEditorStore.getState()
        store.addScene(scene)
        store.updateScene(scene.id, { transition: { type: 'none', durationMs: 0 } })
      }
      dialog.current?.close()
    } catch (e) { setError(e instanceof Error ? e.message : 'Ajout impossible.') } finally { setBusy(false) }
  }

  return <>
    <button type="button" className="vt-open" onClick={start}>Visuels par matière</button>
    <dialog ref={dialog} className="vt" aria-label="Visuels par matière" onCancel={e => { if (busy) e.preventDefault() }} onClose={() => { play(false); setOpen(false) }}>{open && <>
      <header><div><small>SCHÉMAS EXACTS</small><h2>Visuels par matière</h2></div><button type="button" disabled={busy} onClick={() => dialog.current?.close()}>Fermer</button></header>
      <div className="vt-body">
        <nav aria-label="Modèles">
          <select aria-label="Filtrer par matière" className="vt-family" value={filter} onChange={e => setFilter(e.target.value)}><option value="">Toutes les matières</option>{domains.map(d => <option key={d}>{d}</option>)}</select>
          {catalogue.map((c, i) => !filter || filter === c.domain ? <button type="button" key={c.name} aria-pressed={i === name} onClick={() => {
            if (custom && !window.confirm('Remplacer votre texte par cet exemple ?')) return
            load(c.kind, c.sample, i)
          }}><small>{c.domain}</small>{c.name}</button> : null)}
        </nav>
        <main>
          <div className="vt-stage gallery-stage">{issue ? <p role="alert">{issue}</p> : <VisuelSlide visuel={visuel} p={p} portrait={portrait} reduced={reduced} />}</div>
          <input type="range" aria-label="Position dans le schéma" min={0} max={1000} value={Math.round(p * 1000)} onChange={e => { play(false); seek(+e.target.value / 1000) }} />
          <div className="vt-line"><button type="button" disabled={!!issue} onClick={() => { if (!playing && p >= .95) seek(0); play(!playing) }}>{playing ? 'Pause' : 'Lire'}</button>
            <button type="button" aria-pressed={portrait} onClick={() => rotate(!portrait)}>Portrait</button><span>{steps.length} étapes · {seconds} s</span></div>
          <div className="vt-cues" aria-label="Étapes du schéma">{steps.map((s, i) => <button type="button" key={i} title={s.say} aria-pressed={p >= marks[i] && (p < marks[i + 1] || i === steps.length - 1)} onClick={() => { play(false); seek(marks[i] + (marks[i + 1] - marks[i]) * .95) }}>{i + 1} · {s.label}</button>)}</div>
        </main>
        <aside>
          <label>Vos données<textarea rows={9} spellCheck={false} className="vt-code" style={{ whiteSpace: 'pre-wrap' }} maxLength={4000} value={source} onChange={e => write(e.target.value)} /></label>
          <p>Gardez la forme de l’exemple et mettez vos valeurs.</p>
          <label>Ce que dit la voix, une ligne par étape<textarea rows={8} maxLength={8000} value={voice} onChange={e => { setVoice(e.target.value); setCustom(true) }} /></label>
          {custom && !issue && <button type="button" onClick={() => { setVoice(visuelNarration({ kind, source })); setCustom(false) }}>Reprendre les explications du modèle</button>}
        </aside>
      </div>
      <footer>{error && <span role="alert">{error}</span>}
        {existing && <button type="button" disabled={busy || !!issue} onClick={() => void save(true)}>Modifier cette scène</button>}
        <button type="button" className="vt-primary" disabled={busy || !!issue} onClick={() => void save(false)}>Ajouter une scène</button></footer>
    </>}</dialog>
  </>
}
