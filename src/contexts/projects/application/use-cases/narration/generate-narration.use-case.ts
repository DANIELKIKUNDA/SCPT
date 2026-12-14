import { isKokoroVoice } from '../../../../../shared/narration-voices'
import type { PisteNarration } from '../../../domain/aggregates/piste-narration'
import type { PisteNarrationRepository } from '../../../domain/repositories/piste-narration.repository'
import type { GenerationVoixPort, GeneratedVoiceFile } from '../../ports/generation-voix.port'

export interface GenerateNarrationInput {
  track: PisteNarration
  texte: string
  voixId: string
  sceneId?: string | null
  signal?: AbortSignal
  scenes?: Array<{ id: string; text: string }>
  onGenerated?: (audio: GeneratedVoiceFile) => void
}

export class GenerateNarrationUseCase {
  constructor(
    private readonly repository: PisteNarrationRepository,
    private readonly generationVoix: GenerationVoixPort
  ) {}

  async execute(input: GenerateNarrationInput): Promise<PisteNarration> {
    const texte = input.texte.trim()
    if (!texte) throw new Error('EMPTY_TEXT')
    const generated = await this.generationVoix.generate({
      texte,
      voixId: input.voixId,
      signal: input.signal,
      scenes: input.scenes
    })
    const updated = input.track.addTake({
      texte,
      sceneId: input.sceneId ?? null,
      fichierAudio: generated.cheminRelatif,
      dureeMs: generated.dureeMs,
      statut: 'generee',
      source: isKokoroVoice(input.voixId) ? 'kokoro' : 'piper',
      voixId: input.voixId,
      checksum: generated.checksum
    })
    await this.repository.save(updated)
    input.onGenerated?.(generated)
    return updated
  }
}
