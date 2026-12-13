import { AI_PROVIDERS, type AiRemoteProvider } from '../../shared/types/ai-providers'
import { aiProfile, AI_SESSION_OUTPUT_LIMIT, AI_SESSION_REQUEST_LIMIT } from '../../shared/types/ai-policy'
import { discoverLocalModels } from './local-discovery'
import { app, dialog, BrowserWindow, safeStorage, type IpcMain } from 'electron'
import { join } from 'node:path'
import { totalmem, freemem, availableParallelism } from 'node:os'
import { IPC_CHANNELS } from '../../shared/ipc/channels'
import { ipcFailure, ipcSuccess } from '../../shared/types/ipc'
import { AiConnectionSchema, AiKeySchema, AiLocalProviderSchema, AiRemoteProviderSchema } from '../../shared/validation/ai-schema'
import type { AiStatus } from '../../shared/types/ai'
import { AiRouter, AiError } from '../../contexts/ai/application/ai-router'
import { AiKeyVault } from './key-vault'
import { HttpAiAdapter } from './http-adapter'

const messages: Record<string, string> = {
  AI_BUSY: 'Une demande IA est déjà en cours.', AI_BUDGET: 'Budget de requêtes ou de sortie réservé de cette session atteint.', AI_MEMORY: 'Mémoire libre insuffisante pour ce profil local. Choisissez le mode économique, libérez de la mémoire ou utilisez un fournisseur distant autorisé.',
  AI_KEY: 'Configurez la clé personnelle du fournisseur choisi.', AI_AUTH: 'Clé non autorisée ou accès refusé.',
  AI_QUOTA: 'Quota ou limite du fournisseur atteint.', AI_TIMEOUT: 'Le délai de réponse est dépassé.',
  AI_CANCELLED: 'Demande annulée.', AI_RESPONSE: 'Réponse structurée invalide.',
  AI_CONSENT: 'Autorisation nécessaire.', AI_UNAVAILABLE: 'Moteur indisponible. Vérifiez la connexion ou le serveur local.'
}
export function registerAiHandlers(handle: IpcMain['handle']): void {
  const vaults = Object.fromEntries((['gemini', 'groq', 'openrouter'] as const).map(provider => [provider, new AiKeyVault(join(app.getPath('userData'), 'ai', provider + '.enc'), safeStorage)])) as Record<AiRemoteProvider, AiKeyVault>
  const vault = vaults.gemini
  const router = new AiRouter({
    gemini: new HttpAiAdapter('gemini', () => vault.key),
    groq: new HttpAiAdapter('groq', () => vaults.groq.key),
    openrouter: new HttpAiAdapter('openrouter', () => vaults.openrouter.key),
    local: new HttpAiAdapter('local', () => undefined),
    ollama: new HttpAiAdapter('ollama', () => undefined)
  }, AI_SESSION_REQUEST_LIMIT, AI_SESSION_OUTPUT_LIMIT, () => Math.floor(freemem() / 1048576))
  let confirming = false
  let discovering = false
  let confirmationCancelled = false
  const status = (): AiStatus => ({
    keyConfigured: Boolean(vault.key), keyPersisted: vault.persisted, secureStorage: vault.secure,
    providerKeys: { gemini: { configured: Boolean(vault.key), persisted: vault.persisted }, groq: { configured: Boolean(vaults.groq.key), persisted: vaults.groq.persisted }, openrouter: { configured: Boolean(vaults.openrouter.key), persisted: vaults.openrouter.persisted } },
    totalRamMiB: Math.round(totalmem() / 1048576), availableRamMiB: Math.round(freemem() / 1048576),
    logicalCpus: availableParallelism(), busy: router.busy || confirming || discovering, requestsRemaining: router.requestsRemaining,
    outputTokensRemaining: router.outputTokensRemaining, remoteAttempts: router.remoteAttempts, localAttempts: router.localAttempts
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
  handle(IPC_CHANNELS.AI_CANCEL, () => { if (confirming) confirmationCancelled = true; router.cancel(); return ipcSuccess({ cancelled: true }) })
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
