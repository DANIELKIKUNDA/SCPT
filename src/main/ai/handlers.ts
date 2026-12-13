import { app, dialog, BrowserWindow, safeStorage, type IpcMain } from 'electron'
import { join } from 'node:path'
import { totalmem, freemem, availableParallelism } from 'node:os'
import { IPC_CHANNELS } from '../../shared/ipc/channels'
import { ipcFailure, ipcSuccess } from '../../shared/types/ipc'
import { AiConnectionSchema, AiKeySchema } from '../../shared/validation/ai-schema'
import type { AiStatus } from '../../shared/types/ai'
import { AiRouter, AiError } from '../../contexts/ai/application/ai-router'
import { AiKeyVault } from './key-vault'
import { HttpAiAdapter } from './http-adapter'

const messages: Record<string, string> = {
  AI_BUSY: 'Une demande IA est déjà en cours.', AI_BUDGET: 'Limite de test de cette session atteinte.',
  AI_KEY: 'Configurez une clé Gemini.', AI_AUTH: 'Clé non autorisée ou accès refusé.',
  AI_QUOTA: 'Quota ou limite du fournisseur atteint.', AI_TIMEOUT: 'Le délai de réponse est dépassé.',
  AI_CANCELLED: 'Demande annulée.', AI_RESPONSE: 'Réponse structurée invalide.',
  AI_CONSENT: 'Autorisation nécessaire.', AI_UNAVAILABLE: 'Moteur indisponible. Vérifiez la connexion ou le serveur local.'
}
export function registerAiHandlers(handle: IpcMain['handle']): void {
  const vault = new AiKeyVault(join(app.getPath('userData'), 'ai', 'gemini.enc'), safeStorage)
  const router = new AiRouter({
    gemini: new HttpAiAdapter('gemini', () => vault.key),
    local: new HttpAiAdapter('local', () => undefined)
  })
  const status = (): AiStatus => ({
    keyConfigured: Boolean(vault.key), keyPersisted: vault.persisted, secureStorage: vault.secure,
    totalRamMiB: Math.round(totalmem() / 1048576), availableRamMiB: Math.round(freemem() / 1048576),
    logicalCpus: availableParallelism(), busy: router.busy, requestsRemaining: router.requestsRemaining
  })
  handle(IPC_CHANNELS.AI_STATUS, () => ipcSuccess(status()))
  handle(IPC_CHANNELS.AI_SET_KEY, (_event, raw: unknown) => {
    const parsed = AiKeySchema.safeParse(raw)
    if (!parsed.success) return ipcFailure('VALIDATION_ERROR', 'Clé invalide.')
    if (router.busy) return ipcFailure('AI_BUSY', messages.AI_BUSY)
    try { vault.set(parsed.data.key, parsed.data.remember); return ipcSuccess(status()) }
    catch { return ipcFailure('AI_STORAGE', 'Stockage sécurisé indisponible ; utilisez une clé temporaire.') }
  })
  handle(IPC_CHANNELS.AI_CLEAR_KEY, () => {
    if (router.busy) return ipcFailure('AI_BUSY', messages.AI_BUSY)
    try { vault.clear(); return ipcSuccess(status()) }
    catch { return ipcFailure('AI_STORAGE', 'Impossible de supprimer la clé mémorisée.') }
  })
  handle(IPC_CHANNELS.AI_CANCEL, () => { router.cancel(); return ipcSuccess({ cancelled: true }) })
  let confirming = false
  handle(IPC_CHANNELS.AI_TEST, async (event, raw: unknown) => {
    const parsed = AiConnectionSchema.safeParse(raw)
    if (!parsed.success) return ipcFailure('VALIDATION_ERROR', 'Demande IA invalide.')
    if (confirming || router.busy) return ipcFailure('AI_BUSY', messages.AI_BUSY)
    const input = parsed.data
    const win = BrowserWindow.fromWebContents(event.sender)
    if (!win) return ipcFailure('AI_CONSENT', messages.AI_CONSENT)
    confirming = true
    try {
      const confirmation = await dialog.showMessageBox(win, {
        type: 'question', title: 'Autoriser une demande IA', message: input.provider === 'gemini' ? 'Envoyer cette question à Google Gemini ?' : 'Envoyer cette question au moteur local (127.0.0.1:8080) ?',
        detail: 'Modèle : ' + input.model + '\nQuestion transmise :\n' + input.prompt + '\n\nLe fournisseur peut appliquer ses propres quotas et frais. Aucun document du projet ne sera envoyé.',
        buttons: ['Annuler', 'Autoriser cette demande'], defaultId: 0, cancelId: 0, noLink: true
      })
      if (confirmation.response !== 1) return ipcFailure('AI_CONSENT', messages.AI_CONSENT)
      return ipcSuccess(await router.generate(input, true))
    } catch (error) {
      const code = error instanceof AiError ? error.code : 'AI_UNAVAILABLE'
      return ipcFailure(code, messages[code] ?? messages.AI_UNAVAILABLE)
    } finally { confirming = false }
  })
}
