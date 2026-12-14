export const kokoroIds = ['fr_FR-kokoro-siwis', 'fr_FR-kokoro-studio', 'fr_FR-kokoro-michael'] as const
export const voiceIds = ['fr_FR-siwis-medium', 'fr_FR-mls-claire', 'fr_FR-mls-grave', ...kokoroIds] as const
export function isKokoroVoice(id: string): boolean {
  return kokoroIds.some(value => value === id)
}
export function kokoroLabel(id: string | null | undefined): string {
  if (id === 'fr_FR-kokoro-studio') return 'Siwis Studio'
  if (id === 'fr_FR-kokoro-michael') return 'Michael'
  return 'Kokoro'
}
