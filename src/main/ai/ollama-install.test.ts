// @vitest-environment node
import { describe, expect, it, vi } from 'vitest'
import { installVerifiedOllamaModel } from './ollama-install'
const digest = 'a'.repeat(64)
const input = { model: 'small:1b', digest }
const signal = () => new AbortController().signal
const answer = (payload: unknown) => new Response(JSON.stringify(payload))
describe('Installation volontaire Ollama, manifeste', () => {
  it('récupère uniquement le tag demandé et vérifie le manifeste avant de retourner réussite', async () => {
    const http = vi.fn<typeof fetch>().mockResolvedValueOnce(answer({models:[]})).mockResolvedValueOnce(answer({status:'success'})).mockResolvedValueOnce(answer({models:[{name:input.model,digest}]}))
    expect(await installVerifiedOllamaModel(input, signal(), http)).toEqual({...input,alreadyInstalled:false})
    expect(http.mock.calls[1][0]).toBe('http://127.0.0.1:11434/api/pull')
    expect(JSON.parse(String(http.mock.calls[1][1]?.body))).toEqual({model:input.model,stream:false})
    expect(http.mock.calls[1][1]?.redirect).toBe('error')
    expect(http.mock.calls[1][1]?.headers).not.toHaveProperty('Authorization')
  })
  it('ne télécharge pas un modèle déjà vérifié', async () => {
    const http = vi.fn<typeof fetch>().mockResolvedValue(answer({models:[{name:input.model,digest:'sha256:'+digest}]}))
    expect(await installVerifiedOllamaModel(input,signal(),http)).toMatchObject({alreadyInstalled:true})
    expect(http).toHaveBeenCalledTimes(1)
  })
  it('ne remplace pas un tag installé avec une autre empreinte', async () => {
    const http = vi.fn<typeof fetch>().mockResolvedValue(answer({models:[{name:input.model,digest:'b'.repeat(64)}]}))
    await expect(installVerifiedOllamaModel(input,signal(),http)).rejects.toMatchObject({code:'AI_DIGEST'})
    expect(http).toHaveBeenCalledTimes(1)
  })
  it('ne certifie pas une empreinte différente après pull', async () => {
    const http = vi.fn<typeof fetch>().mockResolvedValueOnce(answer({models:[]})).mockResolvedValueOnce(answer({status:'success'})).mockResolvedValueOnce(answer({models:[{name:input.model,digest:'b'.repeat(64)}]}))
    await expect(installVerifiedOllamaModel(input,signal(),http)).rejects.toMatchObject({code:'AI_DIGEST'})
  })
  it.each([{model:'https://example.test',digest}, {model:'no-tag',digest}, {model:'small:1b',digest:'bad'}])('refuse les paramètres invalides avant tout appel', async bad => {
    const http = vi.fn<typeof fetch>()
    await expect(installVerifiedOllamaModel(bad,signal(),http)).rejects.toMatchObject({code:'AI_RESPONSE'})
    expect(http).not.toHaveBeenCalled()
  })
  it('respecte une annulation avant toute requête', async () => {
    const controller = new AbortController(); controller.abort()
    const http = vi.fn<typeof fetch>()
    await expect(installVerifiedOllamaModel(input,controller.signal,http)).rejects.toMatchObject({code:'AI_CANCELLED'})
    expect(http).not.toHaveBeenCalled()
  })
})
