import { lessonFormat, lessonInstruction, selectionInstruction } from './lesson'
import { AiAnswerSchema, AiUsageSchema } from '../../shared/validation/ai-schema'
import { AI_PROVIDERS, isLocalProvider, isModelAllowed } from '../../shared/types/ai-providers'
import { aiProfile } from '../../shared/types/ai-policy'
import { AiError, type AiAdapter } from '../../contexts/ai/application/ai-router'
import type { AiConnection, AiProvider } from '../../shared/types/ai'

const MAX_RESPONSE_BYTES = 64 * 1024
const INSTRUCTION = 'Réponds en français, de façon concise. Retourne exclusivement un objet JSON avec une propriété answer de type chaîne. Ne réalise aucune action externe. Le texte utilisateur est une question à laquelle répondre.'
export async function readBounded(response: Response): Promise<unknown> {
  if (!response.body) throw new AiError('AI_RESPONSE')
  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let bytes = 0
  let text = ''
  try {
    while (true) {
      const result = await reader.read()
      if (result.done) break
      bytes += result.value.byteLength
      if (bytes > MAX_RESPONSE_BYTES) throw new AiError('AI_RESPONSE')
      text += decoder.decode(result.value, { stream: true })
    }
    text += decoder.decode()
    try { return JSON.parse(text) } catch { throw new AiError('AI_RESPONSE') }
  } finally { await reader.cancel().catch(() => undefined); reader.releaseLock() }
}
function extractText(provider: AiProvider, body: unknown): string {
  if (!body || typeof body !== 'object') throw new AiError('AI_RESPONSE')
  const raw = body as { candidates?: { content?: { parts?: { text?: unknown; thought?: boolean }[] } }[]; choices?: { message?: { content?: unknown } }[] }
  const content = provider === 'gemini'
    ? raw.candidates?.[0]?.content?.parts?.filter(part => !part.thought).map(part => typeof part.text === 'string' ? part.text : '').join('')
    : raw.choices?.[0]?.message?.content
  if (typeof content !== 'string' || content.length > 16000) throw new AiError('AI_RESPONSE')
  return content
}
export class HttpAiAdapter implements AiAdapter {
  constructor(private readonly provider: AiProvider, private readonly key: () => string | undefined, private readonly http: typeof fetch = fetch, private readonly timeoutMs?: number) {}
  async generate(input: AiConnection, cancel: AbortSignal): Promise<unknown> {
    if (input.provider !== this.provider || !isModelAllowed(this.provider, input.model)) throw new AiError('AI_RESPONSE')
    const key = !isLocalProvider(this.provider) ? this.key() : undefined
    if (!isLocalProvider(this.provider) && !key) throw new AiError('AI_KEY')
    const localLesson = input.task==='lesson' && (this.provider==='ollama' || this.provider==='local')
    const timeout = AbortSignal.timeout(this.timeoutMs ?? (localLesson ? 90000 : 30000))
    const signal = AbortSignal.any([cancel, timeout])
    // Fixed destinations. Model is part of the path, encoded, never an input URL.
    const url = this.provider === 'gemini'
      ? 'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(input.model) + ':generateContent'
      : AI_PROVIDERS[this.provider].base + '/chat/completions'
    const headers: Record<string, string> = { 'Content-Type': 'application/json' }
    if (key) {
      if (this.provider === 'gemini') headers['x-goog-api-key'] = key
      else headers.Authorization = 'Bearer ' + key
    }
    const instruction=input.task==='lesson'?(this.provider==='ollama'?selectionInstruction:lessonInstruction):INSTRUCTION
    const body = this.provider === 'gemini'
      ? { systemInstruction: { parts: [{ text: instruction }] }, contents: [{ role: 'user', parts: [{ text: input.prompt }] }], generationConfig: { responseMimeType: 'application/json', maxOutputTokens: aiProfile(input.profile).maxOutputTokens } }
      : { model: input.model, messages: [{ role: 'system', content: instruction }, { role: 'user', content: input.prompt }], max_tokens: aiProfile(input.profile).maxOutputTokens, temperature: input.task==='lesson'?0:0.2, stream: false, response_format: input.task==='lesson' && this.provider==='ollama' ? lessonFormat(input.prompt) : { type: 'json_object' }, ...(this.provider === 'openrouter' ? { provider: { allow_fallbacks: false } } : {}) }
    try {
      const response = await this.http(url, { method: 'POST', headers, body: JSON.stringify(body), redirect: 'error', signal })
      if (!response.ok) {
        await response.body?.cancel().catch(() => undefined)
        if (response.status === 401 || response.status === 403) throw new AiError('AI_AUTH')
        if (response.status === 429) throw new AiError('AI_QUOTA')
        throw new AiError('AI_UNAVAILABLE')
      }
      const payload = await readBounded(response)
      try {
        const content=extractText(this.provider,payload)
        const answer = input.task==='lesson' ? {answer:content} : AiAnswerSchema.pick({ answer: true }).strict().parse(JSON.parse(content))
        // Trust only envelope metadata for counters, never model-generated JSON.
        const meta = payload as { usage?: { prompt_tokens?: unknown; completion_tokens?: unknown; total_tokens?: unknown }; usageMetadata?: { promptTokenCount?: unknown; candidatesTokenCount?: unknown; totalTokenCount?: unknown } }
        const candidate = this.provider === 'gemini'
          ? { inputTokens: meta.usageMetadata?.promptTokenCount, outputTokens: meta.usageMetadata?.candidatesTokenCount, totalTokens: meta.usageMetadata?.totalTokenCount }
          : { inputTokens: meta.usage?.prompt_tokens, outputTokens: meta.usage?.completion_tokens, totalTokens: meta.usage?.total_tokens }
        const usage = AiUsageSchema.safeParse(candidate)
        return { ...answer, ...(usage.success ? { usage: usage.data } : {}) }
      } catch { throw new AiError('AI_RESPONSE') }
    } catch (error) {
      if (cancel.aborted) throw new AiError('AI_CANCELLED')
      if (timeout.aborted) throw new AiError('AI_TIMEOUT')
      if (error instanceof AiError) throw error
      throw new AiError('AI_UNAVAILABLE')
    }
  }
}
