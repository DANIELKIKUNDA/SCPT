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
})
