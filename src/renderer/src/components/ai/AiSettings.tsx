import { useRef, useState } from 'react'
import type { AiProvider, AiStatus, AiAnswer } from '../../../../shared/types/ai'
import { unwrapIpc } from '../../lib/ipc'

export function AiSettings(): JSX.Element {
  const dialog = useRef<HTMLDialogElement>(null)
  const [status, setStatus] = useState<AiStatus | null>(null)
  const [provider, setProvider] = useState<AiProvider>('gemini')
  const [model, setModel] = useState('')
  const [key, setKey] = useState('')
  const [remember, setRemember] = useState(false)
  const [prompt, setPrompt] = useState('Explique le mouvement rectiligne uniforme en deux phrases.')
  const [answer, setAnswer] = useState<AiAnswer | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const api = window.electronAPI
  async function refresh(): Promise<void> {
    if (!api?.aiStatus) return
    try { setStatus(unwrapIpc(await api.aiStatus())) } catch { setError('État IA indisponible.') }
  }
  async function save(): Promise<void> {
    if (!api?.aiSetKey) return
    setError('')
    try { setStatus(unwrapIpc(await api.aiSetKey({ key, remember }))) }
    catch (err) { setError(err instanceof Error ? err.message : 'Impossible de configurer la clé.') }
    finally { setKey('') }
  }
  async function clear(): Promise<void> {
    if (!api?.aiClearKey) return
    setError('')
    try { setStatus(unwrapIpc(await api.aiClearKey())) }
    catch (err) { setError(err instanceof Error ? err.message : 'Impossible de supprimer la clé.') }
  }
  async function test(): Promise<void> {
    if (!api?.aiTest || busy) return
    setBusy(true)
    setAnswer(null)
    setError('')
    try { setAnswer(unwrapIpc(await api.aiTest({ provider, model, prompt }))) }
    catch (err) { setError(err instanceof Error ? err.message : 'Test indisponible.') }
    finally { setBusy(false); await refresh() }
  }
  return <div className="setting-group">
    <span>INTELLIGENCE ARTIFICIELLE · V2 EN DÉVELOPPEMENT</span>
    <button type="button" className="btn btn-secondary" disabled={!api?.aiStatus} onClick={() => { dialog.current?.showModal(); void refresh() }}>Configurer et tester un moteur IA</button>
    <small>Le studio manuel reste utilisable sans IA.</small>
    <dialog ref={dialog} className="ai-settings-dialog" onClose={() => { setKey(''); setAnswer(null); setError(''); if (busy) void api?.aiCancel?.().catch(() => undefined) }}>
      <h2>Socle IA hybride</h2>
      <p>Test technique facultatif. Aucun projet ni document chargé n'est envoyé automatiquement.</p>
      {status && <p role="status">RAM : {(status.totalRamMiB / 1024).toFixed(1)} Go · disponible : {(status.availableRamMiB / 1024).toFixed(1)} Go · {status.logicalCpus} cœurs logiques · {status.requestsRemaining} tests restants dans la session. Ces mesures ne garantissent pas la compatibilité d'un modèle.</p>}
      <label htmlFor="ai-provider">Moteur</label>
      <select id="ai-provider" value={provider} disabled={busy} onChange={(e) => { setProvider(e.target.value as AiProvider); setModel(''); setAnswer(null); setError('') }}>
        <option value="gemini">Gemini — Internet, clé personnelle</option>
        <option value="local">Moteur local compatible OpenAI — 127.0.0.1:8080</option>
      </select>
      {provider === 'gemini' ? <>
        <p>Les quotas et coûts dépendent de Google. Vérifiez les conditions de votre compte avant toute demande. Ne saisissez pas de clé de tiers.</p>
        <label htmlFor="ai-key">Clé API Gemini {status?.keyConfigured ? '— configurée' : '— non configurée'}</label>
        <input id="ai-key" type="password" autoComplete="off" maxLength={512} value={key} disabled={busy} onChange={(e) => setKey(e.target.value)} />
        <label><input type="checkbox" checked={remember} disabled={!status?.secureStorage || busy} onChange={(e) => setRemember(e.target.checked)} /> Mémoriser dans le coffre sécurisé du système</label>
        <div className="ai-actions"><button type="button" disabled={!key.trim() || busy} onClick={() => void save()}>Enregistrer</button><button type="button" disabled={busy} onClick={() => void clear()}>Supprimer la clé</button></div>
        <small>Sans mémorisation, la clé est effacée à la fermeture de SCPT.</small>
      </> : <p>Un serveur de modèle compatible doit être lancé séparément sur cette machine, à l'adresse indiquée. Aucun téléchargement ni démarrage automatique. Le service local doit être configuré pour produire du JSON.</p>}
      <label htmlFor="ai-model">Identifiant du modèle (tel que fourni par votre moteur)</label>
      <input id="ai-model" value={model} maxLength={128} disabled={busy} placeholder="Ex. gemini-2.5-flash" onChange={(e) => setModel(e.target.value)} />
      <label htmlFor="ai-prompt">Question de test (ne pas saisir de données confidentielles)</label>
      <textarea id="ai-prompt" rows={3} maxLength={2000} value={prompt} disabled={busy} onChange={(e) => setPrompt(e.target.value)} />
      <div className="ai-actions">
        <button type="button" disabled={busy || !model.trim() || !prompt.trim() || (provider === 'gemini' && !status?.keyConfigured) || status?.requestsRemaining === 0} onClick={() => void test()}>{busy ? 'Test en cours…' : 'Tester avec consentement'}</button>
        {busy && <button type="button" onClick={() => void api?.aiCancel?.().catch(() => undefined)}>Annuler</button>}
        <button type="button" onClick={() => dialog.current?.close()}>Fermer</button>
      </div>
      {error && <p role="alert">{error}</p>}
      {answer && <div className="ai-answer"><strong>Réponse du moteur : {answer.model}</strong><p>{answer.answer}</p><small>Réponse générée par IA, à vérifier. Ne modifie aucun projet.</small></div>}
    </dialog>
  </div>
}
