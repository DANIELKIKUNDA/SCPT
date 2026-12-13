import type { AiUsage } from './ai'
/** Estimate only using the user's rates (USD per million tokens). This excludes
 * other billable token categories, cache rates, taxes, minimums and provider-specific fees. */
export function estimateAiCost(usage: AiUsage, inputRate: string, outputRate: string): number | null {
  const valid = (value: string): boolean => /^(?:\d+(?:\.\d+)?|\.\d+)$/.test(value.trim()) && Number.isFinite(Number(value)) && Number(value) >= 0 && Number(value) <= 100000
  if (!valid(inputRate) || !valid(outputRate)) return null
  if (!Number.isSafeInteger(usage.inputTokens) || !Number.isSafeInteger(usage.outputTokens) || usage.inputTokens < 0 || usage.outputTokens < 0) return null
  return (usage.inputTokens * Number(inputRate) + usage.outputTokens * Number(outputRate)) / 1_000_000
}
