import type { AiProfile } from './ai-policy'
import type { AiProvider, AiRemoteProvider } from './ai-providers'
export type { AiProvider, AiRemoteProvider, AiLocalProvider } from './ai-providers'
export interface AiConnection { provider: AiProvider; model: string; prompt: string; profile?: AiProfile }
export interface AiStatus {
  keyConfigured: boolean
  keyPersisted: boolean
  providerKeys?: Record<AiRemoteProvider, { configured: boolean; persisted: boolean }>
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
