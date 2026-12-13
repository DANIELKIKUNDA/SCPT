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
  architecture?: string
  availableDiskMiB?: number
  busy: boolean
  requestsRemaining: number
  outputTokensRemaining?: number
  remoteAttempts?: number
  localAttempts?: number
  dailyRemoteBudget?: { dateUtc: string; attemptsRemaining: number; outputTokensRemaining: number; available: boolean }
}
export interface AiUsage { inputTokens: number; outputTokens: number; totalTokens?: number }
export interface AiAnswer { provider: AiProvider; model: string; answer: string; usage?: AiUsage }
export interface AiLoadedModel { name: string; sizeBytes?: number; vramBytes?: number }

export interface AiLocalModels { models: string[] }

export interface AiPreferences { provider: AiProvider; model: string; profile: AiProfile }

export interface AiOllamaInstall { model: string; digest: string }
