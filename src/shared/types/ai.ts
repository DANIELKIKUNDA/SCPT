export type AiProvider = 'gemini' | 'local'
export interface AiConnection { provider: AiProvider; model: string; prompt: string }
export interface AiStatus {
  keyConfigured: boolean
  keyPersisted: boolean
  secureStorage: boolean
  totalRamMiB: number
  availableRamMiB: number
  logicalCpus: number
  busy: boolean
  requestsRemaining: number
}
export interface AiAnswer { provider: AiProvider; model: string; answer: string }
