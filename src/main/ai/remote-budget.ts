import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { z } from 'zod'
import { AI_SESSION_OUTPUT_LIMIT, AI_SESSION_REQUEST_LIMIT } from '../../shared/types/ai-policy'
import { AiError } from '../../contexts/ai/application/ai-router'

const LedgerSchema = z.object({ attempts: z.number().int().min(0).max(AI_SESSION_REQUEST_LIMIT), reservedOutputTokens: z.number().int().min(0).max(AI_SESSION_OUTPUT_LIMIT) }).strict()
export interface RemoteBudgetStatus { dateUtc: string; attemptsRemaining: number; outputTokensRemaining: number; available: boolean }
// Conservative reservation before transmission; no prompt/key/model stored. A stale
// lock or bad ledger fails closed for that day rather than resetting consumption.
export class RemoteBudget {
  constructor(private readonly directory: string, private readonly now: () => Date = () => new Date()) {}
  private date(): string { return this.now().toISOString().slice(0, 10) }
  private read(date: string): z.infer<typeof LedgerSchema> {
    const file = join(this.directory, date + '.json')
    if (!existsSync(file)) return { attempts: 0, reservedOutputTokens: 0 }
    return LedgerSchema.parse(JSON.parse(readFileSync(file, 'utf8')))
  }
  status(): RemoteBudgetStatus {
    const dateUtc = this.date()
    try {
      if (existsSync(join(this.directory, dateUtc + '.lock'))) throw new Error('locked')
      const row = this.read(dateUtc)
      return { dateUtc, attemptsRemaining: AI_SESSION_REQUEST_LIMIT - row.attempts, outputTokensRemaining: AI_SESSION_OUTPUT_LIMIT - row.reservedOutputTokens, available: true }
    } catch { return { dateUtc, attemptsRemaining: 0, outputTokensRemaining: 0, available: false } }
  }
  reserve(tokens: number): void {
    const date = this.date(), lock = join(this.directory, date + '.lock'), file = join(this.directory, date + '.json'), tmp = join(this.directory, date + '.tmp')
    let acquired = false
    try {
      if (!Number.isSafeInteger(tokens) || tokens < 1 || tokens > AI_SESSION_OUTPUT_LIMIT) throw new Error('invalid')
      mkdirSync(this.directory, { recursive: true })
      mkdirSync(lock)
      acquired = true
      const row = this.read(date)
      if (row.attempts >= AI_SESSION_REQUEST_LIMIT || row.reservedOutputTokens + tokens > AI_SESSION_OUTPUT_LIMIT) throw new AiError('AI_BUDGET')
      writeFileSync(tmp, JSON.stringify({ attempts: row.attempts + 1, reservedOutputTokens: row.reservedOutputTokens + tokens }), { mode: 0o600 })
      renameSync(tmp, file)
    } catch (error) {
      if (error instanceof AiError) throw error
      throw new AiError('AI_BUDGET')
    } finally {
      if (acquired) {
        // Failed removal leaves a fail-closed lock.
        try { rmSync(tmp, { force: true }); rmSync(lock, { recursive: true, force: true }) } catch { /* fail closed */ }
      }
    }
  }
}
