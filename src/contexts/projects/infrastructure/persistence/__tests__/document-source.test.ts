// @vitest-environment node
import { expect, it } from 'vitest'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import Database from 'better-sqlite3'
import { ulid } from 'ulid'
import { sourceList } from '../../../../../shared/types/document-source'
import { createDrizzleSceneRepository } from '../drizzle-scene-repository'
import { Scene } from '../../../domain/aggregates/scene'
import { ProjetAudiovisuelId } from '../../../domain/value-objects/projet-audiovisuel-id'

const source = {
  file: 'cours.pdf',
  location: 'Page 1',
  sha256: '1'.repeat(64),
  excerptHash: '2'.repeat(64),
  target: 'texteAffiche',
  mode: 'ocr',
  start: 0,
  length: 4
} as const

it('refuse les chemins privés, empreintes tronquées et références hors limites', () => {
  for (const invalid of [
    { file: 'C:\\cours.pdf' },
    { file: '../cours.pdf' },
    { sha256: 'abc' },
    { start: 19999 },
    { location: 'Page 0' }
  ]) {
    expect(sourceList.safeParse([{ ...source, ...invalid }]).success).toBe(false)
  }
})
it('ouvre une base sans sources, puis conserve les références après copie et réouverture', async () => {
  const folder = mkdtempSync(join(tmpdir(), 'scpt-refs-'))
  const path = join(folder, 'test.sqlite')
  const projetId = ProjetAudiovisuelId.from(ulid())
  let repo = createDrizzleSceneRepository(path)
  try {
    const scene = Scene.create({ projetId, ordre: 1, type: 'texte', texteAffiche: 'Test' })
    await repo.save(scene)
    repo.close()
    const db = new Database(path)
    try {
      db.exec('ALTER TABLE scenes DROP COLUMN sources_json')
    } finally {
      db.close()
    }
    repo = createDrizzleSceneRepository(path)
    const existing = await repo.findById(scene.id)
    expect(existing?.texteAffiche).toBe('Test')
    expect(existing?.sources).toBeUndefined()
    await repo.save(existing!.update({ sources: [source] }))
    const copy = await repo.duplicate(scene.id)
    repo.close()
    repo = createDrizzleSceneRepository(path)
    expect((await repo.findById(copy.id))?.sources).toEqual([source])
    expect((await repo.findById(scene.id))?.sources).toEqual([source])
  } finally {
    repo.close()
    rmSync(folder, { force: true, recursive: true })
  }
})
