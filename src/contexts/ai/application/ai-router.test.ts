import { describe, expect, it, vi } from 'vitest'
import { AiRouter } from './ai-router'
import type { AiConnection } from '../../../shared/types/ai'

const remote: AiConnection = { provider: 'gemini', model: 'test-model', prompt: 'Bonjour' }
function setup(limit = 10) {
  const gemini = { generate: vi.fn(async () => ({ answer: 'Bonjour' })) }
  const local = { generate: vi.fn(async () => ({ answer: 'Local' })) }
  const router = new AiRouter({ gemini, local }, limit)
  return { router, gemini, local }
}
describe('Phase 15 — routeur IA', () => {
  it('refuse sans accord, sans consommer la limite', async () => {
    const { router, gemini } = setup()
    await expect(router.generate(remote, false)).rejects.toMatchObject({ code: 'AI_CONSENT' })
    expect(gemini.generate).not.toHaveBeenCalled()
    expect(router.requestsRemaining).toBe(10)
  })
  it('choisit uniquement le moteur demandé', async () => {
    const { router, gemini, local } = setup()
    expect(await router.generate({ ...remote, provider: 'local' }, true)).toEqual({ provider: 'local', model: 'test-model', answer: 'Local' })
    expect(gemini.generate).not.toHaveBeenCalled()
    expect(local.generate).toHaveBeenCalledTimes(1)
  })
  it('ne bascule pas après une erreur', async () => {
    const { router, gemini, local } = setup()
    gemini.generate.mockRejectedValueOnce(new Error('secret'))
    await expect(router.generate(remote, true)).rejects.toMatchObject({ code: 'AI_UNAVAILABLE', message: 'AI_UNAVAILABLE' })
    expect(local.generate).not.toHaveBeenCalled()
    expect(router.busy).toBe(false)
  })
  it('refuse une réponse structurellement invalide', async () => {
    const { router, gemini } = setup()
    gemini.generate.mockResolvedValueOnce({ answer: '' })
    await expect(router.generate(remote, true)).rejects.toMatchObject({ code: 'AI_RESPONSE' })
  })
  it('applique une limite de session sans retry', async () => {
    const { router, gemini } = setup(1)
    await router.generate(remote, true)
    await expect(router.generate(remote, true)).rejects.toMatchObject({ code: 'AI_BUDGET' })
    expect(gemini.generate).toHaveBeenCalledTimes(1)
  })
  it('refuse la concurrence et annule le travail actif', async () => {
    const { router, gemini } = setup()
    let finish!: (value: { answer: string }) => void
    gemini.generate.mockImplementationOnce(() => new Promise(resolve => { finish = resolve }))
    const operation = router.generate(remote, true)
    const failure = expect(operation).rejects.toMatchObject({ code: 'AI_CANCELLED' })
    await expect(router.generate(remote, true)).rejects.toMatchObject({ code: 'AI_BUSY' })
    router.cancel()
    finish({ answer: 'ne doit pas être renvoyée' })
    await failure
    expect(router.busy).toBe(false)
  })
  it('réserve le plafond, pas une estimation de consommation réelle, même après erreur', async () => {
    const { gemini, local } = setup()
    const router = new AiRouter({ gemini, local }, 10, 1024)
    gemini.generate.mockRejectedValueOnce(new Error('transport'))
    await expect(router.generate(remote, true)).rejects.toMatchObject({ code: 'AI_UNAVAILABLE' })
    expect(router.outputTokensRemaining).toBe(768)
    expect(router.remoteAttempts).toBe(1)
    await expect(router.generate({ ...remote, profile: 'standard' }, true)).rejects.toMatchObject({ code: 'AI_BUDGET' })
    expect(gemini.generate).toHaveBeenCalledTimes(1)
    await router.generate({ ...remote, provider: 'local' }, true)
    expect(router.localAttempts).toBe(1)
    expect(router.outputTokensRemaining).toBe(512)
  })
  it('refuse le local si la RAM libre est trop faible mais permet le distant', async () => {
    const { gemini, local } = setup()
    const router = new AiRouter({ gemini, local }, 10, 4096, () => 500)
    await expect(router.generate({ ...remote, provider: 'local' }, true)).rejects.toMatchObject({ code: 'AI_MEMORY' })
    expect(local.generate).not.toHaveBeenCalled()
    expect(router.outputTokensRemaining).toBe(4096)
    await router.generate(remote, true)
    expect(gemini.generate).toHaveBeenCalledOnce()
  })
  it('autorise seulement le profil économique avec 1 Go libre', async () => {
    const { gemini, local } = setup()
    const router = new AiRouter({ gemini, local }, 10, 4096, () => 1024)
    await expect(router.generate({ ...remote, provider: 'local', profile: 'standard' }, true)).rejects.toMatchObject({ code: 'AI_MEMORY' })
    await router.generate({ ...remote, provider: 'local', profile: 'eco' }, true)
    expect(local.generate).toHaveBeenCalledOnce()
  })

  it('applique la garde mémoire à Ollama aussi et ne bascule pas silencieusement', async () => {
    const { gemini, local } = setup()
    const router = new AiRouter({ gemini, local, ollama: local }, 10, 4096, () => 300)
    await expect(router.generate({ ...remote, provider: 'ollama', model: 'qwen:1b' }, true)).rejects.toMatchObject({ code: 'AI_MEMORY' })
    expect(local.generate).not.toHaveBeenCalled()
    expect(gemini.generate).not.toHaveBeenCalled()
  })
  it('refuse un fournisseur absent sans consommer le budget', async () => {
    const { router, gemini } = setup()
    await expect(router.generate({ ...remote, provider: 'groq' }, true)).rejects.toMatchObject({ code: 'AI_UNAVAILABLE' })
    expect(gemini.generate).not.toHaveBeenCalled()
    expect(router.requestsRemaining).toBe(10)
  })

  it('bloque le distant si la réservation durable échoue, sans bloquer le local', async () => {
    const { gemini, local } = setup()
    const reserve = vi.fn(() => { throw new Error('locked') })
    const router = new AiRouter({ gemini, local }, 10, 4096, () => 4096, reserve)
    await expect(router.generate(remote, true)).rejects.toThrow('locked')
    expect(gemini.generate).not.toHaveBeenCalled()
    expect(router.requestsRemaining).toBe(10)
    await router.generate({ ...remote, provider: 'local' }, true)
    expect(local.generate).toHaveBeenCalledOnce()
    expect(reserve).toHaveBeenCalledOnce()
  })

})
