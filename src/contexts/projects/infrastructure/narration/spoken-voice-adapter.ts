import type { GenerateVoiceInput, GeneratedVoiceFile, GenerationVoixPort } from '../../application/ports/generation-voix.port'
import { phonetic, speak, type SpeechSettings } from '../../../../shared/speech'

/** Prépare la lecture avant n’importe quel moteur vocal. La prise conserve le texte d’origine. */
export class SpokenVoiceAdapter implements GenerationVoixPort {
  constructor(private readonly engine: GenerationVoixPort, private readonly settings: SpeechSettings) {}
  generate(input: GenerateVoiceInput): Promise<GeneratedVoiceFile> {
    const read = (text: string): string => (this.settings.enabled ? phonetic(speak(text, this.settings)) : text).trim() || text
    return this.engine.generate({ ...input, texte: read(input.texte), scenes: input.scenes?.map(scene => ({ ...scene, text: read(scene.text) })) })
  }
}
