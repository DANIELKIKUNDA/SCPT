import { estimateAiCost } from '../../../../shared/types/ai-cost'
import { AI_PROVIDERS, isLocalProvider, isModelAllowed } from '../../../../shared/types/ai-providers'
import { AI_PROFILES, type AiProfile } from '../../../../shared/types/ai-policy'
import { useRef, useState } from 'react'
import type { AiProvider, AiStatus, AiAnswer, AiLoadedModel } from '../../../../shared/types/ai'
import { unwrapIpc } from '../../lib/ipc'

export function AiSettings(): JSX.Element {
  const dialog = useRef<HTMLDialogElement>(null)
  const [status, setStatus] = useState<AiStatus | null>(null)
  const [provider, setProvider] = useState<AiProvider>('gemini')
  const [model, setModel] = useState('')
  const [profile, setProfile] = useState<AiProfile>('eco')
  const [models, setModels] = useState<string[]>([])
  const [discovery, setDiscovery] = useState(false)
  const [loaded, setLoaded] = useState<AiLoadedModel[] | null>(null)
  const [notice, setNotice] = useState('')
  const [manifestDigest, setManifestDigest] = useState('')
  const [installingUi, setInstallingUi] = useState(false)
  const [inputRate, setInputRate] = useState('')
  const [outputRate, setOutputRate] = useState('')
  const [key, setKey] = useState('')
  const [remember, setRemember] = useState(false)
  const [prompt, setPrompt] = useState('Explique le mouvement rectiligne uniforme en deux phrases.')
  const [answer, setAnswer] = useState<AiAnswer | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const api = window.electronAPI
  async function open(): Promise<void> {
    if (dialog.current?.open) return
    if (api?.aiPrefsGet) {
      try { const p = unwrapIpc(await api.aiPrefsGet()); setProvider(p.provider); setModel(p.model); setProfile(p.profile); setLoaded(null); setModels([]) }
      catch { setError('Préférences IA indisponibles.') }
    }
    if (dialog.current && !dialog.current.open) dialog.current.showModal()
    await refresh()
  }
  async function savePreferences(): Promise<void> {
    if (!api?.aiPrefsSave || busy || discovery) return
    setError(''); setNotice('')
    try { unwrapIpc(await api.aiPrefsSave({ provider, model, profile })); setNotice('Préférences enregistrées, sans clé ni question.') }
    catch (err) { setError(err instanceof Error ? err.message : 'Enregistrement indisponible.') }
  }
  async function refresh(): Promise<void> {
    if (!api?.aiStatus) return
    try { setStatus(unwrapIpc(await api.aiStatus())) } catch { setError('État IA indisponible.') }
  }
  async function save(): Promise<void> {
    if (!api?.aiSetKey || isLocalProvider(provider)) return
    setError('')
    try { setStatus(unwrapIpc(await api.aiSetKey({ key, remember, provider }))) }
    catch (err) { setError(err instanceof Error ? err.message : 'Impossible de configurer la clé.') }
    finally { setKey('') }
  }
  async function clear(): Promise<void> {
    if (!api?.aiClearKey || isLocalProvider(provider)) return
    setError('')
    try { setStatus(unwrapIpc(await api.aiClearKey(provider))) }
    catch (err) { setError(err instanceof Error ? err.message : 'Impossible de supprimer la clé.') }
  }
  async function discover(): Promise<void> {
    if (!api?.aiLocalModels || busy || discovery || !isLocalProvider(provider)) return
    setDiscovery(true); setError(''); setModels([])
    try {
      const result = unwrapIpc(await api.aiLocalModels(provider))
      setModels(result.models)
      if (!result.models.length) setError('Aucun modèle disponible dans le serveur local.')
    } catch (err) { setError(err instanceof Error ? err.message : 'Serveur local indisponible.') }
    finally { setDiscovery(false); await refresh() }
  }
  async function inspectLoaded(): Promise<void> {
    if (!api?.aiOllamaLoaded || provider !== 'ollama' || busy || discovery) return
    setDiscovery(true); setLoaded(null); setError(''); setNotice('')
    try { setLoaded(unwrapIpc(await api.aiOllamaLoaded())) }
    catch (err) { setError(err instanceof Error ? err.message : 'Impossible de lire les modèles chargés.') }
    finally { setDiscovery(false); await refresh() }
  }
  async function release(name: string): Promise<void> {
    if (!api?.aiOllamaRelease || provider !== 'ollama' || busy || discovery) return
    setDiscovery(true); setError(''); setNotice('')
    try { unwrapIpc(await api.aiOllamaRelease(name)); setLoaded(null); setNotice('Déchargement confirmé. Actualisez les modèles chargés pour voir la mémoire utilisée.') }
    catch (err) { setError(err instanceof Error ? err.message : 'Déchargement non confirmé.') }
    finally { setDiscovery(false); await refresh() }
  }
  async function install(): Promise<void> {
    if (!api?.aiOllamaInstall || provider !== 'ollama' || busy || discovery) return
    setBusy(true); setInstallingUi(true); setError(''); setNotice('')
    try {
      const result = unwrapIpc(await api.aiOllamaInstall({ model, digest: manifestDigest }))
      setNotice(result.alreadyInstalled ? 'Modèle déjà présent : empreinte du manifeste conforme.' : 'Téléchargement terminé : empreinte du manifeste conforme.')
      setManifestDigest('')
    } catch (err) { setError(err instanceof Error ? err.message : 'Téléchargement non vérifié.') }
    finally { setBusy(false); setInstallingUi(false); await refresh() }
  }
  async function test(): Promise<void> {
    if (!api?.aiTest || busy || discovery) return
    setBusy(true)
    setAnswer(null)
    setError('')
    try { setAnswer(unwrapIpc(await api.aiTest({ provider, model, prompt, profile }))) }
    catch (err) { setError(err instanceof Error ? err.message : 'Test indisponible.') }
    finally { setBusy(false); await refresh() }
  }
  const cost = answer?.usage && !isLocalProvider(answer.provider) ? estimateAiCost(answer.usage, inputRate, outputRate) : null
  const limits = AI_PROFILES[profile]
  const configured = !isLocalProvider(provider) && (status?.providerKeys?.[provider]?.configured ?? (provider === 'gemini' && status?.keyConfigured))
  const insufficientRam = isLocalProvider(provider) && status != null && status.availableRamMiB < limits.minFreeRamMiB
  const insufficientBudget = status?.outputTokensRemaining != null && status.outputTokensRemaining < limits.maxOutputTokens
  const daily = status?.dailyRemoteBudget
  const insufficientDaily = !isLocalProvider(provider) && daily != null && (!daily.available || daily.attemptsRemaining === 0 || daily.outputTokensRemaining < limits.maxOutputTokens)
  return <div className="setting-group">
    <span>INTELLIGENCE ARTIFICIELLE · V2 EN DÉVELOPPEMENT</span>
    <button type="button" className="btn btn-secondary" disabled={!api?.aiStatus} onClick={() => void open()}>Configurer et tester un moteur IA</button>
    <small>Le studio manuel reste utilisable sans IA.</small>
    <dialog ref={dialog} className="ai-settings-dialog" onClose={() => { setKey(''); setAnswer(null); setError(''); if (busy) void api?.aiCancel?.().catch(() => undefined) }}>
      <h2>Socle IA hybride</h2>
      <p>Test technique facultatif. Aucun projet ni document chargé n'est envoyé automatiquement.</p>
      {status && <p role="status">RAM : {(status.totalRamMiB / 1024).toFixed(1)} Go · disponible : {(status.availableRamMiB / 1024).toFixed(1)} Go · {status.logicalCpus} cœurs logiques · {status.architecture ?? 'architecture inconnue'} · {status.availableDiskMiB != null ? (status.availableDiskMiB / 1024).toFixed(1) + ' Gio libres sur le volume des données · ' : ''} {status.requestsRemaining} tests restants dans la session. Ces mesures ne garantissent pas la compatibilité d'un modèle.</p>}
      {status?.outputTokensRemaining != null && <p role="status">Budget de session : {status.outputTokensRemaining} tokens de sortie réservables · {status.remoteAttempts ?? 0} tentatives distantes · {status.localAttempts ?? 0} locales. Ce n'est pas une mesure de facturation ; les tentatives échouées réservent aussi le plafond.</p>}
      {daily && <p>Budget distant quotidien (UTC, conservé après redémarrage) : {daily.attemptsRemaining} requêtes et {daily.outputTokensRemaining} tokens de sortie réservables. {daily.available ? '' : 'Compteur indisponible : envoi distant bloqué.'} Ce n’est pas un plafond monétaire.</p>}
      {insufficientDaily && <p role="alert">Budget distant quotidien insuffisant ou indisponible.</p>}
      <label htmlFor="ai-profile">Profil de consommation</label>
      <select id="ai-profile" value={profile} disabled={busy || discovery} onChange={e => setProfile(e.target.value as AiProfile)}>
        <option value="eco">Économique — 256 tokens de sortie</option>
        <option value="standard">Standard — 1 024 tokens de sortie</option>
      </select>
      {insufficientRam && <p role="alert">Mémoire libre insuffisante pour ce profil local. Libérez de la RAM ou sélectionnez un profil plus léger. Ces seuils ne garantissent pas les performances d'un modèle.</p>}
      {insufficientBudget && <p role="alert">Budget de sortie de la session insuffisant pour ce profil.</p>}
      <label htmlFor="ai-provider">Moteur</label>
      <select id="ai-provider" value={provider} disabled={busy || discovery} onChange={(e) => { setProvider(e.target.value as AiProvider); setModel(''); setKey(''); setModels([]); setLoaded(null); setManifestDigest(''); setInputRate(''); setOutputRate(''); setNotice(''); setAnswer(null); setError('') }}>
        {Object.entries(AI_PROVIDERS).map(([id, engine]) => <option key={id} value={id}>{engine.label} — {engine.local ? engine.base : 'Internet, clé personnelle'}</option>)}
      </select>
      {!isLocalProvider(provider) ? <>
        <p>Les quotas et coûts dépendent du fournisseur choisi. Vérifiez les conditions de votre compte avant toute demande. SCPT n'a pas vérifié un quota gratuit actuel. Ne saisissez pas de clé de tiers.</p>
        <label htmlFor="ai-key">Clé API {AI_PROVIDERS[provider].label} {configured ? '— configurée' : '— non configurée'}</label>
        <input id="ai-key" type="password" autoComplete="off" maxLength={512} value={key} disabled={busy} onChange={(e) => setKey(e.target.value)} />
        <label><input type="checkbox" checked={remember} disabled={!status?.secureStorage || busy} onChange={(e) => setRemember(e.target.checked)} /> Mémoriser dans le coffre sécurisé du système</label>
        <div className="ai-actions"><button type="button" disabled={!key.trim() || busy} onClick={() => void save()}>Enregistrer</button><button type="button" disabled={busy} onClick={() => void clear()}>Supprimer la clé</button></div>
        <small>Sans mémorisation, la clé est effacée à la fermeture de SCPT.</small>
      </> : <> <p>Un serveur de modèle compatible doit être lancé séparément sur cette machine, à l'adresse {AI_PROVIDERS[provider].base}. Aucun téléchargement ni démarrage automatique. Le service local doit être configuré pour produire du JSON.</p>
        <button type="button" disabled={!api?.aiLocalModels || busy || discovery} onClick={() => void discover()}>{discovery ? 'Recherche locale…' : 'Détecter les modèles locaux'}</button>
        {models.length > 0 && <label>Modèles détectés <select aria-label="Modèles détectés" value={models.includes(model) ? model : ''} onChange={e => setModel(e.target.value)}><option value="">Sélectionner un modèle</option>{models.map(id => <option key={id}>{id}</option>)}</select></label>}
      </>}
      {provider === 'ollama' && <><button type="button" disabled={!api?.aiOllamaLoaded || busy || discovery} onClick={() => void inspectLoaded()}>Voir les modèles chargés en mémoire</button>
        {loaded && (loaded.length ? <ul>{loaded.map(m => <li key={m.name}>{m.name} {m.sizeBytes != null ? '— ' + (m.sizeBytes / 1073741824).toFixed(2) + ' Gio signalés par Ollama' : ''} <button type="button" disabled={!api?.aiOllamaRelease || busy || discovery} onClick={() => void release(m.name)}>Décharger {m.name}</button></li>)}</ul> : <p>Aucun modèle chargé.</p>)}
        <small>Décharger ne désinstalle pas le modèle. SCPT ne lance ni n'installe automatiquement un moteur.</small></>}
      <label htmlFor="ai-model">Identifiant du modèle (tel que fourni par votre moteur)</label>
      <input id="ai-model" value={model} maxLength={128} disabled={busy} placeholder={provider === 'openrouter' ? 'organisation/modèle:free' : provider === 'ollama' ? 'nom:tag' : 'Identifiant du moteur'} onChange={(e) => setModel(e.target.value)} />
      {provider === 'ollama' && <details><summary>Installer un modèle avec empreinte connue (avancé)</summary>
        <p>Utilisez un tag explicite et l’empreinte complète du manifeste obtenue d’une source officielle ou de confiance. SCPT ne fournit pas de liste d’empreintes non vérifiées. Le téléchargement peut prendre plusieurs Go et nécessite Ollama déjà démarré. Vérification du manifeste signalé par Ollama, pas un audit indépendant de tous les fichiers.</p>
        <button type="button" disabled={busy || discovery} onClick={() => { setModel('qwen2.5:0.5b'); setManifestDigest('a8b0c51577010a279d933d14c2a8ab4b268079d44c5c8830c0a93900f1827c67') }}>Préremplir Qwen2.5 0.5B (pilote vérifié sur Linux)</button>
        <small>Empreinte constatée dans la CI du 13 décembre 2026. Modèle de contrôle, aucune garantie de qualité pédagogique ou de performance sur ce PC. Le tag peut évoluer ; SCPT refuse de déclarer une empreinte différente conforme.</small>
        <label htmlFor="ai-digest">SHA-256 attendu du manifeste</label>
        <input id="ai-digest" value={manifestDigest} maxLength={71} disabled={busy || discovery} onChange={e => setManifestDigest(e.target.value)} placeholder="64 caractères hexadécimaux" />
        <button type="button" disabled={!api?.aiOllamaInstall || busy || discovery || !model.includes(':') || !isModelAllowed('ollama', model) || !/^(?:sha256:)?[a-fA-F0-9]{64}$/.test(manifestDigest)} onClick={() => void install()}>{installingUi ? 'Téléchargement en cours…' : 'Installer ou vérifier avec confirmation'}</button>
        {installingUi && <small>Le serveur peut continuer après annulation de la requête. Actualisez la liste des modèles.</small>}
      </details>}
      {provider === 'openrouter' && <small>Seuls les identifiants explicitement suffixés :free sont acceptés. OpenRouter est une passerelle vers d'autres fournisseurs. La disponibilité, les conditions et le traitement des données dépendent du service.</small>}
      <label htmlFor="ai-prompt">Question de test (ne pas saisir de données confidentielles)</label>
      <textarea id="ai-prompt" rows={3} maxLength={limits.maxPromptChars} value={prompt} disabled={busy} onChange={(e) => setPrompt(e.target.value)} />
      <div className="ai-actions">
        <button type="button" disabled={busy || discovery || insufficientRam || insufficientBudget || insufficientDaily || prompt.length > limits.maxPromptChars || !isModelAllowed(provider, model.trim()) || !prompt.trim() || (!isLocalProvider(provider) && !configured) || status?.requestsRemaining === 0} onClick={() => void test()}>{busy ? 'Test en cours…' : 'Tester avec consentement'}</button>
        {busy && <button type="button" onClick={() => void api?.aiCancel?.().catch(() => undefined)}>Annuler</button>}
        <button type="button" disabled={!api?.aiPrefsSave || busy || discovery || (model !== '' && !isModelAllowed(provider, model.trim()))} onClick={() => void savePreferences()}>Mémoriser ce choix</button>
        <button type="button" onClick={() => dialog.current?.close()}>Fermer</button>
      </div>
      {error && <p role="alert">{error}</p>}
      {notice && <p role="status">{notice}</p>}
      {answer && <div className="ai-answer"><strong>Réponse du moteur : {answer.model}</strong><p>{answer.answer}</p>{answer.usage && <p>Tokens annoncés par le fournisseur : entrée {answer.usage.inputTokens}, sortie {answer.usage.outputTokens}{answer.usage.totalTokens != null ? ', total ' + answer.usage.totalTokens : ''}. Ce n'est pas une facture.</p>}{answer.usage && !isLocalProvider(answer.provider) && <details><summary>Estimer le coût avec mes tarifs</summary><p>Renseignez vos tarifs vérifiés chez le fournisseur, en USD par million de tokens. Ne couvre pas les autres frais ni les catégories de tokens particulières.</p>
        <label htmlFor="ai-input-rate">Tarif entrée</label><input id="ai-input-rate" inputMode="decimal" value={inputRate} onChange={e => setInputRate(e.target.value)} />
        <label htmlFor="ai-output-rate">Tarif sortie</label><input id="ai-output-rate" inputMode="decimal" value={outputRate} onChange={e => setOutputRate(e.target.value)} />
        {cost != null ? <p>Estimation des tokens entrée/sortie signalés : {cost < 0.000001 && cost > 0 ? 'moins de 0,000001' : cost.toFixed(6)} USD. Ce n'est ni une facture ni un plafond de dépense.</p> : <p>Deux tarifs valides sont nécessaires, même si la valeur est 0.</p>}</details>}<small>Réponse générée par IA, à vérifier. Ne modifie aucun projet.</small></div>}
    </dialog>
  </div>
}
