export class PictureError extends Error {}
// Wikimedia demande un nom de logiciel et un moyen de contact.
const AGENT = 'SCPT/2.0 (https://github.com/DANIELKIKUNDA/SCPT)'

export async function readBytes(url: string, get: typeof fetch, signal: AbortSignal, limit: number, init: RequestInit = {}, explain?: (status: number, body: string) => string): Promise<Uint8Array> {
  let response: Response
  try {
    response = await get(url, { redirect: 'error', ...init, signal, headers: { 'User-Agent': AGENT, ...(init.headers as Record<string, string> | undefined) } })
  } catch {
    throw new PictureError(signal.aborted ? 'Demande arrêtée ou trop longue.' : 'Connexion impossible. Vérifiez Internet puis recommencez.')
  }
  const chunks: Uint8Array[] = []
  let size = 0
  const reader = response.body?.getReader()
  try {
    while (reader) {
      const { done, value } = await reader.read()
      if (done) break
      size += value.byteLength
      if (size > limit) throw new PictureError('Image trop lourde.')
      chunks.push(value)
    }
  } catch (e) {
    throw e instanceof PictureError ? e : new PictureError('Téléchargement interrompu. Recommencez.')
  } finally { await reader?.cancel().catch(() => undefined) }
  const bytes = Buffer.concat(chunks)
  if (!response.ok) throw new PictureError(explain?.(response.status, bytes.toString('utf8').slice(0, 2000)) ?? (response.status === 429 ? 'Trop de demandes. Attendez une minute.' : 'Le site a refusé la demande (' + response.status + ').'))
  return bytes
}
export const text = (bytes: Uint8Array): string => Buffer.from(bytes).toString('utf8')
