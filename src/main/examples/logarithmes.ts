import { CreateSceneUseCase } from '../../contexts/projects/application/use-cases/scene/create-scene.use-case'
import { createDrizzleSceneRepository } from '../../contexts/projects/infrastructure/persistence/drizzle-scene-repository'
import example from './logarithmes.json'

export const logarithmProject = example.project

export async function writeLogarithmScenes(databasePath: string, projectId: string): Promise<void> {
  const repo = createDrizzleSceneRepository(databasePath)
  try {
    const create = new CreateSceneUseCase(repo)
    for (const scene of example.scenes) {
      await create.execute({ ...scene, projetId: projectId, dureeMs: 5000 })
    }
  } finally {
    repo.close()
  }
}
