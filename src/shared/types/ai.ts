import type { AiProfile } from './ai-policy'
export type AiProvider = 'gemini' | 'local'
export interface AiConnection { provider: AiProvider; model: string; prompt: string; profile?: AiProfile }
export interface AiStatus {
  keyConfigured: boolean
  keyPersisted: boolean
  secureStorage: boolean
  totalRamMiB: number
  availableRamMiB: number
  logicalCpus: number
  busy: boolean
  requestsRemaining: number
  outputTokensRemaining?: number
  remoteAttempts?: number
  localAttempts?: number
}
export interface AiAnswer { provider: AiProvider; model: string; answer: string }

export interface AiLocalModels { models: string[] }
