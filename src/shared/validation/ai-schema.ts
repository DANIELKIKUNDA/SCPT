import { z } from 'zod'

export const AiProviderSchema = z.enum(['gemini', 'local'])
export const AiConnectionSchema = z.object({
  provider: AiProviderSchema,
  model: z.string().trim().min(1).max(128).regex(/^[A-Za-z0-9][A-Za-z0-9._-]*$/),
  prompt: z.string().trim().min(1).max(2000)
}).strict()
export const AiKeySchema = z.object({ key: z.string().trim().min(8).max(512).regex(/^[!-~]+$/), remember: z.boolean() }).strict()
export const AiAnswerSchema = z.object({ answer: z.string().trim().min(1).max(4000) }).strict()
