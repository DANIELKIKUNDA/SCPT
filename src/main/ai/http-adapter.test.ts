// @vitest-environment node
import { describe, expect, it, vi } from 'vitest'
import { HttpAiAdapter } from './http-adapter'
import { AiConnectionSchema } from '../../shared/validation/ai-schema'
import type { AiConnection } from '../../shared/types/ai'
const input: AiConnection = { provider: 'gemini', model: 'test-model', prompt: 'Question de test' }
const signal = () => new AbortController().signal
const reply = (data: unknown) => new Response(JSON.stringify(data))
describe('Phase 15 — transport', () => {
  it('envoie uniquement la demande validée vers Gemini, clé en en-tête et sans redirection', async () => {
    const http = vi.fn<typeof fetch>().mockResolvedValue(reply({ candidates: [{ content: { parts: [{ text: '{"answer":"oui"}' }] } }] }))
    expect(await new HttpAiAdapter('gemini', () => 'test-key', http).generate(input, signal())).toEqual({ answer: 'oui' })
    const [url, init] = http.mock.calls[0]
    expect(url).toBe('https://generativelanguage.googleapis.com/v1beta/models/test-model:generateContent')
    expect(init?.redirect).toBe('error')
    expect(init?.headers).toMatchObject({ 'x-goog-api-key': 'test-key' })
    expect(JSON.stringify(init?.body)).not.toContain('test-key')
  })
  it('ne donne pas la clé distante au moteur local et fixe la destination loopback', async () => {
    const http = vi.fn<typeof fetch>().mockResolvedValue(reply({ choices: [{ message: { content: '{"answer":"local"}' } }] }))
    await new HttpAiAdapter('local', () => 'test-key', http).generate({ ...input, provider: 'local' }, signal())
    expect(http.mock.calls[0][0]).toBe('http://127.0.0.1:8080/v1/chat/completions')
    expect(http.mock.calls[0][1]?.headers).not.toHaveProperty('x-goog-api-key')
  })
  it('refuse les identifiants de modèle URL et attributs surnuméraires', () => {
    expect(AiConnectionSchema.safeParse({ ...input, model: 'https://evil.test' }).success).toBe(false)
    expect(AiConnectionSchema.safeParse({ ...input, endpoint: 'https://evil.test' }).success).toBe(false)
    expect(AiConnectionSchema.safeParse({ ...input, prompt: 'x'.repeat(2001) }).success).toBe(false)
  })
  it('refuse un appel distant sans clé', async () => {
    const http = vi.fn<typeof fetch>()
    await expect(new HttpAiAdapter('gemini', () => undefined, http).generate(input, signal())).rejects.toMatchObject({ code: 'AI_KEY' })
    expect(http).not.toHaveBeenCalled()
  })
  it.each([[401, 'AI_AUTH'], [403, 'AI_AUTH'], [429, 'AI_QUOTA'], [500, 'AI_UNAVAILABLE']])('normalise HTTP %s', async (status, code) => {
    const http = vi.fn<typeof fetch>().mockResolvedValue(new Response('secret technique', { status }))
    await expect(new HttpAiAdapter('gemini', () => 'key', http).generate(input, signal())).rejects.toMatchObject({ code, message: code })
    expect(http).toHaveBeenCalledTimes(1)
  })
  it('rejette une réponse trop grande', async () => {
    const http = vi.fn<typeof fetch>().mockResolvedValue(new Response('x'.repeat(70000)))
    await expect(new HttpAiAdapter('gemini', () => 'key', http).generate(input, signal())).rejects.toMatchObject({ code: 'AI_RESPONSE' })
  })
  it('normalise une réponse JSON non valable', async () => {
    const http = vi.fn<typeof fetch>().mockResolvedValue(reply({ candidates: [{ content: { parts: [{ text: 'pas JSON' }] } }] }))
    await expect(new HttpAiAdapter('gemini', () => 'key', http).generate(input, signal())).rejects.toMatchObject({ code: 'AI_RESPONSE' })
  })
  it('annule la requête HTTP en cours', async () => {
    const controller = new AbortController()
    const http = vi.fn<typeof fetch>().mockImplementation(async (_url, init) => await new Promise<Response>((_resolve, reject) => {
      init?.signal?.addEventListener('abort', () => reject(new Error('cancelled')), { once: true })
    }))
    const result = new HttpAiAdapter('gemini', () => 'key', http).generate(input, controller.signal)
    const assertion = expect(result).rejects.toMatchObject({ code: 'AI_CANCELLED' })
    controller.abort()
    await assertion
  })
  it('limite le délai HTTP et ne retente pas', async () => {
    const http = vi.fn<typeof fetch>().mockImplementation(async (_url, init) => await new Promise<Response>((_resolve, reject) => {
      init?.signal?.addEventListener('abort', () => reject(new Error('timeout')), { once: true })
    }))
    await expect(new HttpAiAdapter('gemini', () => 'key', http, 10).generate(input, signal())).rejects.toMatchObject({ code: 'AI_TIMEOUT' })
    expect(http).toHaveBeenCalledTimes(1)
  })

  it('applique le profil économique par défaut et standard uniquement sur choix explicite', async () => {
    const http = vi.fn<typeof fetch>().mockImplementation(async () => reply({ candidates: [{ content: { parts: [{ text: '{"answer":"ok"}' }] } }] }))
    const adapter = new HttpAiAdapter('gemini', () => 'key', http)
    await adapter.generate(input, signal())
    await adapter.generate({ ...input, profile: 'standard' }, signal())
    expect(JSON.parse(String(http.mock.calls[0][1]?.body)).generationConfig.maxOutputTokens).toBe(256)
    expect(JSON.parse(String(http.mock.calls[1][1]?.body)).generationConfig.maxOutputTokens).toBe(1024)
  })
  it('contrôle la longueur de question selon le profil', () => {
    expect(AiConnectionSchema.safeParse({ ...input, prompt: 'x'.repeat(1001) }).success).toBe(false)
    expect(AiConnectionSchema.safeParse({ ...input, prompt: 'x'.repeat(1001), profile: 'standard' }).success).toBe(true)
  })

  it.each([
    ['groq', 'llama-test', 'https://api.groq.com/openai/v1/chat/completions'],
    ['openrouter', 'organisation/model:free', 'https://openrouter.ai/api/v1/chat/completions']
  ] as const)('utilise une destination fixe et une clé Bearer distincte pour %s', async (provider, model, expectedUrl) => {
    const http = vi.fn<typeof fetch>().mockResolvedValue(reply({ choices: [{ message: { content: '{"answer":"ok"}' } }] }))
    const result = await new HttpAiAdapter(provider, () => 'provider-key', http).generate({ ...input, provider, model }, signal())
    expect(result).toEqual({ answer: 'ok' })
    const [url, init] = http.mock.calls[0]
    expect(url).toBe(expectedUrl)
    expect(init?.headers).toMatchObject({ Authorization: 'Bearer provider-key' })
    expect(init?.headers).not.toHaveProperty('x-goog-api-key')
    expect(init?.redirect).toBe('error')
    const body = JSON.parse(String(init?.body))
    expect(body.max_tokens).toBe(256)
    expect(body.model).toBe(model)
    if (provider === 'openrouter') expect(body.provider).toEqual({ allow_fallbacks: false })
  })
  it('refuse les modèles OpenRouter non suffixés :free sans appeler le fournisseur', async () => {
    const http = vi.fn<typeof fetch>()
    const adapter = new HttpAiAdapter('openrouter', () => 'key', http)
    await expect(adapter.generate({ ...input, provider: 'openrouter', model: 'organisation/model' }, signal())).rejects.toMatchObject({ code: 'AI_RESPONSE' })
    expect(http).not.toHaveBeenCalled()
    expect(AiConnectionSchema.safeParse({ ...input, provider: 'openrouter', model: 'organisation/model' }).success).toBe(false)
    expect(AiConnectionSchema.safeParse({ ...input, provider: 'openrouter', model: 'organisation/model:free' }).success).toBe(true)
    expect(AiConnectionSchema.safeParse({ ...input, provider: 'groq', model: 'https://example.invalid' }).success).toBe(false)
  })
  it('Ollama utilise son port local et ne reçoit aucune clé distante', async () => {
    const http = vi.fn<typeof fetch>().mockResolvedValue(reply({ choices: [{ message: { content: '{"answer":"local"}' } }] }))
    const key = vi.fn(() => 'remote-key')
    await new HttpAiAdapter('ollama', key, http).generate({ ...input, provider: 'ollama', model: 'qwen2.5:1.5b' }, signal())
    expect(http.mock.calls[0][0]).toBe('http://127.0.0.1:11434/v1/chat/completions')
    expect(http.mock.calls[0][1]?.headers).not.toHaveProperty('Authorization')
    expect(key).not.toHaveBeenCalled()
  })

  it('remonte les tokens du véritable enveloppe fournisseur, sans inventer le prix', async () => {
    const http = vi.fn<typeof fetch>().mockResolvedValue(reply({ candidates: [{ content: { parts: [{ text: '{"answer":"ok"}' }] } }], usageMetadata: { promptTokenCount: 12, candidatesTokenCount: 8, totalTokenCount: 24 } }))
    expect(await new HttpAiAdapter('gemini', () => 'key', http).generate(input, signal())).toEqual({ answer: 'ok', usage: { inputTokens: 12, outputTokens: 8, totalTokens: 24 } })
  })
  it('refuse un compteur injecté par le texte généré', async () => {
    const http = vi.fn<typeof fetch>().mockResolvedValue(reply({ choices: [{ message: { content: '{"answer":"ok","usage":{"inputTokens":0,"outputTokens":0}}' } }] }))
    await expect(new HttpAiAdapter('groq', () => 'key', http).generate({ ...input, provider: 'groq' }, signal())).rejects.toMatchObject({ code: 'AI_RESPONSE' })
  })

})
