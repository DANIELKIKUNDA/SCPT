import { z } from 'zod'
export const sourceList = z
  .array(
    z
      .object({
        file: z
          .string()
          .min(1)
          .max(255)
          .regex(/^[^/\\:\p{Cc}]+$/u),
        sha256: z.string().regex(/^[a-f0-9]{64}$/),
        location: z.string().regex(/^(Bloc Word|Page|Diapositive) [1-9]\d{0,3}$/),
        target: z.enum(['texteAffiche', 'narrationTexte']),
        mode: z.enum(['text', 'table', 'ocr']),
        start: z.number().int().min(0).max(19999),
        length: z.number().int().min(1).max(20000),
        excerptHash: z.string().regex(/^[a-f0-9]{64}$/)
      })
      .strict()
      .refine((item) => item.start + item.length <= 20000)
  )
  .max(100)
export type DocumentSource = z.infer<typeof sourceList>[number]
