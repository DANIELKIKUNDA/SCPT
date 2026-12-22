import { join } from 'node:path'
import { app, BrowserWindow, dialog, safeStorage, type IpcMain } from 'electron'
import sharp from 'sharp'
import { z } from 'zod'
import { IPC_CHANNELS } from '../../shared/ipc/channels'
import { ipcFailure, ipcSuccess } from '../../shared/types/ipc'
import type { PictureAiStatus, PictureCandidate } from '../../shared/types/pictures'
import { AiKeyVault } from '../ai/key-vault'
import { accountPattern, createPicture, tokenPattern } from './cloudflare'
import { downloadCommons, searchCommons } from './commons'
import { PictureError, readBytes } from './net'

export type StorePicture = (projetId: string, bytes: Uint8Array, name: string, rights: 'libre' | 'autorisee') => Promise<{ mediaId: string; name: string }>
type Kept = { credit: string; name: string; pageId?: number; bytes?: Uint8Array }

export function registerPictureHandlers(handle: IpcMain['handle'], store: StorePicture, get: typeof fetch = (...a) => fetch(...a)): void {
  const vault = new AiKeyVault(join(app.getPath('userData'), 'ai', 'cloudflare-images.enc'), safeStorage)
  const status = (): PictureAiStatus => ({ configured: Boolean(vault.key), persisted: vault.persisted, secure: vault.secure })
  // La fenêtre ne connaît qu’un identifiant : elle ne peut pas demander le téléchargement d’une adresse quelconque.
  const kept = new Map<string, Kept>()
  let running: AbortController | undefined, serial = 0, allowed = false
  const keep = (value: Kept): string => {
    const id = 'p' + ++serial
    kept.set(id, value)
    while (kept.size > 60) kept.delete(kept.keys().next().value!)
    return id
  }
  async function once<T>(seconds: number, work: (signal: AbortSignal) => Promise<T>) {
    if (running) return ipcFailure('PICTURE_BUSY', 'Une recherche d’image est déjà en cours.')
    const controller = running = new AbortController(), timer = setTimeout(() => controller.abort(), seconds * 1000)
    try { return ipcSuccess(await work(controller.signal)) }
    catch (e) { return ipcFailure('PICTURE_ERROR', e instanceof PictureError ? e.message : 'Image impossible à traiter.') }
    finally { clearTimeout(timer); running = undefined }
  }

  handle(IPC_CHANNELS.PICTURES_SEARCH, async (_event, raw: unknown) => {
    const query = z.string().trim().min(2).max(120).safeParse(raw)
    if (!query.success) return ipcFailure('VALIDATION_ERROR', 'Écrivez deux à cent vingt caractères.')
    return once(45, async signal => {
      const found = (await searchCommons(query.data, get, signal)).slice(0, 12), result: PictureCandidate[] = []
      for (let i = 0; i < found.length; i += 3) {
        result.push(...(await Promise.all(found.slice(i, i + 3).map(async (p): Promise<PictureCandidate[]> => {
          try {
            const small = await sharp(await readBytes(p.image, get, signal, 3 * 1024 * 1024), { limitInputPixels: 16e6 }).resize({ width: 330, height: 260, fit: 'inside', withoutEnlargement: true }).flatten({ background: '#fff' }).jpeg({ quality: 78 }).toBuffer()
            const credit = `Image : ${p.author} · ${p.license} · Wikimedia Commons`
            return [{ id: keep({ credit, name: 'Commons ' + p.title, pageId: p.pageId }), title: p.title, credit, license: p.license, page: p.page, preview: 'data:image/jpeg;base64,' + small.toString('base64'), shareAlike: /BY-SA/iu.test(p.license) }]
          } catch { return [] }
        }))).flat())
        if (signal.aborted) break
      }
      if (found.length && !result.length) throw new PictureError('Aperçus indisponibles. Vérifiez Internet puis recommencez.')
      return result
    })
  })
  handle(IPC_CHANNELS.PICTURES_SAVE, async (_event, raw: unknown) => {
    const input = z.object({ projetId: z.ulid(), id: z.string().regex(/^p\d{1,9}$/u) }).strict().safeParse(raw), item = input.success ? kept.get(input.data.id) : undefined
    if (!input.success || !item) return ipcFailure('VALIDATION_ERROR', 'Relancez la recherche puis choisissez l’image.')
    return once(90, async signal => {
      const bytes = item.bytes ?? await downloadCommons(item.pageId!, get, signal)
      return { ...await store(input.data.projetId, bytes, item.name, item.bytes ? 'autorisee' : 'libre'), credit: item.credit }
    })
  })
  handle(IPC_CHANNELS.PICTURES_AI_STATUS, () => ipcSuccess(status()))
  handle(IPC_CHANNELS.PICTURES_AI_KEY, (_event, raw: unknown) => {
    const input = z.object({ account: z.string().trim().toLowerCase().regex(accountPattern), token: z.string().trim().regex(tokenPattern), remember: z.boolean() }).strict().nullable().safeParse(raw)
    if (!input.success) return ipcFailure('VALIDATION_ERROR', 'L’identifiant de compte compte 32 lettres et chiffres. Le jeton est une longue suite sans espace.')
    try {
      if (input.data) vault.set(input.data.account + ':' + input.data.token, input.data.remember); else vault.clear()
      allowed = false
      return ipcSuccess(status())
    } catch { return ipcFailure('AI_STORAGE', 'Stockage protégé indisponible. Décochez « Garder sur cet ordinateur ».') }
  })
  handle(IPC_CHANNELS.PICTURES_AI_CREATE, async (event, raw: unknown) => {
    const input = z.object({ prompt: z.string().trim().min(5).max(600), style: z.enum(['photo', 'dessin', 'laboratoire', 'histoire']) }).strict().safeParse(raw)
    if (!input.success) return ipcFailure('VALIDATION_ERROR', 'Décrivez l’image en cinq à six cents caractères.')
    const [account, token] = (vault.key ?? '').split(':')
    if (!token) return ipcFailure('AI_KEY', 'Configurez d’abord le compte Cloudflare gratuit.')
    const win = BrowserWindow.fromWebContents(event.sender)
    if (!win || running) return ipcFailure('PICTURE_BUSY', 'Une image est déjà en préparation.')
    if (!allowed) {
      const answer = await dialog.showMessageBox(win, {
        type: 'question', title: 'Créer des images par IA', message: 'Envoyer vos descriptions d’images à Cloudflare ?',
        detail: 'Seule la description écrite dans cette fenêtre est envoyée, avec votre jeton. Le cours et la voix restent sur cet ordinateur.\n\nPremière description :\n' + input.data.prompt + '\n\nCet accord vaut jusqu’à la fermeture de SCPT.',
        buttons: ['Annuler', 'Autoriser'], defaultId: 0, cancelId: 0, noLink: true
      })
      if (answer.response !== 1) return ipcFailure('AI_CONSENT', 'Image non demandée.')
      allowed = true
    }
    return once(120, async (signal): Promise<PictureCandidate> => {
      const bytes = await createPicture(account, token, input.data.prompt, input.data.style, get, signal)
      const small = await sharp(bytes, { limitInputPixels: 16e6 }).resize({ width: 640, height: 640, fit: 'inside' }).jpeg({ quality: 82 }).toBuffer()
      const credit = 'Illustration créée par IA'
      return { id: keep({ credit, name: 'IA ' + input.data.prompt.slice(0, 80), bytes }), title: input.data.prompt.slice(0, 110), credit, license: 'image IA', preview: 'data:image/jpeg;base64,' + small.toString('base64') }
    })
  })
  handle(IPC_CHANNELS.PICTURES_CANCEL, () => { running?.abort(); return ipcSuccess(true) })
}
