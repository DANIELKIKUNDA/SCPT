import type {Rhythm} from '../../../../shared/atelier-timing'
import { applySceneTiming } from '../../lib/scene-timing'
import { decode, guide } from '../../../../remotion/scenes/atelier'
import { decodeVisuel, model } from '../../../../remotion/scenes/visuel'
import { VoiceSample } from './VoiceSample'
import { MyVoice } from './MyVoice'
import { ReadingSettings } from './ReadingSettings'
import { voiceIds, isKokoroVoice, kokoroLabel, personalVoice } from '../../../../shared/narration-voices'
import { useEffect, useMemo, useState } from 'react'
import { CheckCircle2, Import, Loader2, Mic2, Square } from 'lucide-react'
import type { NarrationTrackDto, ProjectDto, SceneDto } from '../../../../shared/types/electron-api'
import { saveEditor } from '../../stores/save-editor'
import { unwrapIpc } from '../../lib/ipc'
import { NarrationWaveform } from './NarrationWaveform'

interface NarrationPanelProps {
  project: ProjectDto
  scenes: SceneDto[]
  onTrackChange?: (track: NarrationTrackDto) => void
}

function narrationFromScenes(scenes: SceneDto[]): string {
  return [...scenes]
    .sort((a, b) => a.ordre - b.ordre)
    .map((scene) => scene.narrationTexte?.trim() ?? '')
    .filter(Boolean)
    .join('\n\n')
}

function formatDuration(durationMs: number): string {
  const seconds = durationMs / 1000
  return seconds < 60 ? `${seconds.toFixed(1)} s` : `${Math.floor(seconds / 60)} min ${(seconds % 60).toFixed(0)} s`
}

