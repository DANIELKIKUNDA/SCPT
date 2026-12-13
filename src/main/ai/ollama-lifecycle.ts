import { z } from 'zod'
import { AiError } from '../../contexts/ai/application/ai-router'
import { isModelAllowed } from '../../shared/types/ai-providers'
import { readBounded } from './http-adapter'
import type { AiLoadedModel } from '../../shared/types/ai'

const root = 'http://127.0.0.1:11434'
const psSchema = z.object({ models: z.array(z.object({ name: z.string().min(1).max(128), size: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER).optional(), size_vram: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER).optional() })).max(100) })
async function request(path: '/api/ps' | '/api/generate', http: typeof fetch, body?: object): Promise<unknown> {
  const signal = AbortSignal.timeout(10000)
  try {
    const response = await http(root + path, { method: body ? 'POST' : 'GET', ...(body ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}), redirect: 'error', signal })
    if (!response.ok) { await response.body?.cancel().catch(() => undefined); throw new AiError('AI_UNAVAILABLE') }
    return await readBounded(response)
  } catch (err) {
    if (signal.aborted) throw new AiError('AI_TIMEOUT')
    if (err instanceof AiError) throw err
    throw new AiError('AI_UNAVAILABLE')
  }
}
export async function listLoadedOllamaModels(http: typeof fetch = fetch): Promise<AiLoadedModel[]> {
  const parsed = psSchema.safeParse(await request('/api/ps', http))
  if (!parsed.success) throw new AiError('AI_RESPONSE')
  return parsed.data.models.filter(model => isModelAllowed('ollama', model.name)).map(model => ({ name: model.name, sizeBytes: model.size, vramBytes: model.size_vram }))
}
/** Release only an explicitly selected, currently loaded model; never load, pull or delete. */
export async function releaseOllamaModel(model: string, http: typeof fetch = fetch): Promise<void> {
  if (!isModelAllowed('ollama', model)) throw new AiError('AI_RESPONSE')
  const before = await listLoadedOllamaModels(http)
  if (!before.some(m => m.name === model)) throw new AiError('AI_UNAVAILABLE')
  const result = z.object({ done: z.literal(true) }).safeParse(await request('/api/generate', http, { model, keep_alive: 0, stream: false }))
  if (!result.success) throw new AiError('AI_RESPONSE')
  const after = await listLoadedOllamaModels(http)
  if (after.some(m => m.name === model)) throw new AiError('AI_UNAVAILABLE')
}
