import { useEffect, useState } from 'react'
import { unwrapIpc } from '../../lib/ipc'

export function VoiceSample({ voiceId, text }: { voiceId: string; text: string }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [sample, setSample] = useState<Uint8Array>()
  const [url, setUrl] = useState('')
  useEffect(() => {
    if (!sample) return
    const src = URL.createObjectURL(new Blob([new Uint8Array(sample)], { type: 'audio/wav' }))
    setUrl(src)
    return () => URL.revokeObjectURL(src)
  }, [sample])

  async function listen() {
    if (!window.electronAPI) return
    const start =
      text.trim() || 'Observons ensemble. Que remarquez-vous ? Prenez un instant pour réfléchir.'
    const excerpt = start.length <= 220 ? start : start.slice(0, 220).replace(/\s+\S*$/u, '')
    setBusy(true)
    setError('')
    setUrl('')
    setSample(undefined)
    try {
      setSample(
        unwrapIpc(await window.electronAPI.narrationSample({ voixId: voiceId, texte: excerpt }))
      )
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Essai indisponible.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <>
      <button className="btn btn-sm" disabled={busy} onClick={() => void listen()}>
        {busy ? 'Préparation de l’extrait…' : 'Tester la voix sans créer de prise'}
      </button>
      {url && (
        <audio
          aria-label="Essai vocal"
          controls
          autoPlay
          src={url}
          style={{ width: '100%', minHeight: 40 }}
        />
      )}
      {error && <p role="alert">{error}</p>}
    </>
  )
}
