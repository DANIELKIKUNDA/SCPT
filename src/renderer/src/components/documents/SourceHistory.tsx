import { digest } from './digest'
import { useEffect, useState } from 'react'
import type { SceneDto } from '../../../../shared/types/electron-api'
import type { DocumentSource } from '../../../../shared/types/document-source'
function Entry({ record, text }: { record: DocumentSource; text: string }) {
  const [status, setStatus] = useState('')
  useEffect(() => {
    let live = true
    setStatus('')
    void digest(
      new TextEncoder().encode(text.slice(record.start, record.start + record.length)).buffer
    )
      .then((hash) => {
        if (live)
          setStatus(hash === record.excerptHash ? 'Extrait inchangé' : 'Extrait modifié ou déplacé')
      })
      .catch(() => {
        if (live) setStatus('Vérification indisponible')
      })
    return () => {
      live = false
    }
  }, [text, record])
  return (
    <li>
      <strong>{record.file}</strong>
      <div>
        {record.location} · {record.target === 'texteAffiche' ? 'Écran' : 'Narration'}
      </div>
      <div>
        {record.mode === 'ocr' ? 'Lecture d’image' : record.mode === 'table' ? 'Tableau' : 'Texte'}{' '}
        · {status}
      </div>
      <small title={record.sha256}>SHA-256 · {record.sha256.slice(0, 16)}…</small>
    </li>
  )
}
export function SourceHistory({ scene }: { scene: SceneDto }) {
  const [open, setOpen] = useState(false)
  if (!scene.sources?.length) return null
  return (
    <details className="source-history" onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary>Sources de la scène ({scene.sources.length})</summary>
      {open && (
        <ol>
          {scene.sources.map((record, i) => (
            <Entry key={i} record={record} text={scene[record.target] ?? ''} />
          ))}
        </ol>
      )}
    </details>
  )
}
