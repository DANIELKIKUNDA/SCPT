import type { AiAnswer, AiConnection, AiProvider } from '../../../shared/types/ai'
import { AiAnswerSchema } from '../../../shared/validation/ai-schema'

export type AiErrorCode = 'AI_BUSY' | 'AI_BUDGET' | 'AI_CONSENT' | 'AI_KEY' | 'AI_UNAVAILABLE' | 'AI_QUOTA' | 'AI_AUTH' | 'AI_TIMEOUT' | 'AI_CANCELLED' | 'AI_RESPONSE'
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
  constructor(private readonly adapters: Record<AiProvider, AiAdapter>, private readonly limit = 10) {}
  get busy(): boolean { return this.active !== null }
  get requestsRemaining(): number { return Math.max(0, this.limit - this.requests) }
  cancel(): void { this.active?.abort() }
  async generate(input: AiConnection, consent: boolean): Promise<AiAnswer> {
    if (!consent) throw new AiError('AI_CONSENT')
    if (this.active) throw new AiError('AI_BUSY')
    if (this.requestsRemaining === 0) throw new AiError('AI_BUDGET')
    const controller = new AbortController()
    this.active = controller
    this.requests++
    try {
      const result = await this.adapters[input.provider].generate(input, controller.signal)
      if (controller.signal.aborted) throw new AiError('AI_CANCELLED')
      const parsed = AiAnswerSchema.safeParse(result)
      if (!parsed.success) throw new AiError('AI_RESPONSE')
      return { provider: input.provider, model: input.model, answer: parsed.data.answer }
    } catch (error) {
      if (controller.signal.aborted) throw new AiError('AI_CANCELLED')
      if (error instanceof AiError) throw error
      throw new AiError('AI_UNAVAILABLE')
    } finally { this.active = null }
  }
}
