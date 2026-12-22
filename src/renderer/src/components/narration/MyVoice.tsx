import { useCallback, useEffect, useRef, useState } from 'react'
import { Mic2 } from 'lucide-react'
import { unwrapIpc } from '../../lib/ipc'
import { encodeWav, prepareVoice } from './voice-wav'
import './reading.css'

const script = 'Bonjour chers élèves. Aujourd’hui, nous allons étudier ensemble une nouvelle leçon. Regardez bien le tableau, puis écoutez l’explication. Que remarquez-vous ? Prenons un premier exemple, très simple, et avançons étape par étape. À la fin, vous saurez résoudre l’exercice tout seuls.'

export function MyVoice({ disabled, changed }: { disabled: boolean; changed: (ready: boolean, select: boolean) => void }): JSX.Element {
  const dialog = useRef<HTMLDialogElement>(null), stop = useRef<() => void>(), notify = useRef(changed)
  const [ready, setReady] = useState(false), [recording, setRecording] = useState(false), [seconds, setSeconds] = useState(0), [level, setLevel] = useState(0)
  const [take, setTake] = useState<{ wav: Uint8Array; url: string }>(), [own, setOwn] = useState(false), [message, setMessage] = useState(''), [busy, setBusy] = useState(false)
  notify.current = changed
  useEffect(() => { void window.electronAPI?.voiceStatus?.().then(r => { const s = unwrapIpc(r); setReady(s.recorded); notify.current(s.recorded, false) }).catch(() => undefined) }, [])
  useEffect(() => () => { if (take) URL.revokeObjectURL(take.url) }, [take])
  const end = useCallback(() => { stop.current?.(); stop.current = undefined }, [])
  useEffect(() => end, [end])

  async function record(): Promise<void> {
    setMessage(''); setTake(undefined); setSeconds(0)
    let stream: MediaStream | undefined, context: AudioContext | undefined
    try {
      await window.electronAPI?.voiceMicrophone(true)
      stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: false, noiseSuppression: true, autoGainControl: false } })
      context = new AudioContext({ sampleRate: 24000 })
      const recorder = new MediaRecorder(stream), parts: Blob[] = [], meter = context.createAnalyser(), wave = new Float32Array(1024), from = performance.now()
      context.createMediaStreamSource(stream).connect(meter); meter.fftSize = 1024
      const timer = setInterval(() => {
        meter.getFloatTimeDomainData(wave)
        setLevel(Math.min(1, Math.max(...wave.map(Math.abs)) * 1.3))
        const now = (performance.now() - from) / 1000
        setSeconds(now)
        if (now >= 45) end()
      }, 100)
      recorder.ondataavailable = e => parts.push(e.data)
      recorder.onstop = () => { void (async () => {
        clearInterval(timer); stream!.getTracks().forEach(t => t.stop()); void window.electronAPI?.voiceMicrophone(false); setRecording(false); setLevel(0)
        try {
          const audio = await context!.decodeAudioData(await new Blob(parts).arrayBuffer()), voice = prepareVoice(audio.getChannelData(0), audio.sampleRate)
          setSeconds(voice.seconds)
          if (voice.issue) setMessage(voice.issue)
          else { const wav = encodeWav(voice.samples); setTake({ wav, url: URL.createObjectURL(new Blob([new Uint8Array(wav)], { type: 'audio/wav' })) }) }
        } catch { setMessage('Enregistrement illisible. Recommencez.') } finally { void context!.close() }
      })() }
      stop.current = () => { if (recorder.state !== 'inactive') recorder.stop() }
      recorder.start(); setRecording(true)
    } catch {
      stream?.getTracks().forEach(t => t.stop()); void context?.close(); void window.electronAPI?.voiceMicrophone(false)
      setMessage('Micro indisponible. Branchez un micro, puis autorisez les applications de bureau dans Paramètres Windows, Confidentialité, Microphone.')
    }
  }
  async function change(work: 'save' | 'delete'): Promise<void> {
    const api = window.electronAPI
    if (!api || busy || (work === 'save' && (!take || !own))) return
    if (work === 'delete' && !window.confirm('Supprimer l’enregistrement de votre voix ? Les narrations déjà créées restent.')) return
    setBusy(true); setMessage('')
    try {
      const s = unwrapIpc(await (work === 'save' ? api.voiceSave({ wav: take!.wav, own: true }) : api.voiceDelete()))
      setReady(s.recorded); changed(s.recorded, s.recorded); setTake(undefined); setOwn(false)
      if (work === 'save') dialog.current?.close(); else setMessage('Enregistrement supprimé.')
    } catch (e) { setMessage(e instanceof Error ? e.message : 'Opération impossible.') } finally { setBusy(false) }
  }
  return <>
    <button type="button" className="btn btn-sm" disabled={disabled} onClick={() => { setMessage(''); dialog.current?.showModal() }}><Mic2 size={13} /> {ready ? 'Ma voix' : 'Créer ma voix'}</button>
    <dialog ref={dialog} className="route reading-dialog" aria-label="Créer ma voix" onClose={() => { end(); setTake(undefined); setOwn(false) }}>
      <header><div><small>VOIX PERSONNELLE</small><h2>{ready ? 'Ma voix' : 'Créer ma voix'}</h2></div><button type="button" className="btn" onClick={() => dialog.current?.close()}>Fermer</button></header>
      <div className="reading-body">
        <p>Lisez ce texte une seule fois, à votre rythme de classe, dans un endroit calme. SCPT lira ensuite vos cours avec cette voix.</p>
        <p className="reading-text">{script}</p>
        <div className="voice-record">{recording ? <button type="button" className="btn btn-warn" onClick={end}>Arrêter</button> : <button type="button" className="btn btn-primary" disabled={busy} onClick={() => void record()}>{take ? 'Recommencer' : 'Enregistrer'}</button>}
          <span>{Math.round(seconds)} s{recording && seconds < 15 ? ' · lisez tout le texte' : ''}</span><meter aria-label="Niveau du micro" min={0} max={1} value={level} /></div>
        {take && <><audio aria-label="Votre enregistrement" controls src={take.url} style={{ width: '100%', minHeight: 40 }} />
          <label className="reading-check"><input type="checkbox" checked={own} onChange={e => setOwn(e.target.checked)} /> C’est ma propre voix</label>
          <button type="button" className="btn btn-primary" disabled={busy || !own} onClick={() => void change('save')}>Utiliser cette voix</button></>}
        {message && <p role="alert">{message}</p>}
        <p>L’enregistrement reste sur cet ordinateur. Il n’est envoyé nulle part.</p>
        {ready && !recording && <button type="button" className="btn" disabled={busy} onClick={() => void change('delete')}>Supprimer ma voix</button>}
      </div>
    </dialog>
  </>
}
