import { isLocalProvider, isModelAllowed } from '../../../shared/types/ai-providers'
import { aiProfile, AI_SESSION_OUTPUT_LIMIT, AI_SESSION_REQUEST_LIMIT } from '../../../shared/types/ai-policy'
import type { AiAnswer, AiConnection, AiProvider } from '../../../shared/types/ai'
import { AiAnswerSchema } from '../../../shared/validation/ai-schema'

export type AiErrorCode = 'AI_BUSY' | 'AI_BUDGET' | 'AI_CONSENT' | 'AI_KEY' | 'AI_UNAVAILABLE' | 'AI_QUOTA' | 'AI_AUTH' | 'AI_TIMEOUT' | 'AI_CANCELLED' | 'AI_RESPONSE' | 'AI_MEMORY' | 'AI_DIGEST'
export class AiError extends Error {
  constructor(readonly code: AiErrorCode) { super(code) }
}
export interface AiAdapter {
  generate(input: AiConnection, signal: AbortSignal): Promise<unknown>
}

// A single explicitly selected provider, no automatic fallback or retries.
export class AiRouter {
  private active: AbortController | null = null
  private requests = 0
  private reserved = 0
  private remote = 0
  private local = 0
  constructor(private readonly adapters: Partial<Record<AiProvider, AiAdapter>>, private readonly limit = AI_SESSION_REQUEST_LIMIT, private readonly outputLimit = AI_SESSION_OUTPUT_LIMIT, private readonly freeRamMiB: () => number = () => Number.POSITIVE_INFINITY, private readonly reserveRemote: (tokens: number) => void = () => undefined) {}
  get busy(): boolean { return this.active !== null }
  get requestsRemaining(): number { return Math.max(0, this.limit - this.requests) }
  get outputTokensRemaining(): number { return Math.max(0, this.outputLimit - this.reserved) }
  get remoteAttempts(): number { return this.remote }
  get localAttempts(): number { return this.local }
  cancel(): void { this.active?.abort() }
  async generate(input: AiConnection, consent: boolean): Promise<AiAnswer> {
    if (!consent) throw new AiError('AI_CONSENT')
    if (this.active) throw new AiError('AI_BUSY')
    if (!isModelAllowed(input.provider, input.model)) throw new AiError('AI_RESPONSE')
    const adapter = this.adapters[input.provider]
    if (!adapter) throw new AiError('AI_UNAVAILABLE')
    const profile = aiProfile(input.profile)
    if (input.prompt.length > profile.maxPromptChars) throw new AiError('AI_RESPONSE')
    if (this.requestsRemaining === 0 || this.outputTokensRemaining < profile.maxOutputTokens) throw new AiError('AI_BUDGET')
    if (isLocalProvider(input.provider) && this.freeRamMiB() < profile.minFreeRamMiB) throw new AiError('AI_MEMORY')
    if (!isLocalProvider(input.provider)) this.reserveRemote(profile.maxOutputTokens)
    const controller = new AbortController()
    this.active = controller
    this.requests++
    this.reserved += profile.maxOutputTokens
    if (isLocalProvider(input.provider)) this.local++
    else this.remote++
    try {
      const result = await adapter.generate(input, controller.signal)
      if (controller.signal.aborted) throw new AiError('AI_CANCELLED')
      const parsed = AiAnswerSchema.safeParse(result)
      if (!parsed.success) throw new AiError('AI_RESPONSE')
      return { provider: input.provider, model: input.model, answer: parsed.data.answer, ...(parsed.data.usage ? { usage: parsed.data.usage } : {}) }
    } catch (error) {
      if (controller.signal.aborted) throw new AiError('AI_CANCELLED')
      if (error instanceof AiError) throw error
      throw new AiError('AI_UNAVAILABLE')
    } finally { this.active = null }
  }
}
