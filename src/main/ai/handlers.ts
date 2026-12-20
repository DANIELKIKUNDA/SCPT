import { lessonPrompt, lessonRequest, validateAdvice } from './lesson'
import { installVerifiedOllamaModel } from './ollama-install'
import { AiPreferencesStore } from './preferences'
import { statfsSync } from 'node:fs'
import { arch } from 'node:os'
import { RemoteBudget } from './remote-budget'
import { listLoadedOllamaModels, releaseOllamaModel } from './ollama-lifecycle'
import { isModelAllowed } from '../../shared/types/ai-providers'
import { AI_PROVIDERS, type AiRemoteProvider } from '../../shared/types/ai-providers'
import { aiProfile, AI_SESSION_OUTPUT_LIMIT, AI_SESSION_REQUEST_LIMIT } from '../../shared/types/ai-policy'
import { discoverLocalModels } from './local-discovery'
import { app, dialog, BrowserWindow, safeStorage, type IpcMain } from 'electron'
import { join } from 'node:path'
import { totalmem, freemem, availableParallelism } from 'node:os'
import { IPC_CHANNELS } from '../../shared/ipc/channels'
import { ipcFailure, ipcSuccess } from '../../shared/types/ipc'
import { AiConnectionSchema, AiKeySchema, AiLocalProviderSchema, AiRemoteProviderSchema, AiOllamaInstallSchema } from '../../shared/validation/ai-schema'
import type { AiStatus } from '../../shared/types/ai'
import { AiRouter, AiError } from '../../contexts/ai/application/ai-router'
import { AiKeyVault } from './key-vault'
import { HttpAiAdapter } from './http-adapter'

