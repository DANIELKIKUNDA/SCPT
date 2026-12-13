// @vitest-environment node
import { describe, expect, it, beforeEach, afterEach } from 'vitest'
import { mkdtempSync, rmSync, writeFileSync, mkdirSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { RemoteBudget } from './remote-budget'
let dir: string
let now: Date
beforeEach(() => { dir = mkdtempSync(join(tmpdir(), 'scpt-budget-')); now = new Date('2026-12-13T20:00:00Z') })
afterEach(() => rmSync(dir, { recursive: true, force: true }))
const ledger = () => new RemoteBudget(dir, () => now)
describe('Phase 15 — budget distant persistant', () => {
  it('conserve les réservations après recréation du service et sans contenu privé', () => {
    ledger().reserve(256)
    ledger().reserve(1024)
    expect(ledger().status()).toEqual({ dateUtc: '2026-12-13', attemptsRemaining: 8, outputTokensRemaining: 2816, available: true })
    expect(JSON.parse(readFileSync(join(dir, '2026-12-13.json'), 'utf8'))).toEqual({ attempts: 2, reservedOutputTokens: 1280 })
  })
  it('refuse de dépasser le plafond de sortie', () => {
    for (let i=0; i<4; i++) ledger().reserve(1024)
    expect(() => ledger().reserve(1)).toThrow('AI_BUDGET')
    expect(ledger().status().outputTokensRemaining).toBe(0)
  })
  it('limite les tentatives distantes même si peu de tokens sont réservés', () => {
    for (let i=0; i<10; i++) ledger().reserve(256)
    expect(() => ledger().reserve(256)).toThrow('AI_BUDGET')
    expect(ledger().status().attemptsRemaining).toBe(0)
  })
  it('renouvelle le plafond à la date UTC suivante', () => {
    ledger().reserve(256)
    now = new Date('2026-12-14T00:00:00Z')
    expect(ledger().status().attemptsRemaining).toBe(10)
  })
  it('bloque le distant sur compteur corrompu au lieu de réinitialiser', () => {
    writeFileSync(join(dir, '2026-12-13.json'), '{invalid')
    expect(ledger().status().available).toBe(false)
    expect(() => ledger().reserve(256)).toThrow('AI_BUDGET')
  })
  it('refuse si un autre processus détient le verrou', () => {
    mkdirSync(join(dir, '2026-12-13.lock'))
    expect(ledger().status().available).toBe(false)
    expect(() => ledger().reserve(256)).toThrow('AI_BUDGET')
  })
})
