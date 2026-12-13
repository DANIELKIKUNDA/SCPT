// @vitest-environment node
import { describe, expect, it, vi } from 'vitest'
import { listLoadedOllamaModels, releaseOllamaModel } from './ollama-lifecycle'
const reply = (value: unknown) => new Response(JSON.stringify(value))
describe('Phase 15 — mémoire Ollama', () => {
  it('lit uniquement la boucle locale, filtre les noms et ne transmet pas de clé', async () => {
    const http = vi.fn<typeof fetch>().mockResolvedValue(reply({ models: [{ name: 'qwen:1b', size: 1000 }, { name: '/private/file' }] }))
    expect(await listLoadedOllamaModels(http)).toEqual([{ name: 'qwen:1b', sizeBytes: 1000 }])
    expect(http.mock.calls[0][0]).toBe('http://127.0.0.1:11434/api/ps')
    expect(http.mock.calls[0][1]).not.toHaveProperty('headers')
  })
  it('demande un déchargement seulement pour un modèle chargé et vérifie sa disparition', async () => {
    const http = vi.fn<typeof fetch>().mockResolvedValueOnce(reply({ models: [{ name: 'qwen:1b' }, { name: 'other:1b' }] })).mockResolvedValueOnce(reply({ done: true })).mockResolvedValueOnce(reply({ models: [{ name: 'other:1b' }] }))
    await releaseOllamaModel('qwen:1b', http)
    expect(http).toHaveBeenCalledTimes(3)
    expect(http.mock.calls[1][0]).toBe('http://127.0.0.1:11434/api/generate')
    expect(JSON.parse(String(http.mock.calls[1][1]?.body))).toEqual({ model: 'qwen:1b', keep_alive: 0, stream: false })
    expect(http.mock.calls[1][1]?.redirect).toBe('error')
  })
  it('ne touche pas à un modèle non chargé', async () => {
    const http = vi.fn<typeof fetch>().mockResolvedValue(reply({ models: [] }))
    await expect(releaseOllamaModel('qwen:1b', http)).rejects.toMatchObject({ code: 'AI_UNAVAILABLE' })
    expect(http).toHaveBeenCalledTimes(1)
  })
  it('ne déclare pas de succès si le modèle reste chargé', async () => {
    const http = vi.fn<typeof fetch>().mockResolvedValueOnce(reply({ models: [{ name: 'qwen:1b' }] })).mockResolvedValueOnce(reply({ done: true })).mockResolvedValueOnce(reply({ models: [{ name: 'qwen:1b' }] }))
    await expect(releaseOllamaModel('qwen:1b', http)).rejects.toMatchObject({ code: 'AI_UNAVAILABLE' })
  })
})
