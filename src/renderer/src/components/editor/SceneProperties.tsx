import {readChapter,chapterPrefix} from '../../../../remotion/scenes/chapter'
import {decode,topics} from '../../../../remotion/scenes/atelier'
import {decodeVisuel,model} from '../../../../remotion/scenes/visuel'
import { readLesson } from '../../../../remotion/scenes/lesson'
import { MotionEditor } from './MotionEditor'
import { readMotion } from '../../../../remotion/scenes/mru'
import { SourceHistory } from '../documents/SourceHistory'
import { DocumentImport } from '../documents/DocumentImport'
import { SecondsField } from './SecondsField'
import { useCallback, useEffect, useLayoutEffect, useState } from 'react'
import Editor from '@monaco-editor/react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Copy, Trash2 } from 'lucide-react'
import type { SceneLayoutDto, SceneTransitionTypeDto, SceneTypeDto } from '../../../../shared/types/electron-api'
import { configureMonaco } from '../../monaco/configure-monaco'
import { unwrapIpc } from '../../lib/ipc'
import { useEditorStore } from '../../stores/editor-store'

const sceneSchema = z.object({
  titre: z.string().max(300).optional(),
  narrationTexte: z.string().max(20000).optional(),
  texteAffiche: z.string().max(20000).optional(),
  dureeMs: z.number().min(100, 'Durée minimum 100ms').max(300000, 'Max 5 minutes'),
  backgroundColor: z.string().min(1),
  layout: z.enum(['centered', 'top', 'split-left', 'split-right']),
  transitionType: z.enum(['fade', 'slide-left', 'slide-right', 'progressive', 'none']),
  transitionDurationMs: z.number().int().min(0).max(5000)
})

type SceneFormData = z.infer<typeof sceneSchema>

