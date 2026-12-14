export interface GeneratedVoiceFile {
  cheminRelatif: string
  dureeMs: number
  checksum: string
  sceneTimings?: Array<{ sceneId: string; dureeMs: number }>
}

export interface GenerateVoiceInput {
  texte: string
  voixId: string
  signal?: AbortSignal
  scenes?: Array<{ id: string; text: string }>
}

export interface GenerationVoixPort {
  generate(input: GenerateVoiceInput): Promise<GeneratedVoiceFile>
}
