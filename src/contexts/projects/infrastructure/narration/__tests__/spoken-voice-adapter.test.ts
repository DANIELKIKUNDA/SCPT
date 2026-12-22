import { expect, it, vi } from 'vitest'
import { defaultSpeech } from '../../../../../shared/speech'
import { SpokenVoiceAdapter } from '../spoken-voice-adapter'

it('prépare le texte et chaque scène sans perdre le rythme ni les repères', async () => {
  const generate = vi.fn(async () => ({ cheminRelatif: 'a', dureeMs: 1, checksum: 'c' }))
  const scenes = [{ id: 's#0', text: 'x = 72', rhythm: 'classe', internal: true }]
  await new SpokenVoiceAdapter({ generate }, defaultSpeech).generate({ texte: 'x = 72', voixId: 'v', scenes })
  expect(generate).toHaveBeenCalledWith({ texte: 'x égale septante-deux', voixId: 'v', scenes: [{ ...scenes[0], text: 'x égale septante-deux' }] })
})
it('n’envoie jamais un texte vide au moteur', async () => {
  const generate = vi.fn(async () => ({ cheminRelatif: 'a', dureeMs: 1, checksum: 'c' }))
  await new SpokenVoiceAdapter({ generate }, defaultSpeech).generate({ texte: '()', voixId: 'v' })
  expect(generate).toHaveBeenCalledWith(expect.objectContaining({ texte: '()' }))
})
