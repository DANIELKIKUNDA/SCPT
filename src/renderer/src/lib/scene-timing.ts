import type { SceneDto, SceneTransitionTypeDto } from '../../../shared/types/electron-api'
import { decode, guide, marker } from '../../../remotion/scenes/atelier'
import { decodeVisuel, encodeVisuel, model } from '../../../remotion/scenes/visuel'
import { useEditorStore } from '../stores/editor-store'

export interface SceneTiming { sceneId: string; dureeMs: number; partMs?: number[] }
/** Accorde chaque scène, et chaque étape des schémas animés, à la durée mesurée de la voix. */
export function applySceneTiming(scenes: SceneDto[], values: SceneTiming[], fadeMs?: number): boolean {
  if (values.length !== scenes.length || values.some((v, i) => v.sceneId !== scenes[i].id)) return false
  const store = useEditorStore.getState()
  for (const [i, value] of values.entries()) {
    const scene = scenes[i], text = scene.type === 'texte' ? scene.texteAffiche : null
    const lab = decode(text), visuel = lab ? null : decodeVisuel(text)
    const transition = fadeMs ? { type: 'progressive' as SceneTransitionTypeDto, durationMs: Math.min(fadeMs, Math.floor(value.dureeMs / 3)) } : scene.transition
    const fits = (n: number): number[] | undefined => value.partMs?.length === n ? value.partMs : undefined
    store.updateScene(scene.id, { transition, dureeMs: value.dureeMs, ...(lab ? { texteAffiche: marker + JSON.stringify({ ...lab, partMs: fits(guide(lab).length) }) } : visuel ? { texteAffiche: encodeVisuel({ ...visuel, partMs: fits(model(visuel.kind, visuel.source).steps.length) }) } : {}) })
  }
  return true
}
