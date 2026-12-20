import { Storyboard } from './ScenarioDialog'
import { digest } from './digest'
import type { DocumentSource } from '../../../../shared/types/document-source'
import { PicturePanel } from './PicturePanel'
import { useEffect, useRef, useState } from 'react'
import { FileInput, X } from 'lucide-react'
import { extract, type Passage } from './extract'
import './document.css'

const steps = ['Données', 'Inconnues', 'Formules', 'Résolution et applications numériques', 'Résultats']

function prepareExercise(statement: string, answers: string[]) {
  const sections = steps.flatMap((title, i) => {
    const answer = answers[i]?.trim()
    return answer ? [title + '\n' + answer] : []
  })
  return [statement.trim(), ...sections].filter(Boolean).join('\n\n')
}

type Target = 'texteAffiche' | 'narrationTexte'
type Props = {
  refreshMedia?: () => Promise<void>
  scene: Record<Target, string | null> & { sources?: DocumentSource[] }
  append: (key: Target, value: string, record: DocumentSource) => void
}

export function DocumentImport({ scene, append, refreshMedia }: Props) {
  const [guided, setGuided] = useState(false)
  const [answers, setAnswers] = useState<string[]>([])
  const [hash, setHash] = useState('')
  const [mode, setMode] = useState<DocumentSource['mode']>('text')
  const [adding, setAdding] = useState(false)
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
    setGuided(false)
    setAnswers([])
    setIndex(i)
    setMode('text')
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
      controller.signal.throwIfAborted()
      const sha = await digest(await file.arrayBuffer())
      if (!controller.signal.aborted) setHash(sha)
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
  const excerpt = guided ? prepareExercise(draft, answers) : draft.trim()
  const hasCues = guided && /^\[\d{1,3}:\d{2}\]/mu.test(excerpt)
  function value(key: Target) {
    return [scene[key], excerpt].filter(Boolean).join('\n')
  }
  async function add(key: Target) {
    if (!excerpt || value(key).length > 20000) return
    if (adding || !hash || !source) return
    if ((scene.sources?.length ?? 0) >= 100) {
      setError('Cette scène contient déjà 100 extraits. Créez une autre scène.')
      return
    }
    const signal = request.current?.signal
    setAdding(true)
    try {
      const excerptHash = await digest(new TextEncoder().encode(excerpt).buffer)
      if (signal?.aborted) return
      append(key, value(key), {
        file: source.name.replace(/[/\\:\p{Cc}]/gu, '_').slice(-255),
        sha256: hash,
        location: pages[index].origin,
        target: key,
        mode,
        start: value(key).length - excerpt.length,
        length: excerpt.length,
        excerptHash
      })
      dialog.current?.close()
    } catch {
      setError('Impossible de mémoriser la référence de cet extrait.')
    } finally {
      setAdding(false)
    }
  }
  return (
    <>
      <button
        className="btn btn-ghost"
        type="button"
        onClick={() => {
          if (request.current?.signal.aborted) request.current = new AbortController()
          dialog.current?.showModal()
        }}
      >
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
                onClick={() => {
                  setMode('table')
                  setDraft(pages[index].table ?? draft)
                }}
              >
                Reprendre tout le tableau
              </button>
            )}
            {source && (
              <PicturePanel
                key={'picture-'+index}
                item={pages[index]}
                file={source}
                refreshMedia={refreshMedia}
                addText={(text) => {
                  setMode('ocr')
                  setDraft((prev) => [prev, text].filter(Boolean).join('\n'))
                }}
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
            <button
              type="button"
              className="btn"
              aria-pressed={guided}
              disabled={adding}
              onClick={() => setGuided(!guided)}
            >
              {guided ? 'Revenir à l’extrait seul' : 'Résolution guidée'}
            </button>
            {guided && (
              <section aria-label="Résolution guidée" style={{ display: 'grid', gap: 12 }}>
                <strong>Résolution guidée</strong>
                <p>
                  Gardez l’énoncé ci-dessus ou adaptez-le. Remplissez les étapes utiles.
                  Les rubriques vides seront omises. Changer de passage ou de fichier efface les réponses.
                </p>
                {steps.map((title, i) => (
                  <label key={title}>
                    {i + 1}. {title}
                    <textarea
                      aria-label={title}
                      rows={2}
                      disabled={adding}
                      value={answers[i] ?? ''}
                      onChange={(event) => {
                        const next = answers.slice()
                        next[i] = event.currentTarget.value
                        setAnswers(next)
                      }}
                    />
                  </label>
                ))}
                <details>
                  <summary>Faire apparaître les étapes au rythme de la voix</summary>
                  <p>
                    Dans une scène Texte, ajoutez au moins deux rubriques à l’écran et choisissez
                    la transition progressive avec une durée positive. Chaque rubrique dispose
                    d’un temps égal. Pour caler un calcul, commencez une nouvelle ligne par
                    [00:12] suivi du calcul pour l’afficher à la douzième seconde de la scène.
                    Utilisez des temps croissants et inférieurs à la durée de la scène.
                    Réservez ces repères au texte affiché.
                  </p>
                </details>
                <strong>Aperçu de l’ajout</strong>
                <div
                  role="region"
                  aria-label="Aperçu de la résolution"
                  style={{ whiteSpace: 'pre-wrap', background: '#f5f8fd', padding: 12, borderRadius: 8 }}
                >
                  {excerpt || 'Aucun texte à ajouter.'}
                </div>
              </section>
            )}
            {!hasCues && <Storyboard key={'storyboard-'+index} pages={pages} index={index} excerpt={excerpt}
              hash={hash} file={name} mode={mode} finish={()=>dialog.current?.close()}/>}
            {!pages[index].text && (
              <p role="status">
                Aucun texte détecté. Affichez la page en image pour essayer la lecture automatique
                ou saisissez le texte.
              </p>
            )}
            <p>
              Vérifiez les formules et tableaux. Les illustrations se conservent séparément dans
              Médias. Les corrections de cet extrait sont temporaires. Le texte sera ajouté à la
              suite. Le nom du fichier et le passage resteront dans les sources de la scène.
            </p>
            {(['texteAffiche', 'narrationTexte'] as const).map((key) => (
              <button
                type="button"
                className="btn btn-primary"
                key={key}
                disabled={(hasCues && key === 'narrationTexte') || adding || !excerpt || value(key).length > 20000}
                onClick={() => void add(key)}
              >
                {key === 'texteAffiche' ? 'Ajouter à l’écran' : 'Ajouter à la narration'}
                {hasCues && key === 'narrationTexte' && ' · Retirez les repères de temps'}
                {value(key).length > 20000 && ' · Extrait trop long'}
              </button>
            ))}
          </>
        )}
      </dialog>
    </>
  )
}
