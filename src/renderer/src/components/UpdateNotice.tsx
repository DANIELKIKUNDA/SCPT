import { useEffect, useState } from 'react'
import { DownloadCloud } from 'lucide-react'
import type { UpdateState } from '../../../shared/types/update'
import { unwrapIpc } from '../lib/ipc'
import { saveEditor } from '../stores/save-editor'

export function useUpdate(): UpdateState | null {
  const [state, set] = useState<UpdateState | null>(null)
  useEffect(() => {
    const api = window.electronAPI
    if (!api?.updateGet) return
    void api.updateGet().then(r => set(unwrapIpc(r))).catch(() => undefined)
    return api.onUpdate(set)
  }, [])
  return state
}
/** Bandeau discret : rien ne s’affiche tant que la nouvelle version n’est pas prête. */
export function UpdateNotice(): JSX.Element | null {
  const state = useUpdate(), [error, setError] = useState(''), [later, setLater] = useState(''), [busy, setBusy] = useState(false)
  if (!state || (state.phase !== 'prete' && state.phase !== 'a-demander') || later === state.next) return null
  const ready = state.phase === 'prete'
  async function act(): Promise<void> {
    const api = window.electronAPI
    if (!api || busy) return
    setBusy(true); setError('')
    try {
      if (ready) { await saveEditor(); unwrapIpc(await api.updateInstall()) } else unwrapIpc(await api.updateDownload())
    } catch (e) { setError(e instanceof Error ? e.message : 'Mise à jour impossible.') } finally { setBusy(false) }
  }
  return <aside className="update-notice" role="status"><DownloadCloud size={18} aria-hidden="true" />
    <span>{error || (ready ? `Nouvelle version ${state.next} prête. SCPT se ferme puis se rouvre, vos projets restent.` : `Nouvelle version ${state.next} : ${state.megabytes} Mo à télécharger.`)}</span>
    <button type="button" className="update-go" disabled={busy} onClick={() => void act()}>{ready ? 'Mettre à jour' : 'Télécharger'}</button>
    <button type="button" onClick={() => setLater(state.next)}>Plus tard</button></aside>
}
export function UpdateSettings(): JSX.Element | null {
  const state = useUpdate(), [busy, setBusy] = useState(false)
  if (!state || state.phase === 'indisponible') return null
  const text = state.phase === 'recherche' ? 'Recherche en cours…' : state.phase === 'telechargement' ? `Version ${state.next} : téléchargement ${state.percent} % (${state.megabytes} Mo)` : state.phase === 'prete' ? `Version ${state.next} prête à installer.` : state.phase === 'a-demander' ? `Version ${state.next} disponible : ${state.megabytes} Mo.` : state.phase === 'erreur' ? state.message : 'SCPT est à jour.'
  return <div className="update-settings"><p role="status">Version {state.version} · {text}</p><button type="button" className="btn btn-sm" disabled={busy || state.phase === 'recherche' || state.phase === 'telechargement'} onClick={() => { setBusy(true); void window.electronAPI?.updateCheck().finally(() => setBusy(false)) }}>Rechercher une mise à jour</button></div>
}