export function NarrationPanel({ project, scenes, onTrackChange }: NarrationPanelProps): JSX.Element {
  const suggestedText = useMemo(() => narrationFromScenes(scenes), [scenes])
  const [track, setTrack] = useState<NarrationTrackDto | null>(null)
  const [text, setText] = useState(suggestedText)
  const [textTouched, setTextTouched] = useState(false)
  const [selectedTakeId, setSelectedTakeId] = useState<string | null>(null)
  const [voiceId, setVoiceId] = useState<string>(() => {
    const saved = localStorage.getItem('scpt.voice')
    return voiceIds.find(id => id === saved) ?? 'fr_FR-kokoro-studio'
  })
  const [recorded, setRecorded] = useState(false)
  const [rhythm,setRhythm]=useState<Rhythm>('original')
  const [fade,setFade]=useState(false)
  const [timing, setTiming] = useState<{ rhythm: Rhythm; takeId: string; source: string; values: NonNullable<NarrationTrackDto['sceneTimings']> } | null>(null)
  const [working, setWorking] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!textTouched) setText(suggestedText)
  }, [suggestedText, textTouched])

  useEffect(() => {
    let cancelled = false
    void (async () => {
      if (!window.electronAPI) return
      try {
        const loaded = unwrapIpc(await window.electronAPI.narrationGet({
          projectId: project.id,
          langue: project.langueSource
        }))
        if (cancelled) return
        setTrack(loaded)
        onTrackChange?.(loaded)
        setSelectedTakeId(loaded.priseFinaleId ?? loaded.prises.at(-1)?.id ?? null)
      } catch (loadError) {
        if (!cancelled) setError(loadError instanceof Error ? loadError.message : 'Narration indisponible')
      }
    })()
    return () => { cancelled = true }
  }, [project.id, project.langueSource, onTrackChange])

  async function generate(synchronizeScenes = false): Promise<void> {
    if (!window.electronAPI || !text.trim()) {
      setError('Ajoutez un texte de narration avant de générer la voix.')
      return
    }
    setWorking(true)
    setError(null)
    try {
      if (synchronizeScenes) await saveEditor()
      const updated = unwrapIpc(await window.electronAPI.narrationGenerate({
        projectId: project.id,
        langue: project.langueSource,
        texte: text,
        voixId: voiceId,
        ...(synchronizeScenes?{rhythm}:{}),
        synchronizeScenes
      }))
      setTrack(updated)
      const take = updated.prises.at(-1)
      setFade(false)
      setTiming(updated.sceneTimings && take ? {rhythm,takeId:take.id,source:text,values:updated.sceneTimings} : null)
      onTrackChange?.(updated)
      setSelectedTakeId(updated.prises.at(-1)?.id ?? null)
    } catch (generationError) {
      setError(generationError instanceof Error ? generationError.message : 'Génération impossible')
    } finally {
      setWorking(false)
    }
  }

  function applyTiming(){
    if(!timing||!applySceneTiming(scenes,timing.values,fade?timing.rhythm==='revision'?180:300:undefined))return
    setTiming(null)
    void saveEditor().catch(e=>setError(e instanceof Error?e.message:'Sauvegarde impossible'))
  }
  async function importAudio(): Promise<void> {
    if (!window.electronAPI) return
    setWorking(true)
    setError(null)
    try {
      const updated = unwrapIpc(await window.electronAPI.narrationImport({
        projectId: project.id,
        langue: project.langueSource,
        texte: text
      }))
      if ('canceled' in updated && updated.canceled) return
      setTrack(updated)
      onTrackChange?.(updated)
      setSelectedTakeId(updated.prises.at(-1)?.id ?? null)
    } catch (importError) {
      setError(importError instanceof Error ? importError.message : 'Import audio impossible')
    } finally {
      setWorking(false)
    }
  }

  async function cancelGeneration(): Promise<void> {
    if (!window.electronAPI) return
    try {
      unwrapIpc(await window.electronAPI.narrationCancel(project.id))
    } finally {
      setWorking(false)
    }
  }

  async function selectFinal(takeId: string): Promise<void> {
    if (!window.electronAPI) return
    setError(null)
    try {
      const updated = unwrapIpc(await window.electronAPI.narrationSelectFinal({ projectId: project.id, takeId }))
      setTrack(updated)
      onTrackChange?.(updated)
      setSelectedTakeId(takeId)
    } catch (selectError) {
      setError(selectError instanceof Error ? selectError.message : 'Sélection impossible')
    }
  }

  return (
    <section className="narration-panel studio-tool-panel" aria-label="Narration locale">
      <div className="tool-stage-banner">
        <div><span className="tool-stage-kicker">01 · VOIX & RYTHME</span><strong>Donnez une voix au projet</strong><small>Préparez le texte, comparez les prises et figez uniquement la meilleure version.</small></div>
        <div className="tool-stage-metrics"><span><b>{scenes.length}</b> scènes</span><span><b>{track?.prises.length ?? 0}</b> prises</span><span className={track?.priseFinaleId ? 'is-ready' : ''}><b>{track?.priseFinaleId ? '✓' : '—'}</b> voix finale</span></div>
      </div>
      <div className="narration-authoring">
        <div className="narration-title-row">
          <div>
            <strong>Narration locale</strong>
            <span>{track?.statut ?? 'brouillon'} · {track?.prises.length ?? 0} prise{(track?.prises.length ?? 0) > 1 ? 's' : ''}</span>
          </div>
          <div className="narration-actions">
            {working ? (
              <button className="btn btn-sm btn-warn" onClick={() => void cancelGeneration()}><Square size={13} /> Annuler</button>
            ) : (
              <>
                <button className="btn btn-sm" onClick={() => void importAudio()}><Import size={13} /> Importer WAV/MP3</button>
                <button className="btn btn-sm btn-primary" onClick={() => void generate()} disabled={!text.trim()}><Mic2 size={13} /> Générer la voix</button>
              </>
            )}
          </div>
        </div>
        <textarea
          value={text}
          onChange={(event) => { setText(event.target.value); setTextTouched(true) }}
          placeholder="Le texte de narration des scènes apparaîtra ici."
          aria-label="Texte de narration"
        />
        <div className="narration-hint">
          <label className="voice-select">Choisir la voix <select aria-label="Voix de narration" value={voiceId} disabled={working} onChange={(event) => {
            setVoiceId(event.target.value)
            localStorage.setItem('scpt.voice', event.target.value)
          }}>
            <option value="fr_FR-kokoro-studio">Siwis Studio — féminine, pauses pédagogiques</option>
            {recorded && <option value={personalVoice}>Ma voix — enregistrée une fois</option>}
            <option value="fr_FR-pocket-estelle">Estelle — féminine, naturelle (essai)</option>
            <option value="fr_FR-pocket-fabien">Fabien — masculine, naturelle (essai)</option>
            <option value="fr_FR-kokoro-michael">Michael — masculine, accent anglais possible (essai)</option>
            <option value="fr_FR-kokoro-siwis">Kokoro — voix française douce</option><option value="fr_FR-siwis-medium">SIWIS — féminine (Piper)</option><option value="fr_FR-mls-claire">Voix claire — français</option><option value="fr_FR-mls-grave">Voix grave — français</option></select></label>
          <button className="text-button" onClick={() => { setText(suggestedText); setTextTouched(false) }}>Reprendre le texte des scènes</button>
          {working && <span className="narration-working"><Loader2 size={13} className="spin" /> Génération en cours…</span>}
        </div>
        <MyVoice disabled={working} changed={(ready, select) => {
          setRecorded(ready)
          const next = ready ? select ? personalVoice : voiceId : voiceId === personalVoice ? 'fr_FR-kokoro-studio' : voiceId
          if (next !== voiceId) { setVoiceId(next); localStorage.setItem('scpt.voice', next) }
        }} />
        <ReadingSettings text={text} disabled={working} />
        {isKokoroVoice(voiceId) && !working && <VoiceSample key={voiceId} voiceId={voiceId} text={text} />}
        {error && <p className="narration-error" role="alert">{error}</p>}
        {isKokoroVoice(voiceId) && text === suggestedText && scenes.length > 0 && scenes.every(scene => scene.narrationTexte?.trim()) && <div style={{display:'grid',gap:8}}>
          <label className="voice-select">Rythme du minutage <select aria-label="Rythme du minutage" disabled={working} value={rhythm} onChange={e=>setRhythm(e.target.value as Rhythm)}>
            <option value="original">Conserver le rythme de la voix</option>
            <option value="classe">Classe · réflexion de 2,5 s</option>
            <option value="revision">Révision · réflexion de 0,85 s</option>
          </select></label>
          {rhythm!=='original'&&<small>Après une question terminée par « ? », la voix laisse le temps de répondre.</small>}
          <button className="btn btn-sm" disabled={working} onClick={() => void generate(true)}>Générer avec minutage par scène</button></div>}
        {timing && selectedTakeId === timing.takeId && timing.source === suggestedText && text===suggestedText && timing.values.length===scenes.length && timing.values.every((value,index) => value.sceneId === scenes[index]?.id) && <div className="narration-sync-review"><strong>Durées mesurées sur la voix générée</strong><span>{timing.values.length} scènes · {formatDuration(timing.values.reduce((sum,item) => sum + item.dureeMs,0))}</span><span>{timing.values.filter((v,i)=>{const text=scenes[i].texteAffiche,lab=decode(text),visuel=lab?null:decodeVisuel(text);const count=lab?guide(lab).length:visuel?model(visuel.kind,visuel.source).steps.length:0;return count>0&&v.partMs?.length===count}).length} atelier(s) avec repères internes</span>
          <details style={{width:'100%'}}><summary>Voir le minutage de chaque scène</summary>
            <ol style={{maxHeight:180,overflow:'auto'}}>{timing.values.map((v,i)=><li key={v.sceneId}>{scenes[i].titre||'Scène '+(i+1)} · {formatDuration(v.dureeMs)} {v.partMs?.length?' · '+v.partMs.length+' étapes':''}</li>)}</ol>
          </details>
          {timing.rhythm!=='original'&&<label><input type="checkbox" checked={fade} onChange={e=>setFade(e.target.checked)}/> Remplacer les transitions par un fondu de sortie pendant les pauses</label>}
          <button className="btn btn-primary btn-sm" disabled={working} onClick={applyTiming}>Adapter les durées des scènes</button></div>}
      </div>

      <div className="narration-takes">
        <div className="narration-take-list" aria-label="Prises de narration">
          {track?.prises.length ? track.prises.map((take) => {
            const final = track.priseFinaleId === take.id
            return (
              <article
                key={take.id}
                className={`narration-take ${selectedTakeId === take.id ? 'selected' : ''}`}
                onClick={() => setSelectedTakeId(take.id)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault()
                    setSelectedTakeId(take.id)
                  }
                }}
                role="button"
                tabIndex={0}
              >
                <span className="take-main">
                  <strong>Prise {take.ordre}</strong>
                  <small>{take.source === 'kokoro' ? kokoroLabel(take.voixId) : take.source === 'piper' ? (take.voixId === 'fr_FR-mls-grave' ? 'Voix grave' : take.voixId === 'fr_FR-mls-claire' ? 'Voix claire' : 'SIWIS') : 'Audio importé'} · {formatDuration(take.dureeMs)}</small>
                </span>
                {final ? (
                  <span className="final-badge"><CheckCircle2 size={13} /> Finale</span>
                ) : (
                  <button
                    type="button"
                    className="take-select-final"
                    onClick={(event) => { event.stopPropagation(); void selectFinal(take.id) }}
                  >Choisir</button>
                )}
              </article>
            )
          }) : <p className="narration-empty">Aucune prise. Générez une voix ou importez un fichier audio.</p>}
        </div>
        <NarrationWaveform projectId={project.id} takeId={selectedTakeId} />
      </div>
    </section>
  )
}