const messages: Record<string, string> = {
  AI_BUSY: 'Une demande IA est déjà en cours.', AI_BUDGET: 'Budget de requêtes ou de sortie de la session/journée atteint, ou compteur local indisponible.', AI_MEMORY: 'Mémoire libre insuffisante pour ce profil local. Choisissez le mode économique, libérez de la mémoire ou utilisez un fournisseur distant autorisé.',
  AI_KEY: 'Configurez la clé personnelle du fournisseur choisi.', AI_AUTH: 'Clé non autorisée ou accès refusé.',
  AI_QUOTA: 'Quota ou limite du fournisseur atteint.', AI_TIMEOUT: 'Le délai de réponse est dépassé.',
  AI_CANCELLED: 'Demande annulée.', AI_RESPONSE: 'Réponse structurée invalide.',
  AI_DIGEST: 'Empreinte du manifeste différente ou introuvable. Aucun modèle n’est déclaré vérifié. Un modèle déjà présent n’est pas remplacé.', AI_CONSENT: 'Autorisation nécessaire.', AI_UNAVAILABLE: 'Moteur indisponible. Vérifiez la connexion ou le serveur local.'
}
export function registerAiHandlers(handle: IpcMain['handle']): void {
  const vaults = Object.fromEntries((['gemini', 'groq', 'openrouter'] as const).map(provider => [provider, new AiKeyVault(join(app.getPath('userData'), 'ai', provider + '.enc'), safeStorage)])) as Record<AiRemoteProvider, AiKeyVault>
  const vault = vaults.gemini
  const preferences = new AiPreferencesStore(join(app.getPath('userData'), 'ai', 'preferences.json'))
  const disk = (): number | undefined => { try { const info = statfsSync(app.getPath('userData')); return Math.floor(info.bavail * info.bsize / 1048576) } catch { return undefined } }
  const budget = new RemoteBudget(join(app.getPath('userData'), 'ai', 'remote-budget'))
  const router = new AiRouter({
    gemini: new HttpAiAdapter('gemini', () => vault.key),
    groq: new HttpAiAdapter('groq', () => vaults.groq.key),
    openrouter: new HttpAiAdapter('openrouter', () => vaults.openrouter.key),
    local: new HttpAiAdapter('local', () => undefined),
    ollama: new HttpAiAdapter('ollama', () => undefined)
  }, AI_SESSION_REQUEST_LIMIT, AI_SESSION_OUTPUT_LIMIT, () => Math.floor(freemem() / 1048576), tokens => budget.reserve(tokens))
  let confirming = false
  let discovering = false
  let confirmationCancelled = false
  let installing: AbortController | null = null
  const status = (): AiStatus => ({
    keyConfigured: Boolean(vault.key), keyPersisted: vault.persisted, secureStorage: vault.secure,
    providerKeys: { gemini: { configured: Boolean(vault.key), persisted: vault.persisted }, groq: { configured: Boolean(vaults.groq.key), persisted: vaults.groq.persisted }, openrouter: { configured: Boolean(vaults.openrouter.key), persisted: vaults.openrouter.persisted } },
    totalRamMiB: Math.round(totalmem() / 1048576), availableRamMiB: Math.round(freemem() / 1048576),
    logicalCpus: availableParallelism(), architecture: arch(), availableDiskMiB: disk(), busy: router.busy || confirming || discovering, requestsRemaining: router.requestsRemaining,
    outputTokensRemaining: router.outputTokensRemaining, remoteAttempts: router.remoteAttempts, localAttempts: router.localAttempts, dailyRemoteBudget: budget.status()
  })
  handle(IPC_CHANNELS.AI_PREFS_GET, () => ipcSuccess(preferences.get()))
  handle(IPC_CHANNELS.AI_PREFS_SAVE, (_event, raw: unknown) => {
    if (router.busy || confirming || discovering) return ipcFailure('AI_BUSY', messages.AI_BUSY)
    try { return ipcSuccess(preferences.save(raw)) } catch { return ipcFailure('VALIDATION_ERROR', 'Préférences IA invalides ou non enregistrées.') }
  })
  handle(IPC_CHANNELS.AI_STATUS, () => ipcSuccess(status()))
  handle(IPC_CHANNELS.AI_SET_KEY, (_event, raw: unknown) => {
    const parsed = AiKeySchema.safeParse(raw)
    if (!parsed.success) return ipcFailure('VALIDATION_ERROR', 'Clé invalide.')
    if (router.busy || confirming || discovering) return ipcFailure('AI_BUSY', messages.AI_BUSY)
    try { vaults[parsed.data.provider ?? 'gemini'].set(parsed.data.key, parsed.data.remember); return ipcSuccess(status()) }
    catch { return ipcFailure('AI_STORAGE', 'Stockage sécurisé indisponible ; utilisez une clé temporaire.') }
  })
  handle(IPC_CHANNELS.AI_CLEAR_KEY, (_event, raw: unknown) => {
    const parsed = AiRemoteProviderSchema.optional().safeParse(raw)
    if (!parsed.success) return ipcFailure('VALIDATION_ERROR', 'Fournisseur invalide.')
    if (router.busy || confirming || discovering) return ipcFailure('AI_BUSY', messages.AI_BUSY)
    try { vaults[parsed.data ?? 'gemini'].clear(); return ipcSuccess(status()) }
    catch { return ipcFailure('AI_STORAGE', 'Impossible de supprimer la clé mémorisée.') }
  })
  handle(IPC_CHANNELS.AI_CANCEL, () => { if (confirming) confirmationCancelled = true; router.cancel(); installing?.abort(); return ipcSuccess({ cancelled: true }) })
  handle(IPC_CHANNELS.AI_LOCAL_MODELS, async (_event, raw: unknown) => {
    const parsed = AiLocalProviderSchema.optional().safeParse(raw)
    if (!parsed.success) return ipcFailure('VALIDATION_ERROR', 'Moteur local invalide.')
    if (confirming || discovering || router.busy) return ipcFailure('AI_BUSY', messages.AI_BUSY)
    discovering = true
    try { return ipcSuccess(await discoverLocalModels(fetch, parsed.data ?? 'local')) }
    catch (error) {
      const code = error instanceof AiError ? error.code : 'AI_UNAVAILABLE'
      return ipcFailure(code, messages[code] ?? messages.AI_UNAVAILABLE)
    } finally { discovering = false }
  })
  handle(IPC_CHANNELS.AI_OLLAMA_INSTALL, async (event, raw: unknown) => {
    const parsed = AiOllamaInstallSchema.safeParse(raw)
    if (!parsed.success) return ipcFailure('VALIDATION_ERROR', 'Indiquez un tag explicite et une empreinte SHA-256 de manifeste.')
    if (confirming || discovering || router.busy) return ipcFailure('AI_BUSY', messages.AI_BUSY)
    const win = BrowserWindow.fromWebContents(event.sender)
    if (!win) return ipcFailure('AI_CONSENT', messages.AI_CONSENT)
    confirming = true
    confirmationCancelled = false
    try {
      const confirmation = await dialog.showMessageBox(win, {
        type: 'question', title: 'Télécharger un modèle Ollama', message: 'Autoriser le téléchargement explicite de ' + parsed.data.model + ' ?',
        detail: 'Empreinte attendue du manifeste : ' + parsed.data.digest + '\nOllama déjà installé peut télécharger plusieurs Go depuis son registre. Vérifiez la licence, le volume de données et l’espace libre du dossier des modèles. Aucun document ou clé IA n’est transmis par SCPT. L’annulation ferme la requête, mais le serveur peut poursuivre un téléchargement.',
        buttons: ['Annuler', 'Autoriser le téléchargement'], defaultId: 0, cancelId: 0, noLink: true
      })
      if (confirmationCancelled || confirmation.response !== 1) return ipcFailure('AI_CONSENT', messages.AI_CONSENT)
      installing = new AbortController()
      return ipcSuccess(await installVerifiedOllamaModel(parsed.data, installing.signal))
    } catch (error) {
      const code = error instanceof AiError ? error.code : 'AI_UNAVAILABLE'
      return ipcFailure(code, messages[code] ?? messages.AI_UNAVAILABLE)
    } finally { installing = null; confirming = false }
  })
  handle(IPC_CHANNELS.AI_OLLAMA_LOADED, async () => {
    if (confirming || discovering || router.busy) return ipcFailure('AI_BUSY', messages.AI_BUSY)
    discovering = true
    try { return ipcSuccess(await listLoadedOllamaModels()) }
    catch { return ipcFailure('AI_UNAVAILABLE', 'Ollama indisponible ou liste chargée invalide.') }
    finally { discovering = false }
  })
  handle(IPC_CHANNELS.AI_OLLAMA_RELEASE, async (event, raw: unknown) => {
    if (typeof raw !== 'string' || !isModelAllowed('ollama', raw)) return ipcFailure('VALIDATION_ERROR', 'Modèle invalide.')
    if (confirming || discovering || router.busy) return ipcFailure('AI_BUSY', messages.AI_BUSY)
    const win = BrowserWindow.fromWebContents(event.sender)
    if (!win) return ipcFailure('AI_CONSENT', messages.AI_CONSENT)
    confirming = true
    confirmationCancelled = false
    try {
      const confirmation = await dialog.showMessageBox(win, {
        type: 'question', title: 'Libérer la mémoire', message: 'Décharger le modèle Ollama ' + raw + ' ?',
        detail: 'Le modèle reste installé. Cette action peut affecter les autres applications qui utilisent ce serveur local.',
        buttons: ['Annuler', 'Décharger'], defaultId: 0, cancelId: 0, noLink: true
      })
      if (confirmationCancelled || confirmation.response !== 1) return ipcFailure('AI_CONSENT', messages.AI_CONSENT)
      await releaseOllamaModel(raw)
      return ipcSuccess({ released: true })
    } catch { return ipcFailure('AI_UNAVAILABLE', 'Déchargement non confirmé par Ollama.') }
    finally { confirming = false }
  })
  handle(IPC_CHANNELS.AI_LESSON, async (event,raw:unknown)=>{
    const parsed=lessonRequest.safeParse(raw)
    if(!parsed.success) return ipcFailure('VALIDATION_ERROR','Vérifiez le texte et le niveau de la scène.')
    if(confirming || discovering || router.busy) return ipcFailure('AI_BUSY',messages.AI_BUSY)
    const settings=preferences.get()
    if(!settings.model) return ipcFailure('AI_UNAVAILABLE','Choisissez et enregistrez un modèle dans les réglages IA de l’accueil.')
    const prompt=lessonPrompt(parsed.data)
    if(prompt.length>aiProfile(settings.profile).maxPromptChars)
      return ipcFailure('VALIDATION_ERROR','Scène trop longue pour ce profil. Raccourcissez le passage ou changez de profil.')
    const win=BrowserWindow.fromWebContents(event.sender)
    if(!win) return ipcFailure('AI_CONSENT',messages.AI_CONSENT)
    const provider=AI_PROVIDERS[settings.provider]
    confirming=true
    confirmationCancelled=false
    try {
      const decision=await dialog.showMessageBox(win,{
        title:'Analyse de la scène',type:'question',defaultId:0,cancelId:0,noLink:true,
        message:'Transmettre cette scène à '+provider.label+' ?',
        detail:[
          'Destination : '+provider.base+' • '+settings.model+' • '+settings.profile,
          provider.local?'Serveur sur cet ordinateur.':'Service distant. Vérifiez les données personnelles. Des frais peuvent s’appliquer.',
          settings.provider==='openrouter'?'OpenRouter relaie les données au fournisseur du modèle.':'',
          'Seuls le niveau et le texte affiché ci-dessous accompagnent les consignes pédagogiques.',
          'Niveau : '+parsed.data.level,
          parsed.data.excerpt
        ].filter(Boolean).join('\n\n'),
        buttons:['Annuler','Autoriser cette analyse']
      })
      if(confirmationCancelled || decision.response!==1) return ipcFailure('AI_CANCELLED',messages.AI_CANCELLED)
      const answer=await router.generate({...settings,prompt,task:'lesson'},true)
      if(confirmationCancelled) return ipcFailure('AI_CANCELLED',messages.AI_CANCELLED)
      let value:unknown
      try {value=JSON.parse(answer.answer)} catch {throw new AiError('AI_RESPONSE')}
      return ipcSuccess(validateAdvice(value,parsed.data.excerpt))
    } catch(err){
      const code=err instanceof AiError?err.code:'AI_UNAVAILABLE'
      return ipcFailure(code,code==='AI_RESPONSE'?'Proposition écartée. Vérifiez le format, la citation ou les nombres. Le texte d’origine reste inchangé.':messages[code])
    } finally {confirming=false}
  })
  handle(IPC_CHANNELS.AI_TEST, async (event, raw: unknown) => {
    const parsed = AiConnectionSchema.safeParse(raw)
    if (!parsed.success) return ipcFailure('VALIDATION_ERROR', 'Demande IA invalide.')
    if (confirming || discovering || router.busy) return ipcFailure('AI_BUSY', messages.AI_BUSY)
    const input = parsed.data
    const win = BrowserWindow.fromWebContents(event.sender)
    if (!win) return ipcFailure('AI_CONSENT', messages.AI_CONSENT)
    confirming = true
    confirmationCancelled = false
    try {
      const confirmation = await dialog.showMessageBox(win, {
        type: 'question', title: 'Autoriser une demande IA', message: 'Envoyer cette question à ' + AI_PROVIDERS[input.provider].label + ' ?',
        detail: 'Destination : ' + AI_PROVIDERS[input.provider].base + '\nModèle : ' + input.model + '\nPlafond de sortie demandé : ' + aiProfile(input.profile).maxOutputTokens + ' tokens (pas un plafond de facturation).' + (input.provider === 'openrouter' ? '\nOpenRouter est une passerelle : les données peuvent être transmises au fournisseur du modèle.' : '') + '\nQuestion transmise :\n' + input.prompt + '\n\nLe fournisseur peut appliquer ses propres quotas et frais. Aucun document du projet ne sera envoyé.',
        buttons: ['Annuler', 'Autoriser cette demande'], defaultId: 0, cancelId: 0, noLink: true
      })
      if (confirmationCancelled) return ipcFailure('AI_CANCELLED', messages.AI_CANCELLED)
      if (confirmation.response !== 1) return ipcFailure('AI_CONSENT', messages.AI_CONSENT)
      return ipcSuccess(await router.generate(input, true))
    } catch (error) {
      const code = error instanceof AiError ? error.code : 'AI_UNAVAILABLE'
      return ipcFailure(code, messages[code] ?? messages.AI_UNAVAILABLE)
    } finally { confirming = false }
  })
}
