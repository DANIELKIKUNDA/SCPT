import { useEffect } from 'react'
import { useEditorStore } from '../../stores/editor-store'
import { saveEditor } from '../../stores/save-editor'

export function AutoSave(): null {
  const isDirty = useEditorStore((state) => state.isDirty)
  const scenes = useEditorStore((state) => state.scenes)
  const projectId = useEditorStore((state) => state.projectId)

  useEffect(() => {
    if (!isDirty || !projectId) return
    const timer = setTimeout(() => {
      void saveEditor().catch((error: unknown) => {
        const current = useEditorStore.getState()
        if (current.projectId === projectId) {
          current.setError(error instanceof Error ? error.message : 'Sauvegarde automatique impossible')
        }
      })
    }, 1500)
    return () => clearTimeout(timer)
  }, [isDirty, scenes, projectId])

  return null
}
