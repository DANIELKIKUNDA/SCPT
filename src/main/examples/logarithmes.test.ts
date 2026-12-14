import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { createDrizzleSceneRepository } from '../../contexts/projects/infrastructure/persistence/drizzle-scene-repository'
import { ProjetAudiovisuelId } from '../../contexts/projects/domain/value-objects/projet-audiovisuel-id'
import { writeLogarithmScenes } from './logarithmes'

it('rouvre les dix scènes portables de la Phase 13 depuis SQLite', async () => {
  const folder = mkdtempSync(join(tmpdir(), 'scpt-exemple-'))
  try {
    const path = join(folder, 'exemple.sqlite')
    const project = ProjetAudiovisuelId.generate()
    await writeLogarithmScenes(path, project.value)
    const reopened = createDrizzleSceneRepository(path)
    try {
      const scenes = await reopened.loadSequence(project)
      expect(scenes).toHaveLength(10)
      expect(scenes[0].titre).toBe('Les logarithmes')
      expect(scenes[2].texteAffiche).toContain('\\log_a')
      expect(scenes[7].texteAffiche).toBe('@line\n0.25: -2\n0.5: -1\n1: 0\n2: 1\n4: 2\n8: 3')
      expect(scenes[9].titre).toBe('À retenir')
      expect(scenes.every((scene) => scene.narrationTexte?.length)).toBe(true)
    } finally {
      reopened.close()
    }
  } finally {
    rmSync(folder, { recursive: true, force: true })
  }
})
