import { useEffect, useRef, useState } from 'react'
import type { PictureAiStatus, PictureCandidate, PictureStyle } from '../../../../shared/types/pictures'
import { unwrapIpc } from '../../lib/ipc'
import { useEditorStore } from '../../stores/editor-store'
import { estimate } from '../documents/storyboard'
import '../editor/atelier.css'
import './pictures.css'

const styles: [PictureStyle, string][] = [['photo', 'Photo réaliste'], ['dessin', 'Dessin pédagogique'], ['laboratoire', 'Laboratoire'], ['histoire', 'Scène historique']]

export function PictureStudio({ refreshMedia }: { refreshMedia?: () => Promise<void> }): JSX.Element {
  const dialog = useRef<HTMLDialogElement>(null)
  const scenes = useEditorStore(s => s.scenes), selected = useEditorStore(s => s.selectedSceneId), projectId = useEditorStore(s => s.projectId)
  const [open, setOpen] = useState(false), [ai, setAi] = useState(false)
  const [after, setAfter] = useState('')
  const [query, setQuery] = useState(''), [prompt, setPrompt] = useState(''), [style, setStyle] = useState<PictureStyle>('photo')
  const [found, setFound] = useState<PictureCandidate[]>([]), [picked, pick] = useState<PictureCandidate>()
  const [title, setTitle] = useState(''), [voice, setVoice] = useState('')
  const [busy, setBusy] = useState(''), [message, setMessage] = useState('')
  const [status, setStatus] = useState<PictureAiStatus>(), [account, setAccount] = useState(''), [token, setToken] = useState(''), [remember, setRemember] = useState(true)
  const index = scenes.findIndex(s => s.id === after), target = scenes[index]

  useEffect(() => { if (open) void window.electronAPI?.picturesAiStatus().then(r => setStatus(unwrapIpc(r))).catch(() => undefined) }, [open])

  function aim(id: string): void {
    const scene = scenes.find(s => s.id === id)
    setAfter(id); setFound([]); pick(undefined); setMessage('')
    setQuery((scene?.titre ?? '').replace(/^(?:définition|exemple|introduction|observation|loi|principe)\s*[:–—-]?\s*/iu, '').slice(0, 120))
  }
  function start(): void { setOpen(true); aim(selected ?? scenes.at(-1)?.id ?? ''); dialog.current?.showModal() }
  function choose(item: PictureCandidate, name: string): void {
    const label = name.trim().slice(0, 80)
    pick(item); setTitle(label.charAt(0).toUpperCase() + label.slice(1)); setVoice(label ? 'Observons cette image : ' + label.charAt(0).toLowerCase() + label.slice(1) + '.' : '')
  }
  async function run(label: string, work: () => Promise<void>): Promise<void> {
    if (busy) return
    setBusy(label); setMessage('')
    try { await work() } catch (e) { setMessage(e instanceof Error ? e.message : 'Opération impossible.') } finally { setBusy('') }
  }
  const search = (): Promise<void> => run('Recherche sur Wikimedia Commons…', async () => {
    pick(undefined); setFound([])
    const list = unwrapIpc(await window.electronAPI!.picturesSearch(query))
    setFound(list)
    if (!list.length) setMessage('Aucune image libre trouvée. Essayez un seul mot, le mot anglais ou le nom latin.')
  })
  const create = (): Promise<void> => run('Création de l’image…', async () => {
    const image = unwrapIpc(await window.electronAPI!.picturesAiCreate({ prompt, style }))
    setFound(old => [image, ...old.filter(x => x.license === 'image IA')].slice(0, 12)); choose(image, target?.titre ?? '')
  })
  const connect = (clear = false): Promise<void> => run('Enregistrement…', async () => {
    setStatus(unwrapIpc(await window.electronAPI!.picturesAiKey(clear ? null : { account, token, remember: remember && status?.secure !== false }))); setToken('')
  })
  const add = (): Promise<void> => run('Ajout au montage…', async () => {
    const api = window.electronAPI
    if (!api || !projectId || !picked) return
    const media = unwrapIpc(await api.picturesSave({ projetId: projectId, id: picked.id }))
    const narrationTexte = voice.trim() || null
    const scene = unwrapIpc(await api.scenesCreate({ projetId: projectId, type: 'image', titre: title.trim() || null, texteAffiche: media.credit, narrationTexte, dureeMs: 1000 * Math.min(300, Math.max(6, estimate(voice, 130))) }))
    unwrapIpc(await api.mediaAssociate({ sceneId: scene.id, mediaId: media.mediaId, projetId: projectId }))
    const store = useEditorStore.getState()
    if (store.projectId !== projectId) return
    store.addScene(scene)
    store.setSceneMedia(scene.id, media.mediaId)
    const ids = store.scenes.map(s => s.id).filter(id => id !== scene.id), place = ids.indexOf(after)
    if (place >= 0 && place < ids.length - 1) { ids.splice(place + 1, 0, scene.id); useEditorStore.getState().reorderScenes(ids) }
    await refreshMedia?.()
    pick(undefined); setMessage('Image ajoutée après « ' + (target?.titre ?? 'la dernière scène') + ' ».')
  })

  return <>
    <button type="button" className="vt-open" onClick={start}>Images réelles et IA</button>
    <dialog ref={dialog} className="vt pictures" aria-label="Images du cours" onCancel={e => { if (busy) e.preventDefault() }} onClose={() => setOpen(false)}>{open && <>
      <header><div><small>IMAGES DU COURS</small><h2>Illustrer une scène</h2></div>
        <button type="button" disabled={!!busy} onClick={() => dialog.current?.close()}>Fermer</button></header>
      <div className="pictures-body">
        <main>
          <div className="pictures-tabs" role="group" aria-label="Origine de l’image">
            <button type="button" aria-pressed={!ai} onClick={() => { setAi(false); setFound([]); pick(undefined); setMessage('') }}>Images réelles et libres</button>
            <button type="button" aria-pressed={ai} onClick={() => { setAi(true); setFound([]); pick(undefined); setMessage(''); if (!prompt) setPrompt(query) }}>Créer par IA</button>
          </div>
          {!ai ? <form onSubmit={e => { e.preventDefault(); void search() }} className="pictures-search">
            <label>Que voulez-vous montrer ?<input type="search" maxLength={120} value={query} placeholder="Microscope, transformateur, mitose…" onChange={e => setQuery(e.target.value)} /></label>
            <button className="vt-primary" disabled={!!busy || query.trim().length < 2}>Chercher</button>
          </form> : status?.configured ? <form onSubmit={e => { e.preventDefault(); void create() }}>
            <label>Décrivez l’image<textarea rows={3} maxLength={600} value={prompt} placeholder="Une centrale hydroélectrique au bord d’un grand fleuve, vue du ciel" onChange={e => setPrompt(e.target.value)} /></label>
            <div className="pictures-search"><label>Style<select value={style} onChange={e => setStyle(e.target.value as PictureStyle)}>{styles.map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></label>
              <button className="vt-primary" disabled={!!busy || prompt.trim().length < 5}>Créer l’image</button></div>
            <p>L’IA invente l’image. Pour un schéma exact, un circuit ou une cellule, prenez « Visuels par matière » ou une image réelle.</p>
            <button type="button" className="pictures-link" disabled={!!busy} onClick={() => void connect(true)}>Retirer le compte Cloudflare</button>
          </form> : <form className="pictures-setup" onSubmit={e => { e.preventDefault(); void connect() }}>
            <p>Un compte Cloudflare gratuit suffit, sans carte bancaire. Le quota gratuit se renouvelle chaque jour.</p>
            <ol><li>Créez un compte sur dash.cloudflare.com.</li><li>Ouvrez « Workers AI », puis « Use REST API ».</li><li>Créez le jeton proposé, puis copiez ici l’identifiant de compte et le jeton.</li></ol>
            <label>Identifiant de compte<input autoComplete="off" spellCheck={false} maxLength={40} value={account} onChange={e => setAccount(e.target.value)} /></label>
            <label>Jeton Workers AI<input type="password" autoComplete="off" maxLength={220} value={token} onChange={e => setToken(e.target.value)} /></label>
            <label><input type="checkbox" checked={remember && status?.secure !== false} disabled={status?.secure === false} onChange={e => setRemember(e.target.checked)} /> Garder sur cet ordinateur, chiffré</label>
            <button className="vt-primary" disabled={!!busy || !account.trim() || !token.trim()}>Enregistrer</button>
          </form>}
          {busy && <p role="status" className="pictures-wait">{busy} <button type="button" onClick={() => void window.electronAPI?.picturesCancel()}>Arrêter</button></p>}
          {message && <p role="status">{message}</p>}
          <div className="pictures-grid">{found.map(item => <button type="button" key={item.id} aria-pressed={picked?.id === item.id} disabled={!!busy} onClick={() => choose(item, target?.titre ?? query)}>
            <img src={item.preview} alt="" /><span>{item.title}</span><small>{item.license}</small></button>)}</div>
        </main>
        <aside>
          <label>Placer après la scène<select value={after} disabled={!!busy} onChange={e => aim(e.target.value)}>{!scenes.length && <option value="">Première scène</option>}{scenes.map((s, i) => <option key={s.id} value={s.id}>{i + 1} · {s.titre ?? 'Sans titre'}</option>)}</select></label>
          <div className="pictures-walk"><button type="button" disabled={!!busy || index <= 0} onClick={() => aim(scenes[index - 1].id)}>Précédente</button><button type="button" disabled={!!busy || index < 0 || index >= scenes.length - 1} onClick={() => aim(scenes[index + 1].id)}>Suivante</button></div>
          {picked ? <>
            <img className="pictures-big" src={picked.preview} alt={picked.title} />
            <label>Titre à l’écran<input maxLength={80} value={title} onChange={e => setTitle(e.target.value)} /></label>
            <label>Ce que dit la voix<textarea rows={3} maxLength={2000} value={voice} onChange={e => setVoice(e.target.value)} /></label>
            <button type="button" className="vt-primary" disabled={!!busy} onClick={() => void add()}>Ajouter au montage</button>
            <p>{picked.credit}. Cette mention reste sous l’image.</p>
            {picked.shareAlike && <p>Licence « partage à l’identique » : si vous modifiez l’image elle-même, votre version garde la même licence.</p>}
          </> : <p>Choisissez une image. Seuls les mots de votre recherche sont envoyés sur Internet.</p>}
        </aside>
      </div>
    </>}</dialog>
  </>
}
