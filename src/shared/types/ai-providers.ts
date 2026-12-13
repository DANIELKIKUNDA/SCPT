export const AI_PROVIDERS = {
  gemini: { label: 'Google Gemini', local: false, base: 'https://generativelanguage.googleapis.com' },
  groq: { label: 'Groq', local: false, base: 'https://api.groq.com/openai/v1' },
  openrouter: { label: 'OpenRouter (modèles :free)', local: false, base: 'https://openrouter.ai/api/v1' },
  local: { label: 'Serveur local compatible OpenAI / llama.cpp', local: true, base: 'http://127.0.0.1:8080/v1' },
  ollama: { label: 'Ollama local', local: true, base: 'http://127.0.0.1:11434/v1' }
} as const
export type AiProvider = keyof typeof AI_PROVIDERS
export type AiRemoteProvider = 'gemini' | 'groq' | 'openrouter'
export type AiLocalProvider = 'local' | 'ollama'
export function isLocalProvider(provider: AiProvider): provider is AiLocalProvider {
  return AI_PROVIDERS[provider].local
}
export function isModelAllowed(provider: AiProvider, model: string): boolean {
  if (model.length < 1 || model.length > 128) return false
  if (provider === 'gemini' || provider === 'local') return /^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(model)
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]*(?:\/[A-Za-z0-9][A-Za-z0-9._-]*)?(?::[A-Za-z0-9][A-Za-z0-9._-]*)?$/.test(model)) return false
  if (provider === 'openrouter') return model.includes('/') && model.endsWith(':free')
  return true
}
