import { z } from 'zod'
import { defaultSpeech } from '../speech'

export const SpeechSchema = z.object({
  enabled: z.boolean(),
  tens: z.enum(['septante', 'soixante-dix']),
  fractions: z.enum(['sur', 'quarts']),
  dictionary: z.array(z.object({ write: z.string().trim().min(1).max(60), say: z.string().trim().min(1).max(200) })).max(300)
})

export type Theme = z.infer<typeof ThemeSchema>
export const ThemeSchema = z.enum(['system', 'light', 'dark'])

export type Language = z.infer<typeof LanguageSchema>
export const LanguageSchema = z.literal('fr')

export const PreferencesSchema = z.object({
  theme: ThemeSchema.default('system'),
  language: LanguageSchema.default('fr'),
  reduceMotion: z.boolean().default(false),
  // Un réglage de lecture abîmé ne doit pas effacer les autres préférences.
  speech: SpeechSchema.catch(defaultSpeech).default(defaultSpeech)
})

export type Preferences = z.infer<typeof PreferencesSchema>

export const PartialPreferencesSchema = PreferencesSchema.extend({ speech: SpeechSchema }).partial()
export type PartialPreferences = z.infer<typeof PartialPreferencesSchema>

export const PreferenceKeySchema = z.enum(['theme', 'language', 'reduceMotion', 'speech'])
export type PreferenceKey = z.infer<typeof PreferenceKeySchema>