import { z } from 'zod'
import type { PictureStyle } from '../../shared/types/pictures'
import { PictureError, readBytes, text } from './net'

export const accountPattern = /^[a-f0-9]{32}$/u
export const tokenPattern = /^[A-Za-z0-9_-]{20,200}$/u
const MODEL = '@cf/black-forest-labs/flux-1-schnell'
// Le modèle suit mieux des consignes de style en anglais. Il écrit mal les lettres et les nombres : on les écarte.
const STYLES: Record<PictureStyle, string> = {
  photo: 'realistic photograph, natural light, sharp focus',
  dessin: 'clean flat educational illustration, simple shapes, plain light background',
  laboratoire: 'realistic school laboratory scene, clean bench, safety equipment, soft light',
  histoire: 'painted historical illustration, period clothing and buildings'
}
export const imagePrompt = (prompt: string, style: PictureStyle): string => `${prompt}. ${STYLES[style]}, no text, no letters, no numbers, no watermark`

const Answer = z.object({ result: z.object({ image: z.string().min(100) }) })
function explain(status: number, body: string): string {
  if (/daily free allocation|neurons|"code"\s*:\s*(?:4006|3036)/iu.test(body)) return 'Quota gratuit du jour utilisé. Il revient chaque nuit, à minuit temps universel.'
  if (status === 401 || status === 403) return 'Identifiant ou jeton Cloudflare refusé. Vérifiez que le jeton autorise « Workers AI ».'
  if (status === 404) return 'Identifiant de compte Cloudflare introuvable.'
  if (status === 429) return 'Trop de demandes. Attendez une minute.'
  if (status === 400) return 'Description refusée par le service. Reformulez-la.'
  return 'Le service d’images ne répond pas (' + status + '). Recommencez plus tard.'
}
export async function createPicture(account: string, token: string, prompt: string, style: PictureStyle, get: typeof fetch, signal: AbortSignal): Promise<Uint8Array> {
  if (!accountPattern.test(account) || !tokenPattern.test(token)) throw new PictureError('Configurez d’abord le compte Cloudflare gratuit.')
  const bytes = await readBytes(`https://api.cloudflare.com/client/v4/accounts/${account}/ai/run/${MODEL}`, get, signal, 12 * 1024 * 1024, {
    method: 'POST', headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt: imagePrompt(prompt, style), steps: 6 })
  }, explain)
  let parsed
  try { parsed = Answer.parse(JSON.parse(text(bytes))) } catch { throw new PictureError('Le service n’a pas renvoyé d’image. Reformulez la description.') }
  return Buffer.from(parsed.result.image, 'base64')
}
