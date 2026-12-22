import { useCallback, useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import { ChevronLeft, Save, Undo2, Mic2, Captions, Images, PanelsTopLeft, Clapperboard, PackageCheck, ShieldCheck } from 'lucide-react'
import type { DeclinaisonDto, MediaDto, ProjectDto, SubtitleTrackDto } from '../../../../shared/types/electron-api'
import { unwrapIpc } from '../../lib/ipc'
import { useEditorStore } from '../../stores/editor-store'
import {ProductionGuide} from './ProductionGuide'
import {QualityReviewDialog} from '../quality/QualityReviewDialog'
import type {Destination} from './production'
import { AutoSave } from './AutoSave'
import { MediaLibrary } from './MediaLibrary'
import { SceneList } from './SceneList'
import { SceneProperties } from './SceneProperties'
import { PreviewPanel } from '../preview/PreviewPanel'
import { NarrationPanel } from '../narration/NarrationPanel'
import { SubtitlePanel } from '../subtitles/SubtitlePanel'
import { DeclinationPanel } from '../declinaisons/DeclinationPanel'
import { RenderingPanel } from '../rendering/RenderingPanel'
import { FinalExportPanel } from '../final-export/FinalExportPanel'
import { ReliabilityPanel } from '../reliability/ReliabilityPanel'

interface EditorWorkspaceProps {
  initial?: number
  courseStart?: boolean
  project: ProjectDto
  reduceMotion: boolean
  onRestored: (error?: string) => Promise<void>
  onClose: () => Promise<void>
  onSave: () => Promise<void>
}

export function EditorWorkspace({ courseStart, initial, project, reduceMotion, onClose, onSave, onRestored }: EditorWorkspaceProps): JSX.Element {
  const [toolsExpanded, setToolsExpanded] = useState(false)
  const [guideVisible, setGuideVisible] = useState(()=>localStorage.getItem('scpt:guide')!=='off')
  const [editing, setEditing] = useState(false)
  const [medias, setMedias] = useState<MediaDto[]>([])
  const [mediaLoading, setMediaLoading] = useState(false)
  const [subtitleTrack, setSubtitleTrack] = useState<SubtitleTrackDto | null>(null)
  const [showSubtitles, setShowSubtitles] = useState(true)
  const [declinaisons, setDeclinaisons] = useState<DeclinaisonDto[]>([])
  const [selectedDeclinaisonId, setSelectedDeclinaisonId] = useState<string | null>(null)
  const [sourceRevision, setSourceRevision] = useState(0)
  const tabListRef = useRef<HTMLDivElement>(null)
  const [bottomTab, setBottomTab] = useState<'media' | 'narration' | 'subtitles' | 'declinaisons' | 'rendering' | 'final-export' | 'reliability'>('narration')
  const isDirty = useEditorStore((state) => state.isDirty)
  const error = useEditorStore((state) => state.error)
  const undo = useEditorStore((state) => state.undo)
  const scenes = useEditorStore((state) => state.scenes)
  const setError = useEditorStore((state) => state.setError)

  const loadMedias = useCallback(async (): Promise<void> => {
    const api = window.electronAPI
    if (!api) return
    setMediaLoading(true)
    try {
      setMedias(unwrapIpc(await api.mediaList(project.id)))
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Bibliothèque média indisponible')
    } finally {
      setMediaLoading(false)
    }
  }, [project.id, setError])

  const loadSubtitles = useCallback(async (): Promise<void> => {
    const api = window.electronAPI
    if (!api) return
    try {
      setSubtitleTrack(unwrapIpc(await api.subtitlesGet({ projectId: project.id, langue: project.langueSource })))
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Sous-titres indisponibles')
    }
  }, [project.id, project.langueSource, setError])

  const loadDeclinaisons = useCallback(async (): Promise<void> => {
    const api = window.electronAPI
    if (!api) return
    try {
      const items = unwrapIpc(await api.declinaisonsList(project.id))
      setDeclinaisons(items)
      setSelectedDeclinaisonId((current) => {
        if (current && items.some((item) => item.id === current && !item.obsolete)) return current
        return items.find((item) => !item.obsolete)?.id ?? null
      })
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Déclinaisons indisponibles')
    }
  }, [project.id, setError])

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent): void => {
      const modifier = event.ctrlKey || event.metaKey
      if (!modifier || document.querySelector('dialog[open]')) return
      if (event.key.toLowerCase() === 's') {
        event.preventDefault()
        void onSave()
      }
      if (event.key.toLowerCase() === 'z' && !event.shiftKey) {
        if (event.target instanceof HTMLElement && (event.target.isContentEditable || event.target.matches('input, textarea'))) return
        event.preventDefault()
        undo()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onSave, undo])

  useEffect(() => {
    void loadMedias()
    void loadSubtitles()
    void loadDeclinaisons()
  }, [loadDeclinaisons, loadMedias, loadSubtitles])

  const handleNarrationTrackChange = useCallback((): void => {
    void loadSubtitles()
    setSourceRevision((value) => value + 1)
  }, [loadSubtitles])

  const handleSubtitleTrackChange = useCallback((track: SubtitleTrackDto): void => {
    setSubtitleTrack(track)
    setSourceRevision((value) => value + 1)
  }, [])

  const handleDeclinaisonChanged = useCallback((updated: DeclinaisonDto): void => {
    setDeclinaisons((current) => {
      const without = current.filter((item) => item.id !== updated.id)
      return [...without, updated]
    })
  }, [])

  const selectedDeclinaison = declinaisons.find((item) => item.id === selectedDeclinaisonId && !item.obsolete) ?? null

  const handleTabKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>): void => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
    const buttons = Array.from(tabListRef.current?.querySelectorAll<HTMLButtonElement>('button[role="tab"]') ?? [])
    if (buttons.length === 0) return
    const currentIndex = Math.max(0, buttons.indexOf(document.activeElement as HTMLButtonElement))
    const nextIndex = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1 : event.key === 'ArrowRight' ? (currentIndex + 1) % buttons.length : (currentIndex - 1 + buttons.length) % buttons.length
    event.preventDefault()
    buttons[nextIndex]?.focus()
    buttons[nextIndex]?.click()
  }

  useEffect(() => {
    if (bottomTab !== 'declinaisons') return
    const timer = window.setTimeout(() => { void loadDeclinaisons() }, 1850)
    return () => window.clearTimeout(timer)
  }, [bottomTab, loadDeclinaisons, scenes, sourceRevision])

  useEffect(()=>{
    if(!isDirty && (bottomTab==='rendering'||bottomTab==='final-export'||bottomTab==='declinaisons'))void loadDeclinaisons()
  },[bottomTab,isDirty,loadDeclinaisons,sourceRevision])
  function go(target:Destination){
    setEditing(target==='scenes')
    setToolsExpanded(target!=='scenes')
    if(target!=='scenes')setBottomTab(target)
    window.requestAnimationFrame(()=>{
      if(target==='scenes'){
        const input=document.querySelector<HTMLElement>('.editor-right textarea[name="texteAffiche"]')??document.querySelector<HTMLElement>('.editor-left .vt-open')
        input?.focus()
      }else document.getElementById('tab-'+target)?.focus()
    })
  }

  const guideSteps = [
    { tab: 'narration', title: 'Ajouter une voix', hint: 'Vérifiez le texte, générez ou importez une voix, écoutez-la puis choisissez la prise finale.' },
    { tab: 'subtitles', title: 'Préparer les sous-titres', hint: 'Générez les segments à partir de la narration, puis relisez et ajustez le texte.' },
    { tab: 'media', title: 'Ajouter des médias', hint: 'Importez les images ou fichiers audio utiles à vos scènes.' },
    { tab: 'declinaisons', title: 'Choisir les formats', hint: 'Préparez la version horizontale ou verticale de votre vidéo.' },
    { tab: 'rendering', title: 'Préparer la vidéo', hint: 'Lancez le calcul de la vidéo pour le format choisi et attendez sa fin.' },
    { tab: 'final-export', title: 'Exporter en MP4', hint: 'Choisissez le rendu terminé et créez le fichier final à partager.' },
    { tab: 'reliability', title: 'Protéger le projet', hint: 'Créez un point de récupération avant une modification importante.' }
  ] as const
  const guideIndex = guideSteps.findIndex((step) => step.tab === bottomTab)
  const step = guideSteps[guideIndex]!

  return (
    <div className={`editor-workspace${toolsExpanded ? ' tools-expanded' : editing ? ' editing-focus' : ''}`}>
      <AutoSave />

      <header className="editor-topbar">
        <div className="editor-topbar-left">
          <button className="icon-btn labeled" onClick={() => void onClose()} title="Retour aux projets">
            <ChevronLeft size={16} /> Projets
          </button>
          <div className="project-heading">
            <strong title={project.titre}>{project.titre}</strong>
            <span>{project.type} · {project.langueSource.toUpperCase()}</span>
          </div>
        </div>

        <div className="editor-topbar-center">
          <span className={`save-status ${isDirty ? 'dirty' : 'saved'}`}>
            <Save size={14} /> {isDirty ? 'Sauvegarde en attente…' : 'Sauvegardé'}
          </span>
          <span className="scene-count">{scenes.length} scène{scenes.length > 1 ? 's' : ''}</span>
        </div>

        <div className="editor-topbar-actions">
          <button className="icon-btn labeled" title="Taille normale (Ctrl+0)" onClick={() => void window.electronAPI?.systemResetView?.()}>Taille normale</button>
          <button
            className="icon-btn labeled"
            onClick={() => void onSave()}
            title="Sauvegarder maintenant (Ctrl+S)"
            disabled={!isDirty}
          >
            <Save size={15} /> Sauvegarder
          </button>
          <button className="icon-btn labeled" onClick={undo} title="Annuler la dernière modification (Ctrl+Z)">
            <Undo2 size={15} /> Annuler
          </button>
        </div>
      </header>

      {error && <div className="editor-error" role="alert">{error}</div>}

      <main className={scenes.length?'editor-layout':'editor-layout starting'}>
        <aside className="editor-left"><SceneList refreshMedia={loadMedias} courseStart={courseStart} name={project.titre} goal={project.objectif} initial={initial} reduced={reduceMotion} /></aside>
        <section className="editor-center"><PreviewPanel medias={medias} reduceMotion={reduceMotion} subtitles={subtitleTrack} showSubtitles={showSubtitles} declination={selectedDeclinaison} /></section>
        <aside className="editor-right"><SceneProperties refreshMedia={loadMedias} /></aside>
        <section className="editor-bottom">
          <div className="production-tools-heading">
            <div style={{display:'flex',gap:8}}><ProductionGuide project={project} go={go} refreshed={() => { void loadMedias(); void loadSubtitles(); void loadDeclinaisons(); setSourceRevision(value => value + 1) }}/><QualityReviewDialog project={project} go={go}/></div>
            <div>
              <button className="btn btn-sm" onClick={() => {setGuideVisible(!guideVisible);localStorage.setItem('scpt:guide',guideVisible?'off':'on')}} aria-pressed={guideVisible}>Assistant</button>
              {!toolsExpanded&&<button className="btn btn-sm" aria-pressed={editing} onClick={()=>setEditing(!editing)}>{editing?'Vue partagée':'Agrandir le montage'}</button>}
              <button className="btn btn-sm" onClick={() => {setEditing(false);setToolsExpanded(!toolsExpanded)}} aria-pressed={toolsExpanded}>{toolsExpanded ? 'Afficher les scènes' : 'Agrandir les outils'}</button>
            </div>
          </div>
          <div ref={tabListRef} className="editor-bottom-tabs" role="tablist" aria-label="Chaîne de production du projet" onKeyDown={handleTabKeyDown} onClick={()=>setEditing(false)}>
            <button
              className={bottomTab === 'narration' ? 'active' : ''}
              onClick={() => setBottomTab('narration')}
              role="tab"
              aria-selected={bottomTab === 'narration'} id="tab-narration" aria-controls="panel-narration" tabIndex={bottomTab === 'narration' ? 0 : -1}
            ><Mic2 size={14} /> Narration</button>
            <button
              className={bottomTab === 'subtitles' ? 'active' : ''}
              onClick={() => setBottomTab('subtitles')}
              role="tab"
              aria-selected={bottomTab === 'subtitles'} id="tab-subtitles" aria-controls="panel-subtitles" tabIndex={bottomTab === 'subtitles' ? 0 : -1}
            ><Captions size={14} /> Sous-titres</button>
            <button
              className={bottomTab === 'media' ? 'active' : ''}
              onClick={() => setBottomTab('media')}
              role="tab"
              aria-selected={bottomTab === 'media'} id="tab-media" aria-controls="panel-media" tabIndex={bottomTab === 'media' ? 0 : -1}
            ><Images size={14} /> Médias</button>
            <button
              className={bottomTab === 'declinaisons' ? 'active' : ''}
              onClick={() => setBottomTab('declinaisons')}
              role="tab"
              aria-selected={bottomTab === 'declinaisons'} id="tab-declinaisons" aria-controls="panel-declinaisons" tabIndex={bottomTab === 'declinaisons' ? 0 : -1}
            ><PanelsTopLeft size={14} /> Formats</button>
            <button
              className={bottomTab === 'rendering' ? 'active' : ''}
              onClick={() => setBottomTab('rendering')}
              role="tab"
              aria-selected={bottomTab === 'rendering'} id="tab-rendering" aria-controls="panel-rendering" tabIndex={bottomTab === 'rendering' ? 0 : -1}
            ><Clapperboard size={14} /> Rendus</button>
            <button
              className={bottomTab === 'final-export' ? 'active' : ''}
              onClick={() => setBottomTab('final-export')}
              role="tab"
              aria-selected={bottomTab === 'final-export'} id="tab-final-export" aria-controls="panel-final-export" tabIndex={bottomTab === 'final-export' ? 0 : -1}
            ><PackageCheck size={14} /> Export final</button>
            <button
              className={bottomTab === 'reliability' ? 'active' : ''}
              onClick={() => setBottomTab('reliability')}
              role="tab"
              aria-selected={bottomTab === 'reliability'} id="tab-reliability" aria-controls="panel-reliability" tabIndex={bottomTab === 'reliability' ? 0 : -1}
            ><ShieldCheck size={14} /> Fiabilité</button>
          </div>
          {!editing && guideVisible && <div className="production-guide" aria-label="Assistant de production">
            <div><strong>{scenes.length === 0 ? 'Commencez par créer une scène' : `${guideIndex + 1}/7 · ${step.title}`}</strong><small>{scenes.length === 0 ? 'Choisissez un atelier ou créez une scène libre. Vous pourrez ensuite ajouter votre voix.' : step.hint}</small></div>
            <div className="production-guide-actions">
              <button className="btn btn-sm" disabled={guideIndex === 0} onClick={() => setBottomTab(guideSteps[guideIndex - 1]!.tab)}>Précédent</button>
              <button className="btn btn-sm btn-primary" disabled={guideIndex === guideSteps.length - 1} onClick={() => setBottomTab(guideSteps[guideIndex + 1]!.tab)}>Suivant</button>
            </div>
          </div>}
          <div className="editor-bottom-content" id={`panel-${bottomTab}`} role="tabpanel" aria-labelledby={`tab-${bottomTab}`}>
            {bottomTab === 'narration' ? (
              <NarrationPanel project={project} scenes={scenes} onTrackChange={handleNarrationTrackChange} />
            ) : bottomTab === 'subtitles' ? (
              <SubtitlePanel
                project={project}
                scenes={scenes}
                track={subtitleTrack}
                showInPreview={showSubtitles}
                onShowInPreviewChange={setShowSubtitles}
                onTrackChange={handleSubtitleTrackChange}
              />
            ) : bottomTab === 'declinaisons' ? (
              <DeclinationPanel
                project={project}
                scenes={scenes}
                declinaisons={declinaisons}
                selectedId={selectedDeclinaisonId}
                onSelect={(value) => setSelectedDeclinaisonId(value?.id ?? null)}
                onRefresh={loadDeclinaisons}
                onChanged={handleDeclinaisonChanged}
                sourceDirty={isDirty}
              />
            ) : bottomTab === 'rendering' ? (
              <RenderingPanel go={go} dirty={isDirty} project={project} declinaisons={declinaisons} />
            ) : bottomTab === 'final-export' ? (
              <FinalExportPanel go={go} dirty={isDirty} project={project} declinaisons={declinaisons} />
            ) : bottomTab === 'reliability' ? (
              <ReliabilityPanel project={project} onRestored={onRestored} />
            ) : (
              <MediaLibrary medias={medias} loading={mediaLoading} onRefresh={loadMedias} />
            )}
          </div>
        </section>
      </main>
    </div>
  )
}
