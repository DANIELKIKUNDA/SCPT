export const AI_PROFILES = {
  eco: { maxPromptChars: 1000, maxOutputTokens: 256, minFreeRamMiB: 768 },
  standard: { maxPromptChars: 2000, maxOutputTokens: 1024, minFreeRamMiB: 1536 }
} as const
export type AiProfile = keyof typeof AI_PROFILES
export const AI_SESSION_OUTPUT_LIMIT = 4096
export const AI_SESSION_REQUEST_LIMIT = 10
export function aiProfile(profile?: AiProfile): (typeof AI_PROFILES)[AiProfile] {
  return AI_PROFILES[profile ?? 'eco']
}
