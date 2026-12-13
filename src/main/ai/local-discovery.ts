import { AI_PROVIDERS, isModelAllowed, type AiLocalProvider } from '../../shared/types/ai-providers'
import { z } from 'zod'
import { AiError } from '../../contexts/ai/application/ai-router'
import type { AiLocalModels } from '../../shared/types/ai'
import { readBounded } from './http-adapter'

const modelList = z.object({ data: z.array(z.object({ id: z.string().min(1).max(4096) })).max(100) })

/** Explicit, no inference, no key and no data from a project. Fixed localhost only. */
export async function discoverLocalModels(http: typeof fetch = fetch, provider: AiLocalProvider = 'local'): Promise<AiLocalModels> {
  const signal = AbortSignal.timeout(5000)
  try {
    const response = await http(AI_PROVIDERS[provider].base + '/models', { method: 'GET', redirect: 'error', signal })
    if (!response.ok) {
      await response.body?.cancel().catch(() => undefined)
      throw new AiError('AI_UNAVAILABLE')
    }
    const result = modelList.safeParse(await readBounded(response))
    if (!result.success) throw new AiError('AI_RESPONSE')
    return { models: [...new Set(result.data.data.map(model => model.id).filter(id => isModelAllowed(provider, id)))] }
  } catch (error) {
    if (signal.aborted) throw new AiError('AI_TIMEOUT')
    if (error instanceof AiError) throw error
    throw new AiError('AI_UNAVAILABLE')
  }
}
