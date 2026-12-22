import { z } from 'zod'
import { PictureError, readBytes, text } from './net'

const API = 'https://commons.wikimedia.org/w/api.php'
const FILES = 'https://upload.wikimedia.org/'
/** Seules ces licences permettent de publier et de monétiser une vidéo, avec mention de l’auteur. */
const ALLOWED = /^(?:CC0(?: 1\.0)?|Public domain|PDM?(?:-[\w-]+)?|CC BY(?:-SA)? [1-4]\.\d(?: [a-z]{2,3}(?:-[a-z]+)?)?)$/iu

const Meta = z.object({ value: z.union([z.string(), z.number()]) }).partial().optional()
const Page = z.object({
  pageid: z.number().int().positive(), title: z.string(), index: z.number().optional(),
  imageinfo: z.array(z.object({
    thumburl: z.string().optional(), url: z.string().optional(), descriptionurl: z.string().optional(), mime: z.string().optional(),
    width: z.number().optional(), height: z.number().optional(),
    extmetadata: z.object({ LicenseShortName: Meta, Artist: Meta, Restrictions: Meta }).partial().optional()
  })).optional()
})
const Answer = z.object({ query: z.object({ pages: z.record(z.string(), Page) }).optional() })
export interface CommonsPicture { pageId: number; title: string; author: string; license: string; page: string; image: string }

function plain(value: unknown): string {
  return String(value ?? '').replace(/<[^>]*>/gu, ' ').replace(/&(?:nbsp|#160);/gu, ' ').replace(/&amp;/gu, '&').replace(/&(?:quot|#34);/gu, '"').replace(/&#0?39;/gu, '’').replace(/&[a-z]+;|&#\d+;/giu, ' ')
    .replace(/[\p{Cc}\p{Cf}]/gu, ' ').replace(/\s+/gu, ' ').trim()
}
export function readCommons(body: unknown): CommonsPicture[] {
  const parsed = Answer.safeParse(body)
  if (!parsed.success) throw new PictureError('Réponse de Wikimedia Commons illisible.')
  return Object.values(parsed.data.query?.pages ?? {}).sort((a, b) => (a.index ?? 0) - (b.index ?? 0)).flatMap(p => {
    const info = p.imageinfo?.[0], license = plain(info?.extmetadata?.LicenseShortName?.value)
    if (!info?.thumburl?.startsWith(FILES) || !info.descriptionurl?.startsWith('https://commons.wikimedia.org/')) return []
    if (!/^image\/(?:jpeg|png|svg\+xml)$/u.test(info.mime ?? '') || !ALLOWED.test(license)) return []
    // Droit à l’image, marques : la licence de la photo ne suffit pas.
    if (/personality|trademarked/iu.test(plain(info.extmetadata?.Restrictions?.value))) return []
    if ((info.width ?? 0) < 400 && info.mime !== 'image/svg+xml') return []
    const author = plain(info.extmetadata?.Artist?.value).slice(0, 60) || 'auteur non précisé'
    return [{ pageId: p.pageid, title: plain(p.title.replace(/^File:/u, '').replace(/\.\w{3,4}$/u, '').replace(/_/gu, ' ')).slice(0, 110), author, license: /^(?:PD|public)/iu.test(license) ? 'domaine public' : license, page: info.descriptionurl, image: info.thumburl }]
  })
}
async function ask(parameters: Record<string, string>, get: typeof fetch, signal: AbortSignal): Promise<CommonsPicture[]> {
  const url = API + '?' + new URLSearchParams({ action: 'query', format: 'json', prop: 'imageinfo', iiprop: 'url|size|mime|extmetadata', iiextmetadatafilter: 'LicenseShortName|Artist|Restrictions', ...parameters })
  let body: unknown
  try { body = JSON.parse(text(await readBytes(url, get, signal, 2 * 1024 * 1024))) } catch (e) { throw e instanceof PictureError ? e : new PictureError('Réponse de Wikimedia Commons illisible.') }
  return readCommons(body)
}
export const searchCommons = (query: string, get: typeof fetch, signal: AbortSignal): Promise<CommonsPicture[]> =>
  ask({ generator: 'search', gsrnamespace: '6', gsrlimit: '30', gsrsearch: query.replace(/[:"~*?\\]/gu, ' ').trim() + ' filetype:bitmap|drawing', iiurlwidth: '330' }, get, signal)
/** L’adresse vient toujours de Wikimedia, jamais de la fenêtre. La licence est relue au moment de l’ajout. */
export async function downloadCommons(pageId: number, get: typeof fetch, signal: AbortSignal): Promise<Uint8Array> {
  const [found] = await ask({ pageids: String(pageId), iiurlwidth: '1920' }, get, signal)
  if (!found) throw new PictureError('Cette image n’est plus disponible sous une licence libre.')
  return readBytes(found.image, get, signal, 16 * 1024 * 1024)
}
