import { Unzip, UnzipInflate } from 'fflate'

export type Passage = { origin: string; text: string }
export const maxFile = 16 * 1024 * 1024
const maxText = 400_000
const limit = () => {
  throw new Error('Document trop volumineux. Séparez-le en chapitres.')
}
const invalid = (): never => {
  throw new Error('Document incomplet ou illisible. Vérifiez son format.')
}

function archive(data: Uint8Array, word: boolean) {
  const files = new Map<string, string>()
  let bytes = 0,
    count = 0,
    pending = 0
  const zip = new Unzip((file) => {
    if (++count > 2000) limit()
    if (
      !(word
        ? file.name === 'word/document.xml'
        : /^ppt\/(presentation\.xml|_rels\/presentation\.xml\.rels|slides\/slide\d+\.xml)$/.test(
            file.name
          ))
    )
      return
    if (files.has(file.name)) invalid()
    pending++
    const decoder = new TextDecoder('utf-8', { fatal: true })
    let xml = ''
    file.ondata = (error, chunk, final) => {
      if (error) invalid()
      bytes += chunk.length
      if (bytes > 6 * 1024 * 1024) limit()
      xml += decoder.decode(chunk, { stream: !final })
      if (final) {
        files.set(file.name, xml)
        pending--
      }
    }
    file.start()
  })
  zip.register(UnzipInflate)
  for (let i = 0; i < data.length; i += 4096) {
    zip.push(data.subarray(i, i + 4096), i + 4096 >= data.length)
  }
  if (pending) invalid()
  return (name: string) => {
    const source = files.get(name)
    if (!source || /<!DOCTYPE|<!ENTITY/i.test(source)) return invalid()
    const doc = new DOMParser().parseFromString(source, 'application/xml')
    if (doc.querySelector('parsererror')) invalid()
    return doc
  }
}

function elements(node: Document | Element, name: string) {
  return Array.from(node.getElementsByTagNameNS('*', name))
}

// Read only inert text nodes. Never resolve external links, macros or embedded objects.
function blocks(doc: Document) {
  const result: string[] = []
  let line = '',
    row: string[] | undefined,
    depth = 0
  const visit = (el: Element) => {
    if (++depth > 100) limit()
    const tag = el.localName
    if (tag === 't') line += el.textContent ?? ''
    else if (tag === 'tab') line += '\t'
    else if (tag === 'br') line += '\n'
    else if (tag === 'drawing' || tag === 'pic') line += ' [Illustration] '
    else if (tag === 'oMath') line += ' [Formule à vérifier] '
    else if (tag !== 'del' && tag !== 'AlternateContent') {
      if (tag === 'tr') row = []
      for (const child of Array.from(el.children)) visit(child)
      if (tag === 'p' && !row && line.trim()) {
        result.push(line.trim())
        line = ''
      }
      if (tag === 'tc' && row) {
        row.push(line.trim())
        line = ''
      }
      if (tag === 'tr' && row) {
        result.push(row.join(' | '))
        row = undefined
      }
    }
    depth--
  }
  visit(doc.documentElement)
  return result
}

export function office(data: Uint8Array, word: boolean): Passage[] {
  const read = archive(data, word)
  if (word) {
    const lines = blocks(read('word/document.xml'))
    if (!lines.length) invalid()
    if (lines.length > 5000 || lines.join('').length > maxText) limit()
    return lines.map((text, i) => ({ origin: 'Bloc Word ' + (i + 1), text }))
  }
  const slides = elements(read('ppt/presentation.xml'), 'sldId')
  if (!slides.length) invalid()
  if (slides.length > 120) limit()
  const links = new Map(
    elements(read('ppt/_rels/presentation.xml.rels'), 'Relationship')
      .filter((el) => el.getAttribute('TargetMode') !== 'External')
      .map((el) => [el.getAttribute('Id'), el.getAttribute('Target')])
  )
  let total = 0
  return slides.map((slide, i) => {
    const id = Array.from(slide.attributes).find(
      (a) => a.localName === 'id' && a.namespaceURI
    )?.value
    const path = id && links.get(id)?.replace(/^\/ppt\//, '')
    if (!path || !/^slides\/slide\d+\.xml$/.test(path)) return invalid()
    const text = blocks(read('ppt/' + path)).join('\n')
    total += text.length
    if (total > maxText) limit()
    return { origin: 'Diapositive ' + (i + 1), text }
  })
}

async function pdf(data: Uint8Array, signal: AbortSignal) {
  const [api, worker] = await Promise.all([
    import('pdfjs-dist'),
    import('pdfjs-dist/build/pdf.worker.min.mjs?url')
  ])
  signal.throwIfAborted()
  api.GlobalWorkerOptions.workerSrc = worker.default
  const task = api.getDocument({
    data,
    useWorkerFetch: false,
    stopAtErrors: true,
    disableFontFace: true
  })
  const stop = () => {
    void task.destroy()
  }
  signal.addEventListener('abort', stop, { once: true })
  try {
    const doc = await task.promise
    if (doc.numPages > 120) limit()
    const pages: Passage[] = []
    let total = 0
    for (let i = 1; i <= doc.numPages; i++) {
      signal.throwIfAborted()
      const page = await doc.getPage(i)
      let text = ''
      for (const item of (await page.getTextContent()).items) {
        if (!('str' in item)) continue
        text += item.str + (item.hasEOL ? '\n' : '')
        if (total + text.length > maxText) limit()
      }
      pages.push({ origin: 'Page ' + i, text: text.trim() })
      total += text.length
      page.cleanup()
    }
    return pages
  } finally {
    signal.removeEventListener('abort', stop)
    if (!signal.aborted) await task.destroy()
  }
}

export async function extract(file: File, signal: AbortSignal) {
  if (file.size > maxFile) limit()
  if (!/\.(pdf|docx|pptx)$/i.test(file.name)) throw Error('Choisissez un PDF, un DOCX ou un PPTX.')
  const data = new Uint8Array(await file.arrayBuffer())
  signal.throwIfAborted()
  try {
    if (/\.pdf$/i.test(file.name)) return await pdf(data, signal)
    return office(data, /\.docx$/i.test(file.name))
  } catch (e) {
    if (e instanceof Error && e.message.startsWith('Document trop volumineux')) throw e
    if (e instanceof Error && e.name === 'PasswordException')
      throw Error('Ce PDF est protégé. Utilisez une copie déverrouillée.')
    return invalid()
  }
}
