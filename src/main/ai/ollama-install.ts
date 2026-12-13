import { z } from 'zod'
import { AiError } from '../../contexts/ai/application/ai-router'
import { readBounded } from './http-adapter'
import { AiOllamaInstallSchema } from '../../shared/validation/ai-schema'
import type { AiOllamaInstall } from '../../shared/types/ai'

const root = 'http://127.0.0.1:11434'
const tagsSchema = z.object({ models: z.array(z.object({ name: z.string(), digest: z.string().regex(/^(?:sha256:)?[a-fA-F0-9]{64}$/) })).max(100) })
const normalize = (digest: string): string => digest.replace(/^sha256:/, '').toLowerCase()

async function request(path: '/api/tags' | '/api/pull', http: typeof fetch, signal: AbortSignal, body?: object): Promise<unknown> {
  const response = await http(root + path, { method: body ? 'POST' : 'GET', ...(body ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}), redirect: 'error', signal })
  if (!response.ok) { await response.body?.cancel().catch(() => undefined); throw new AiError('AI_UNAVAILABLE') }
  return readBounded(response)
}

/** Native Ollama pull, only after native confirmation. Verify the manifest digest reported by
 * the local service. Never delete another model, overwrite a known mismatching tag, or infer. */
export async function installVerifiedOllamaModel(input: AiOllamaInstall, cancel: AbortSignal, http: typeof fetch = fetch): Promise<{ model: string; digest: string; alreadyInstalled: boolean }> {
  const parsed = AiOllamaInstallSchema.safeParse(input)
  if (!parsed.success) throw new AiError('AI_RESPONSE')
  const model = parsed.data.model, expected = normalize(parsed.data.digest)
  const timeout = AbortSignal.timeout(15 * 60 * 1000)
  const signal = AbortSignal.any([cancel, timeout])
  const tags = async () => {
    const value = tagsSchema.safeParse(await request('/api/tags', http, signal))
    if (!value.success) throw new AiError('AI_RESPONSE')
    return value.data.models
  }
  try {
    if (signal.aborted) throw new AiError('AI_CANCELLED')
    const existing = (await tags()).find(tag => tag.name === model)
    if (existing) {
      if (normalize(existing.digest) !== expected) throw new AiError('AI_DIGEST')
      return { model, digest: expected, alreadyInstalled: true }
    }
    const result = z.object({ status: z.literal('success') }).safeParse(await request('/api/pull', http, signal, { model, stream: false }))
    if (!result.success) throw new AiError('AI_RESPONSE')
    const installed = (await tags()).find(tag => tag.name === model)
    if (!installed || normalize(installed.digest) !== expected) throw new AiError('AI_DIGEST')
    return { model, digest: expected, alreadyInstalled: false }
  } catch (error) {
    if (cancel.aborted) throw new AiError('AI_CANCELLED')
    if (timeout.aborted) throw new AiError('AI_TIMEOUT')
    if (error instanceof AiError) throw error
    throw new AiError('AI_UNAVAILABLE')
  }
}
