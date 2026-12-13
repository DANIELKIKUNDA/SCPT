// @vitest-environment node
import { describe, expect, it, vi } from 'vitest'
import { discoverLocalModels } from './local-discovery'
describe('Phase 15 — découverte locale explicite', () => {
  it('utilise uniquement GET localhost, sans clé ni contenu, filtre les alias incompatibles et déduplique', async () => {
    const http = vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify({ data: [{ id: 'qwen-test' }, { id: 'qwen-test' }, { id: '/path/file.gguf' }] })))
    expect(await discoverLocalModels(http)).toEqual({ models: ['qwen-test'] })
    expect(http).toHaveBeenCalledTimes(1)
    expect(http.mock.calls[0][0]).toBe('http://127.0.0.1:8080/v1/models')
    expect(http.mock.calls[0][1]).toMatchObject({ method: 'GET', redirect: 'error' })
    expect(http.mock.calls[0][1]).not.toHaveProperty('body')
    expect(http.mock.calls[0][1]).not.toHaveProperty('headers')
  })
  it('rejette un serveur non compatible', async () => {
    const http = vi.fn<typeof fetch>().mockResolvedValue(new Response('{"data":[{"name":"x"}]}'))
    await expect(discoverLocalModels(http)).rejects.toMatchObject({ code: 'AI_RESPONSE' })
  })
  it('normalise une panne locale sans appel réseau alternatif', async () => {
    const http = vi.fn<typeof fetch>().mockRejectedValue(new Error('connection refused'))
    await expect(discoverLocalModels(http)).rejects.toMatchObject({ code: 'AI_UNAVAILABLE' })
    expect(http).toHaveBeenCalledTimes(1)
  })
})
