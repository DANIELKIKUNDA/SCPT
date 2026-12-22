// @vitest-environment node
import { mkdir, mkdtemp, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { humanChecks, type QualityReview } from '../../shared/types/quality'
import { QualityStore, qualityHtml, qualityReviewSchema, refusal } from './quality-store'

const review: QualityReview = { fingerprint: '0123456789abcdef', scenes: 3, durationMs: 65000, findings: [], confirmed: humanChecks.map(([id]) => id), reviewer: 'Daniel', notes: '' }
let dir = ''
beforeEach(async () => { dir = await mkdtemp(join(tmpdir(), 'scpt-quality-')) })
afterEach(async () => { await rm(dir, { recursive: true, force: true }) })

describe('Validation qualité', () => {
  it('conserve la validation sans laisser de fichier temporaire', async () => {
    const store = new QualityStore(dir)
    expect(await store.read()).toBeNull()
    await store.validate(review, '2.0.0')
    await store.validate({ ...review, notes: 'Relu en classe' }, '2.0.0')
    expect(await store.read()).toMatchObject({ reviewer: 'Daniel', notes: 'Relu en classe', version: 1 })
    expect(await readdir(join(dir, 'quality'))).toEqual(['validation.json'])
  })
  it('refuse les défauts bloquants, une relecture partielle et un relecteur anonyme', async () => {
    const blocking = { code: 'scene-vide', level: 'bloquant', theme: 'Contenu', target: 'scenes', title: 'Vide', detail: '' } as const
    for (const bad of [{ ...review, findings: [blocking] }, { ...review, confirmed: review.confirmed.slice(1) }, { ...review, reviewer: '' }, { ...review, scenes: 0 }]) {
      expect(refusal(bad)).toBeTruthy()
      await expect(new QualityStore(dir).validate(bad, '2')).rejects.toThrow()
    }
    expect(await new QualityStore(dir).read()).toBeNull()
  })
  it('ne prend pas un fichier abîmé pour une validation', async () => {
    await mkdir(join(dir, 'quality'))
    for (const text of ['{', '{}', '[]']) {
      await writeFile(join(dir, 'quality', 'validation.json'), text)
      expect(await new QualityStore(dir).read()).toBeNull()
    }
  })
  it('contrôle le format reçu', () => {
    expect(qualityReviewSchema.safeParse(review).success).toBe(true)
    expect(qualityReviewSchema.safeParse({ ...review, fingerprint: '../x' }).success).toBe(false)
    expect(qualityReviewSchema.safeParse({ ...review, confirmed: ['autre'] }).success).toBe(false)
  })
  it('échappe le contenu du rapport et signale une validation périmée', () => {
    const record = { ...review, version: 1 as const, appVersion: '2', validatedAt: '2026-12-22T10:00:00.000Z' }
    const base = { title: '<script>x</script>', review: { ...review, notes: '<img src=x>' }, appVersion: '2', createdAt: new Date() }
    const html = qualityHtml({ ...base, record: null })
    expect(html).not.toMatch(/<script|<img/)
    expect(html).toContain('Non validé')
    expect(qualityHtml({ ...base, record })).toContain('Validé par Daniel')
    expect(qualityHtml({ ...base, record: { ...record, fingerprint: 'f'.repeat(16) } })).toContain('Contenu modifié depuis la dernière validation')
  })
})
