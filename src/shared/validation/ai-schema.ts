import { z } from 'zod'
import { isModelAllowed } from '../types/ai-providers'
import { aiProfile } from '../types/ai-policy'

export const AiProviderSchema = z.enum(['gemini', 'groq', 'openrouter', 'local', 'ollama'])
export const AiRemoteProviderSchema = z.enum(['gemini', 'groq', 'openrouter'])
export const AiLocalProviderSchema = z.enum(['local', 'ollama'])
export const AiConnectionSchema = z.object({
  provider: AiProviderSchema,
  model: z.string().trim().min(1).max(128),
  prompt: z.string().trim().min(1).max(2000),
  profile: z.enum(['eco', 'standard']).optional()
}).strict().refine(value => isModelAllowed(value.provider, value.model), { message: 'Identifiant de modèle interdit', path: ['model'] }).refine(value => value.prompt.length <= aiProfile(value.profile).maxPromptChars, { message: 'Question trop longue pour ce profil', path: ['prompt'] })
export const AiKeySchema = z.object({ provider: AiRemoteProviderSchema.optional(), key: z.string().trim().min(8).max(512).regex(/^[!-~]+$/), remember: z.boolean() }).strict()
export const AiUsageSchema = z.object({ inputTokens: z.number().int().nonnegative().max(100000000), outputTokens: z.number().int().nonnegative().max(100000000), totalTokens: z.number().int().nonnegative().max(100000000).optional() }).strict()
export const AiAnswerSchema = z.object({ answer: z.string().trim().min(1).max(4000), usage: AiUsageSchema.optional() }).strict()
export const AiPreferencesSchema = z.object({
  provider: AiProviderSchema, model: z.string().trim().max(128), profile: z.enum(['eco', 'standard'])
}).strict().refine(value => value.model === '' || isModelAllowed(value.provider, value.model), { path: ['model'], message: 'Identifiant de modèle invalide' })

export const AiOllamaInstallSchema = z.object({ model: z.string().trim().min(1).max(128).refine(model => isModelAllowed('ollama', model) && model.includes(':')), digest: z.string().trim().regex(/^(?:sha256:)?[a-fA-F0-9]{64}$/) }).strict()
