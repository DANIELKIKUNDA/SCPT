import { useEffect, useRef, useState } from 'react'
import { Clapperboard } from 'lucide-react'
import type { DeclinaisonFormatDto, FinalExportDto, ProjectDto } from '../../../../shared/types/electron-api'
import { kokoroIds } from '../../../../shared/narration-voices'
import { unwrapIpc } from '../../lib/ipc'
import { applySceneTiming } from '../../lib/scene-timing'
import { useEditorStore } from '../../stores/editor-store'
import { saveEditor } from '../../stores/save-editor'
import { currentRender } from './production'

const stages = ['Voix', 'Minutage', 'Sous-titres', 'Format', 'Images de la vidéo', 'Fichier MP4']
const pause = (ms: number): Promise<void> => new Promise(done => setTimeout(done, ms))

// Un code interne n’aide pas l’enseignant : le message général le remplace.
const clear = (diagnostic: string | null): string | undefined => diagnostic && !/^[A-Z0-9_]+$/u.test(diagnostic) ? diagnostic : undefined

/** Enchaîne les étapes existantes. Ce qui est déjà prêt et à jour est repris, pas refait. */
export function AutoProduce({ project, refreshed, busy }: { project: ProjectDto; refreshed: () => void; busy: (value: boolean) => void }): JSX.Element {
  const scenes = useEditorStore(s => s.scenes)
  const [format, setFormat] = useState<DeclinaisonFormatDto>('HORIZONTAL_16_9'), [stage, setStage] = useState(-1), [percent, setPercent] = useState<number>(), [message, setMessage] = useState(''), [done, setDone] = useState<FinalExportDto>()
  const stop = useRef(false), current = useRef<() => Promise<unknown>>(), alive = useRef(true)
  useEffect(() => { alive.current = true; return () => { alive.current = false; stop.current = true } }, [])
  const blank = scenes.findIndex(s => !s.narrationTexte?.trim()), running = stage >= 0

  async function produce(): Promise<void> {
    const api = window.electronAPI, id = project.id
    if (!api || running) return
    stop.current = false; setMessage(''); setDone(undefined); busy(true)
    const go = (n: number): void => { if (stop.current || useEditorStore.getState().projectId !== id) throw Error('Préparation arrêtée. Les étapes terminées sont gardées.'); setStage(n); setPercent(undefined) }
    try {
      const media = unwrapIpc(await api.mediaList(id)).filter(m => !['originale', 'autorisee', 'libre'].includes(m.droits))
      if (media.length) throw Error('Précisez d’abord les droits de « ' + media[0].nomOriginal + ' » dans Médias.')
      go(0)
      await saveEditor()
      let voice = unwrapIpc(await api.narrationGet({ projectId: id, langue: project.langueSource }))
      const speak = !voice.priseFinaleId || voice.statut === 'obsolete'
      if (speak) {
        const ordered = [...useEditorStore.getState().scenes].sort((a, b) => a.ordre - b.ordre), saved = localStorage.getItem('scpt.voice')
        current.current = () => api.narrationCancel(id)
        voice = unwrapIpc(await api.narrationGenerate({ projectId: id, langue: project.langueSource, texte: ordered.map(s => s.narrationTexte!.trim()).join('\n\n'), voixId: kokoroIds.find(v => v === saved) ?? 'fr_FR-kokoro-studio', rhythm: 'classe', synchronizeScenes: true }))
        const timing = voice.sceneTimings, take = voice.prises.at(-1)
        go(1)
        if (!take || !timing || !applySceneTiming(ordered, timing)) throw Error('Le minutage de la voix ne correspond plus aux scènes. Recommencez.')
        unwrapIpc(await api.narrationSelectFinal({ projectId: id, takeId: take.id }))
        await saveEditor()
      }
      go(2)
      const track = unwrapIpc(await api.subtitlesGet({ projectId: id, langue: project.langueSource }))
      if (speak || track.statut !== 'validee') { unwrapIpc(await api.subtitlesSynchronize({ projectId: id, langue: project.langueSource })); unwrapIpc(await api.subtitlesValidate(id)) }
      go(3)
      let shape = unwrapIpc(await api.declinaisonsList(id)).find(d => d.format === format && !d.obsolete)
      shape ??= unwrapIpc(await api.declinaisonsCreate({ projectId: id, format, langue: project.langueSource, profilExport: 'MVP_PREMIUM' }))
      if (!shape.pretPourRendu) {
        if (shape.statut !== 'valide') shape = unwrapIpc(await api.declinaisonsValidate({ projectId: id, declinaisonId: shape.id }))
        shape = unwrapIpc(await api.declinaisonsMarkReady({ projectId: id, declinaisonId: shape.id }))
      }
      go(4)
      const ready = shape, jobs = unwrapIpc(await api.renderList(id))
      let job = jobs.find(j => j.declinaisonId === ready.id && (j.actif || currentRender(j, [ready]))) ?? unwrapIpc(await api.renderStart({ projectId: id, declinaisonId: ready.id }))
      current.current = () => api.renderCancel({ projectId: id, jobId: job.id })
      while (job.actif) { await pause(1500); if (!alive.current) return; job = unwrapIpc(await api.renderList(id)).find(j => j.id === job.id)!; setPercent(Math.round(job.progression)) }
      if (job.statut !== 'termine') throw Error(stop.current ? 'Préparation arrêtée. Les blocs déjà calculés seront repris.' : clear(job.diagnostic) ?? 'Le rendu n’a pas abouti. Recommencez : les blocs terminés sont repris.')
      go(5)
      let file = unwrapIpc(await api.finalExportList(id)).find(e => e.renderJobId === job.id && (e.actif || e.statut === 'termine' && e.narrationTakeId === voice.priseFinaleId && e.sourceRenderChecksum === job.checksum)) ?? unwrapIpc(await api.finalExportStart({ projectId: id, renderJobId: job.id }))
      current.current = () => api.finalExportCancel({ projectId: id, exportId: file.id })
      while (file.actif) { await pause(1000); if (!alive.current) return; file = unwrapIpc(await api.finalExportList(id)).find(e => e.id === file.id)!; setPercent(Math.round(file.progression)) }
      if (file.statut !== 'termine') throw Error(stop.current ? 'Préparation arrêtée.' : clear(file.diagnostic) ?? 'Le fichier final n’a pas pu être créé.')
      setDone(file); setMessage('Vidéo prête. Regardez-la en entier avant de la publier.')
    } catch (e) { setMessage(e instanceof Error ? e.message : 'Préparation interrompue.') } finally { current.current = undefined; busy(false); if (alive.current) { setStage(-1); refreshed() } }
  }
  return <section className="auto-produce" aria-label="Préparation automatique">
    <div><strong>Tout préparer d’un coup</strong><small>{blank >= 0 ? scenes.length ? `Écrivez d’abord ce que dit la voix dans la scène ${blank + 1}.` : 'Ajoutez d’abord un cours ou des scènes.' : 'Voix, minutage, sous-titres, images et fichier MP4. Laissez SCPT ouvert.'}</small></div>
    <select aria-label="Format de la vidéo" value={format} disabled={running} onChange={e => setFormat(e.target.value as DeclinaisonFormatDto)}><option value="HORIZONTAL_16_9">YouTube · horizontal</option><option value="VERTICAL_9_16">TikTok · vertical</option></select>
    {running ? <button type="button" onClick={() => { stop.current = true; void current.current?.() }}>Arrêter</button> : <button type="button" className="auto-start" disabled={blank >= 0 || !scenes.length} onClick={() => void produce()}><Clapperboard size={15} /> Créer la vidéo</button>}
    {running && <p role="status">Étape {stage + 1} sur {stages.length} · {stages[stage]}{percent === undefined ? '…' : ' · ' + percent + ' %'}<progress max={100} value={percent} aria-label={stages[stage]} /></p>}
    {message && <p role={done ? 'status' : 'alert'}>{message}{done && <button type="button" onClick={() => void window.electronAPI?.finalExportShowInFolder({ projectId: project.id, exportId: done.id })}>Voir le fichier</button>}</p>}
  </section>
}
