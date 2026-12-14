import { useEffect, useRef, useState } from 'react'
import { useEditorStore } from '../../stores/editor-store'
import { unwrapIpc } from '../../lib/ipc'
import { pagePicture, type Passage } from './extract'

type Props = {
  file: File
  item: Passage
  refreshMedia?: () => Promise<void>
  addText: (text: string) => void
}
export function PicturePanel({ file, item, refreshMedia, addText }: Props) {
  const projetId = useEditorStore((state) => state.projectId)
  const [index, setIndex] = useState(0)
  const [page, setPage] = useState<Uint8Array>()
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [ocr, setOcr] = useState('')
  const [url, setUrl] = useState('')
  const pending = useRef<AbortController>()
  const image = page ?? item.pictures?.[index]
  useEffect(() => () => pending.current?.abort(), [])
  useEffect(() => {
    if (!image) return
    const src = URL.createObjectURL(
      new Blob([new Uint8Array(image)], { type: image[0] === 137 ? 'image/png' : 'image/jpeg' })
    )
    setUrl(src)
    return () => URL.revokeObjectURL(src)
  }, [image])
  async function render() {
    if (!item.pageNumber) return
    setBusy(true)
    setMessage('')
    const controller = new AbortController()
    pending.current = controller
    try {
      setPage(await pagePicture(file, item.pageNumber, controller.signal))
    } catch {
      setMessage('Impossible de dessiner cette page.')
    } finally {
      setBusy(false)
    }
  }
  async function processImage(action: 'save' | 'ocr') {
    if (!image || !projetId || !window.electronAPI) return
    setBusy(true)
    setMessage('')
    setOcr('')
    try {
      const source = file.name.slice(0, 60) + ' - ' + item.origin + ' - ' + (index + 1)
      const result = unwrapIpc(
        await window.electronAPI.documentImage({ projetId, image, action, source })
      )
      if (action === 'save') {
        await refreshMedia?.()
        setMessage(
          'Disponible dans Médias · ' + result + ' · Vérifiez les droits avant publication.'
        )
      } else setOcr(result)
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Traitement impossible.')
    } finally {
      setBusy(false)
    }
  }
  if (!image && !item.pageNumber) return null
  return (
    <section className="course-picture" aria-label="Illustration du document">
      {!image && (
        <button type="button" className="btn" disabled={busy} onClick={() => void render()}>
          Voir la page en image
        </button>
      )}
      {item.pictures && item.pictures.length > 1 && (
        <select
          aria-label="Illustration"
          disabled={busy}
          value={index}
          onChange={(e) => {
            setIndex(Number(e.target.value))
            setOcr('')
            setMessage('')
          }}
        >
          {item.pictures.map((_, i) => (
            <option key={i} value={i}>
              Illustration {i + 1}
            </option>
          ))}
        </select>
      )}
      {url && (
        <>
          <img src={url} alt={item.origin} />
          <button
            type="button"
            disabled={busy}
            className="btn"
            onClick={() => void processImage('save')}
          >
            Ajouter aux médias
          </button>
          <button
            type="button"
            disabled={busy}
            className="btn"
            onClick={() => void processImage('ocr')}
          >
            Lire le texte de l’image en français
          </button>
        </>
      )}
      {busy && <p role="status">Traitement local en cours…</p>}
      {message && <p role="status">{message}</p>}
      {ocr && (
        <>
          <label>
            Texte reconnu · Vérifiez les nombres et les accents
            <textarea
              aria-label="Texte reconnu"
              rows={3}
              value={ocr}
              onChange={(e) => setOcr(e.target.value)}
            />
          </label>
          <button
            type="button"
            className="btn"
            onClick={() => {
              addText(ocr)
              setOcr('')
            }}
          >
            Ajouter le texte reconnu à l’extrait
          </button>
        </>
      )}
    </section>
  )
}