export function SceneProperties({refreshMedia}: { refreshMedia?: () => Promise<void> }): JSX.Element {
  const selectedScene = useEditorStore((state) => state.selectedScene())
  const updateScene = useEditorStore((state) => state.updateScene)
  const removeScene = useEditorStore((state) => state.removeScene)
  const addScene = useEditorStore((state) => state.addScene)
  const projectId = useEditorStore((state) => state.projectId)
  const setError = useEditorStore((state) => state.setError)
  const [monacoReady, setMonacoReady] = useState(false)

  const {
    register,
    handleSubmit,
    reset
  } = useForm<SceneFormData>({
    resolver: zodResolver(sceneSchema),
    defaultValues: {
      titre: '',
      narrationTexte: '',
      texteAffiche: '',
      dureeMs: 5000,
      backgroundColor: '#1e1e2e',
      layout: 'centered',
      transitionType: 'fade',
      transitionDurationMs: 300
    }
  })

  useEffect(() => {
    if (selectedScene?.type !== 'code') return

    let cancelled = false
    configureMonaco()
      .then(() => {
        if (!cancelled) setMonacoReady(true)
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setError(error instanceof Error ? error.message : 'Impossible de charger Monaco')
        }
      })
    return () => {
      cancelled = true
    }
  }, [selectedScene?.type, setError])

  useLayoutEffect(() => {
    reset({
      titre: selectedScene?.titre ?? '',
      narrationTexte: selectedScene?.narrationTexte ?? '',
      texteAffiche: selectedScene?.texteAffiche ?? '',
      dureeMs: selectedScene?.dureeMs ?? 5000,
      backgroundColor: selectedScene?.composition.backgroundColor ?? '#1e1e2e',
      layout: selectedScene?.composition.layout ?? 'centered',
      transitionType: selectedScene?.transition.type ?? 'fade',
      transitionDurationMs: selectedScene?.transition.durationMs ?? 300
    })
  }, [selectedScene, reset])

  const onSubmit = useCallback((data: SceneFormData) => {
    if (!selectedScene || !projectId) return
    updateScene(selectedScene.id, {
      titre: data.titre || null,
      narrationTexte: data.narrationTexte || null,
      // The text editor writes synchronously. An older validation result must not replace it.
      ...(selectedScene.type === 'texte' || selectedScene.type === 'code' ? {} : { texteAffiche: data.texteAffiche || null }),
      dureeMs: data.dureeMs,
      composition: {
        backgroundColor: data.backgroundColor,
        layout: data.layout as SceneLayoutDto
      },
      transition: {
        type: data.transitionType as SceneTransitionTypeDto,
        durationMs: data.transitionDurationMs
      }
    })
  }, [projectId, selectedScene, updateScene])

  async function duplicateScene(): Promise<void> {
    if (!selectedScene || !projectId || !window.electronAPI) return
    setError(null)
    try {
      const duplicate = unwrapIpc(
        await window.electronAPI.scenesDuplicate({ sceneId: selectedScene.id, projetId: projectId })
      )
      addScene(duplicate)
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Duplication impossible')
    }
  }

  async function deleteScene(): Promise<void> {
    if (!selectedScene || !projectId || !window.electronAPI) return
    if (!confirm('Supprimer cette scène ?')) return
    setError(null)
    try {
      unwrapIpc(await window.electronAPI.scenesDelete({ sceneId: selectedScene.id, projetId: projectId }))
      removeScene(selectedScene.id)
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Suppression impossible')
    }
  }

  if (!selectedScene) {
    return <div className="scene-properties-empty">Sélectionnez une scène pour modifier ses propriétés.</div>
  }

  const lesson = selectedScene.type === 'texte' ? readLesson(selectedScene.texteAffiche) : null
  const lab=selectedScene.type==='texte'?decode(selectedScene.texteAffiche):null
  const chapter=selectedScene.type==='texte'?readChapter(selectedScene.texteAffiche):null
  const visuel=selectedScene.type==='texte'?decodeVisuel(selectedScene.texteAffiche):null
  const hasModel = !!visuel || !!chapter || !!lab || !!lesson || (selectedScene.type === 'texte' && !!readMotion(selectedScene.texteAffiche))
  const visibleTextLabel = selectedScene.type === 'formule'
    ? 'Formule mathématique'
    : selectedScene.type === 'diagramme'
      ? 'Données du diagramme'
      : 'Texte affiché'

  return (
    <section className="scene-properties-panel" aria-label="Propriétés de la scène">
      <div className="scene-props-header">
        <span>Propriétés · {selectedScene.type}</span>
        <div className="scene-props-actions">
          <button className="icon-btn" title="Dupliquer" onClick={() => void duplicateScene()}>
            <Copy size={14} />
          </button>
          <button className="icon-btn danger" title="Supprimer" onClick={() => void deleteScene()}>
            <Trash2 size={14} />
          </button>
        </div>
      </div>

      <div className="scene-type-picker"><label>Type de scène<select aria-label="Type de scène" disabled={hasModel} value={selectedScene.type} onChange={(event) => updateScene(selectedScene.id, { type: event.target.value as SceneTypeDto })}>
        <option value="texte">Texte</option><option value="formule">Formule mathématique</option><option value="image">Image</option><option value="diagramme">Diagramme</option><option value="code">Code</option>
      </select></label><small>{hasModel ? 'Retirez le modèle pour changer de type.' : 'Changez le type sans perdre le titre, la durée, la narration ou le contenu.'}</small></div>
      {selectedScene.type === 'texte' && !lab && !chapter && !visuel && <MotionEditor key={'mru-'+selectedScene.id} text={selectedScene.texteAffiche ?? null}
        apply={(texteAffiche, dureeMs) => updateScene(selectedScene.id, { texteAffiche, dureeMs, transition: { type: 'none', durationMs: 0 } })}/>}
      {chapter&&<label className="scene-model-field">Texte du carton<textarea maxLength={260} value={chapter.body} onChange={event=>updateScene(selectedScene.id,{texteAffiche:chapterPrefix+JSON.stringify({...chapter,body:event.target.value})})}/></label>}
      {hasModel && <div className="scene-model-info"><p>{chapter?chapter.role+' · '+chapter.brand:null}</p><p>{visuel ? model(visuel.kind,visuel.source).title+' · Modifier dans Visuels par matière' : lab ? topics[lab.id][0]+' · Modifier dans Ateliers' : lesson ? lesson.format + ' · ' + lesson.lines[0] : chapter?null:selectedScene.texteAffiche}</p>
        <button type="button" className="btn btn-ghost" onClick={() => updateScene(selectedScene.id, { texteAffiche: visuel?.source??chapter?.body??null })}>Retirer le modèle</button>
      </div>}
      {selectedScene.type === 'texte' && !hasModel && <DocumentImport refreshMedia={refreshMedia} key={selectedScene.id} scene={selectedScene} append={(key, value, record) => updateScene(selectedScene.id, {
        [key]: value, sources:[...(selectedScene.sources??[]),record]
      })} />}
      <SourceHistory key={'sources-'+selectedScene.id} scene={selectedScene} />
      <form onChange={handleSubmit(onSubmit)} className="scene-form">
        <label>
          Titre
          <input maxLength={chapter?80:300} {...register('titre')} placeholder="Titre de la scène" />
        </label>

        {hasModel ? null : selectedScene.type === 'texte' ? (
          <label>
            {visibleTextLabel}
            <textarea
              name="texteAffiche"
              rows={4}
              maxLength={20000}
              value={selectedScene.texteAffiche ?? ''}
              placeholder="Texte visible à l’écran"
              onChange={(event) => {
                event.stopPropagation()
                updateScene(selectedScene.id, { texteAffiche: event.currentTarget.value || null })
              }}
            />
          </label>
        ) : selectedScene.type === 'code' ? (
          <label className="code-editor-field">
            Code source
            <div className="monaco-shell">
              {monacoReady ? (
                <Editor
                  height="250px"
                  defaultLanguage="javascript"
                  theme="vs-dark"
                  value={selectedScene.texteAffiche ?? ''}
                  onChange={(value) => updateScene(selectedScene.id, { texteAffiche: value ?? '' })}
                  options={{
                    minimap: { enabled: false },
                    fontSize: 14,
                    lineNumbersMinChars: 3,
                    scrollBeyondLastLine: false,
                    automaticLayout: true,
                    wordWrap: 'on'
                  }}
                />
              ) : (
                <div className="monaco-loading">Chargement de l’éditeur…</div>
              )}
            </div>
          </label>
        ) : (
          <label>
            {visibleTextLabel}
            <textarea
              {...register('texteAffiche')}
              placeholder={selectedScene.type === 'diagramme'
                ? 'Exemple :\nJanvier: 12\nFévrier: 18\nMars: 25'
                : selectedScene.type === 'formule'
                  ? 'x = \\frac{-b \\pm \\sqrt{\\Delta}}{2a}'
                  : 'Texte visible à l’écran'}
              rows={selectedScene.type === 'diagramme' ? 6 : 4}
            />
            {selectedScene.type === 'formule' && <small>Exemple : v=\frac&#123;d&#125;&#123;t&#125; — le rendu apparaît dans l’aperçu.</small>}
            {selectedScene.type === 'diagramme' && (
              <small>Une ligne par donnée : « Libellé: valeur ».</small>
            )}
          </label>
        )}

        <label>
          Narration (texte)
          <textarea {...register('narrationTexte')} placeholder="Texte destiné à la narration" rows={3} />
        </label>

        <div className="form-grid-2">
          <label>
            Durée (secondes)
            <SecondsField key={`${selectedScene.id}-${selectedScene.dureeMs}`} value={selectedScene.dureeMs} min={0.1} max={300} readOnly={hasModel}
              commit={(dureeMs) => updateScene(selectedScene.id, { dureeMs })} />
          </label>
          <label>
            Fond
            <input type="color" {...register('backgroundColor')} />
          </label>
        </div>

        <label>
          Mise en page
          <select {...register('layout')}>
            <option value="centered">Centrée</option>
            <option value="top">Haut</option>
            <option value="split-left">Moitié gauche</option>
            <option value="split-right">Moitié droite</option>
          </select>
        </label>

        <div className="form-grid-2">
          <label>
            Transition
            <select {...register('transitionType')}>
              {selectedScene.type === 'texte' && <option value="progressive">Ligne par ligne</option>}
              <option value="fade">Fondu</option>
              <option value="slide-left">Glissement gauche</option>
              <option value="slide-right">Glissement droite</option>
              <option value="none">Aucune</option>
            </select>
          </label>
          <label>
            Durée de transition (s)
            <SecondsField key={`${selectedScene.id}-t${selectedScene.transition.durationMs}`} value={selectedScene.transition.durationMs} min={0} max={5}
              commit={(durationMs) => updateScene(selectedScene.id, { transition: { ...selectedScene.transition, durationMs } })} />
          </label>
        </div>

        <p className="scene-type-info">Ordre {selectedScene.ordre} · {selectedScene.type}</p>
      </form>
    </section>
  )
}
