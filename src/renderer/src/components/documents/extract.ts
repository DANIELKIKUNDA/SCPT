import { Unzip, UnzipInflate } from 'fflate'

import { linearMath } from './math'
export type Passage = {
  origin: string
  text: string
  pictures?: Uint8Array[]
  pageNumber?: number
  table?: string
}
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
  const pictures = new Map<string, Uint8Array>()
  let imageBytes = 0
  const zip = new Unzip((file) => {
    if (++count > 2000) limit()
    const picture = /^(word|ppt)\/media\/[\w.-]+\.(png|jpe?g)$/i.test(file.name)
    if (
      !picture &&
      !(word
        ? ['word/document.xml', 'word/_rels/document.xml.rels'].includes(file.name)
        : /^ppt\/(presentation\.xml|_rels\/presentation\.xml\.rels|slides\/(slide\d+\.xml|_rels\/slide\d+\.xml\.rels))$/.test(
            file.name
          ))
    )
      return
    if (files.has(file.name) || pictures.has(file.name)) invalid()
    pending++
    const chunks: Uint8Array[] = []
    let size = 0
    file.ondata = (error, chunk, final) => {
      if (error) invalid()
      size += chunk.length
      if (picture) {
        imageBytes += chunk.length
        if (imageBytes > 24 * 1024 * 1024) limit()
      } else {
        bytes += chunk.length
        if (bytes > 6 * 1024 * 1024) limit()
      }
      chunks.push(chunk)
      if (final) {
        const buffer = new Uint8Array(size)
        let offset = 0
        for (const part of chunks) {
          buffer.set(part, offset)
          offset += part.length
        }
        if (picture) pictures.set(file.name, buffer)
        else files.set(file.name, new TextDecoder('utf-8', { fatal: true }).decode(buffer))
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
  const read = (name: string) => {
    const source = files.get(name)
    if (!source || /<!DOCTYPE|<!ENTITY/i.test(source)) return invalid()
    const doc = new DOMParser().parseFromString(source, 'application/xml')
    if (doc.querySelector('parsererror')) invalid()
    return doc
  }
  function relations(name: string) {
    const map = new Map<string, Uint8Array>()
    if (files.has(name))
      for (const link of elements(read(name), 'Relationship')) {
        if (link.getAttribute('TargetMode') === 'External') continue
        const id = link.getAttribute('Id')
        const target = link.getAttribute('Target') ?? ''
        const path = word
          ? target.replace(/^\/word\//, '')
          : target.replace(/^(\/ppt\/|\.\.\/)/, '')
        if (!/^media\/[\w.-]+$/.test(path)) continue
        const bytes = pictures.get((word ? 'word/' : 'ppt/') + path)
        if (id && bytes) map.set(id, bytes)
      }
    return map
  }
  return { read, relations }
}

function elements(node: Document | Element, name: string) {
  return Array.from(node.getElementsByTagNameNS('*', name))
}

// Read only inert text nodes. Never resolve external links, macros or embedded objects.
function blocks(doc: Document, links: Map<string, Uint8Array>) {
  const result: Omit<Passage, 'origin'>[] = []
  let pictures: Uint8Array[] = []
  const finish = (text: string) => {
    result.push(pictures.length ? { text, pictures } : { text })
    pictures = []
  }
  let line = '',
    row: string[] | undefined,
    depth = 0
  const visit = (el: Element) => {
    if (++depth > 100) limit()
    const tag = el.localName
    if (tag === 't') line += el.textContent ?? ''
    else if (tag === 'tab') line += '\t'
    else if (tag === 'br') line += '\n'
    else if (tag === 'drawing' || tag === 'pic') {
      for (const blip of elements(el, 'blip')) {
        const id = Array.from(blip.attributes).find((a) => a.localName === 'embed')?.value
        const image = id && links.get(id)
        if (image && !pictures.includes(image)) pictures.push(image)
      }
      line += ' [Illustration] '
      if (tag === 'pic' && !row) {
        finish(line.trim())
        line = ''
      }
    } else if (tag === 'oMath') line += linearMath(el)
    else if (tag === 'AlternateContent') {
      const choice = Array.from(el.children).find((child) => child.localName === 'Choice')
      if (choice && elements(choice, 'oMath').length) visit(choice)
      else line += ' [Objet à vérifier] '
    } else if (tag === 'tbl' && row) line += ' [Tableau imbriqué à vérifier] '
    else if (tag !== 'del') {
      const firstRow = result.length
      if (tag === 'tr') {
        if (row) invalid()
        row = []
      }
      for (const child of Array.from(el.children)) visit(child)
      if (tag === 'tbl' && result.length > firstRow + 1) {
        const rows = result.slice(firstRow)
        const table = rows.map((item) => item.text).join('\n')
        for (const item of rows) item.table = table
      }
      if (tag === 'p' && !row && line.trim()) {
        finish(line.trim())
        line = ''
      }
      if (tag === 'p' && row && line.trim()) line += ' / '
      if (tag === 'tc' && row) {
        const value = line.replace(/ \/ $/, '').trim()
        const merged = ['gridSpan', 'vMerge', 'hMerge', 'rowSpan'].some(
          (name) => elements(el, name).length || el.hasAttribute(name)
        )
        row.push((value || '—') + (merged ? ' [fusion]' : ''))
        line = ''
      }
      if (tag === 'tr' && row) {
        finish(row.join(' | '))
        row = undefined
      }
    }
    depth--
  }
  visit(doc.documentElement)
  return result
}

export function office(data: Uint8Array, word: boolean): Passage[] {
  const { read, relations } = archive(data, word)
  if (word) {
    const lines = blocks(read('word/document.xml'), relations('word/_rels/document.xml.rels'))
    if (!lines.length) invalid()
    if (lines.length > 5000 || lines.map((item) => item.text).join('').length > maxText) limit()
    return lines.map((item, i) => ({ origin: 'Bloc Word ' + (i + 1), ...item }))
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
    const items = blocks(
      read('ppt/' + path),
      relations('ppt/slides/_rels/' + path.slice(7) + '.rels')
    )
    const text = items.map((item) => item.text).join('\n')
    const pictures = items.flatMap((item) => item.pictures ?? [])
    total += text.length
    if (total > maxText) limit()
    return { origin: 'Diapositive ' + (i + 1), text, ...(pictures.length ? { pictures } : {}) }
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
      pages.push({ origin: 'Page ' + i, text: text.trim(), pageNumber: i })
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

// Rasterize only the requested page. The file never leaves the renderer.
export async function pagePicture(file: File, number: number, signal: AbortSignal) {
  if (file.size > maxFile) limit()
  const api = await import('pdfjs-dist')
  signal.throwIfAborted()
  const task = api.getDocument({
    data: new Uint8Array(await file.arrayBuffer()),
    useWorkerFetch: false,
    stopAtErrors: true,
    disableFontFace: true,
    maxImageSize: 16000000
  })
  const canvas = document.createElement('canvas')
  const stop = () => {
    void task.destroy()
  }
  signal.addEventListener('abort', stop, { once: true })
  try {
    signal.throwIfAborted()
    const page = await (await task.promise).getPage(number)
    const base = page.getViewport({ scale: 1 })
    const viewport = page.getViewport({
      scale: Math.min(3, 2100 / Math.max(base.width, base.height))
    })
    if (
      !Number.isFinite(viewport.width + viewport.height) ||
      Math.min(viewport.width, viewport.height) < 1
    )
      invalid()
    canvas.width = Math.ceil(viewport.width)
    canvas.height = Math.ceil(viewport.height)
    await page.render({ canvas, viewport }).promise
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
    if (!blob) return invalid()
    return new Uint8Array(await blob.arrayBuffer())
  } finally {
    signal.removeEventListener('abort', stop)
    canvas.width = canvas.height = 0
    if (!signal.aborted) await task.destroy()
  }
}
