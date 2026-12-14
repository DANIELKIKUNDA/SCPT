import { unwrapIpc } from '../lib/ipc'
import { useEditorStore } from './editor-store'

let pending: Promise<void> = Promise.resolve()

export function saveEditor(): Promise<void> {
  const projectId = useEditorStore.getState().projectId
  const operation = pending.then(async () => {
    const api = window.electronAPI
    const state = useEditorStore.getState()
    if (projectId !== state.projectId || !state.projectId || !state.isDirty) return
    if (!api) throw new Error('Le service de sauvegarde est indisponible.')

    unwrapIpc(await api.scenesReorder({
      projetId: state.projectId,
      orderedIds: state.scenes.map((scene) => scene.id)
    }))

    for (const scene of state.scenes) {
      unwrapIpc(await api.scenesUpdate({
        sceneId: scene.id,
        type: scene.type,
        projetId: state.projectId,
        titre: scene.titre,
        narrationTexte: scene.narrationTexte,
        texteAffiche: scene.texteAffiche,
        dureeMs: scene.dureeMs,
        sources: scene.sources,
        composition: scene.composition,
        transition: scene.transition
      }))
    }
    const current = useEditorStore.getState()
    if (current.projectId === state.projectId && current.scenes === state.scenes) {
      current.setDirty(false)
      current.setError(null)
    }
  })
  pending = operation.catch(() => undefined)
  return operation
}
