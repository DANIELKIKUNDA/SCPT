import { PicturePanel } from './PicturePanel'
import { useEffect, useRef, useState } from 'react'
import { FileInput, X } from 'lucide-react'
import { extract, type Passage } from './extract'
import './document.css'

type Target = 'texteAffiche' | 'narrationTexte'
type Props = {
  refreshMedia?: () => Promise<void>
  scene: Record<Target, string | null>
  append: (key: Target, value: string) => void
}

export function DocumentImport({ scene, append, refreshMedia }: Props) {
  const [source, setSource] = useState<File>()
  const picker = useRef<HTMLInputElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const request = useRef<AbortController>()
  const [pages, setPages] = useState<Passage[]>([])
  const [index, setIndex] = useState(0)
  const [draft, setDraft] = useState('')
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => () => request.current?.abort(), [])
  function select(i: number, items = pages) {
    setIndex(i)
    setDraft(items[i]?.text ?? '')
  }
  async function load(file: File) {
    request.current?.abort()
    const controller = new AbortController()
    request.current = controller
    setSource(file)
    setName(file.name)
    setPages([])
    setDraft('')
    setError('')
    setBusy(true)
    const timer = setTimeout(() => {
      if (controller.signal.aborted) return
      controller.abort()
      setBusy(false)
      setError('Lecture trop longue. Essayez un document plus court.')
    }, 30000)
    try {
      const result = await extract(file, controller.signal)
      if (controller.signal.aborted) return
      setPages(result)
      select(0, result)
    } catch (e) {
      if (!controller.signal.aborted)
        setError(e instanceof Error ? e.message : 'Lecture impossible.')
    } finally {
      clearTimeout(timer)
      if (request.current === controller) setBusy(false)
    }
  }
  function value(key: Target) {
    return [scene[key], draft.trim()].filter(Boolean).join('\n')
  }
  function add(key: Target) {
    if (!draft.trim() || value(key).length > 20000) return
    append(key, value(key))
    dialog.current?.close()
  }
  return (
    <>
      <button className="btn btn-ghost" type="button" onClick={() => dialog.current?.showModal()}>
        <FileInput size={16} /> Importer un document
      </button>
      <dialog
        className="lesson-import"
        ref={dialog}
        aria-label="Importer un document"
        onClose={() => request.current?.abort()}
      >
        <header>
          <strong>Préparer un extrait</strong>
          <button
            type="button"
            className="icon-btn"
            aria-label="Fermer"
            onClick={() => dialog.current?.close()}
          >
            <X size={18} />
          </button>
        </header>
        <p>PDF, Word ou PowerPoint · 16 Mo maximum · Lecture sur cet ordinateur</p>
        <button type="button" className="btn" onClick={() => picker.current?.click()}>
          Choisir un fichier sur mon ordinateur
        </button>
        <input
          ref={picker}
          hidden
          type="file"
          aria-label="Document du cours"
          accept=".pdf,.docx,.pptx"
          onChange={(e) => {
            const file = e.currentTarget.files?.[0]
            e.currentTarget.value = ''
            if (file) void load(file)
          }}
        />
        {busy && <p role="status">Lecture en cours…</p>}
        {error && <p role="alert">{error}</p>}
        {pages.length > 0 && (
          <>
            <strong>{name}</strong>
            <select
              aria-label="Passage source"
              value={index}
              onChange={(e) => select(Number(e.target.value))}
            >
              {pages.map((item, i) => (
                <option key={i} value={i}>
                  {item.origin} · {item.text.slice(0, 50) || 'Sans texte'}
                </option>
              ))}
            </select>
            {pages[index].table && (
              <button
                type="button"
                className="btn"
                disabled={draft !== pages[index].text}
                onClick={() => setDraft(pages[index].table ?? draft)}
              >
                Reprendre tout le tableau
              </button>
            )}
            {source && (
              <PicturePanel
                key={index}
                item={pages[index]}
                file={source}
                refreshMedia={refreshMedia}
                addText={(text) => setDraft((prev) => [prev, text].filter(Boolean).join('\n'))}
              />
            )}
            <label>
              Extrait à relire et à adapter
              <textarea
                aria-label="Extrait du document"
                value={draft}
                rows={6}
                onChange={(e) => setDraft(e.target.value)}
              />
            </label>
            {!pages[index].text && (
              <p role="status">
                Aucun texte détecté. Affichez la page en image pour essayer la lecture automatique
                ou saisissez le texte.
              </p>
            )}
            <p>
              Vérifiez les formules et tableaux. Les illustrations se conservent séparément dans
              Médias. Les corrections de cet extrait sont temporaires. Le texte sera ajouté à la
              suite.
            </p>
            {(['texteAffiche', 'narrationTexte'] as const).map((key) => (
              <button
                type="button"
                className="btn btn-primary"
                key={key}
                disabled={!draft.trim() || value(key).length > 20000}
                onClick={() => add(key)}
              >
                {key === 'texteAffiche' ? 'Ajouter à l’écran' : 'Ajouter à la narration'}
                {value(key).length > 20000 && ' · Extrait trop long'}
              </button>
            ))}
          </>
        )}
      </dialog>
    </>
  )
}
