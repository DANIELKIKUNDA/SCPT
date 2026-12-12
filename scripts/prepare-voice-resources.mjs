import { createHash } from 'node:crypto'
import { existsSync } from 'node:fs'
import { readFile, writeFile, rename, rm } from 'node:fs/promises'
import { resolve } from 'node:path'

const target = resolve('resources/voices/fr/fr_FR-mls-medium/model.onnx')
const digest = '0ed223f78466917f2bae05ee90096ce69ab1fdeb251f55590d0e7422d234e162'
const size = 76733750
const valid = (bytes) => bytes.length === size && createHash('sha256').update(bytes).digest('hex') === digest
if (!existsSync(target) || !valid(await readFile(target))) {
  const url = 'https://huggingface.co/rhasspy/piper-voices/resolve/03b8afc6a42ab34599a268d00c874e0024f4345c/fr/fr_FR/mls/medium/fr_FR-mls-medium.onnx'
  const response = await fetch(url, { signal: AbortSignal.timeout(180000) })
  if (!response.ok) throw new Error('Téléchargement du modèle vocal impossible')
  const bytes = Buffer.from(await response.arrayBuffer())
  if (!valid(bytes)) throw new Error('Empreinte du modèle vocal incorrecte')
  const temporary = target + '.tmp'
  try { await writeFile(temporary, bytes); await rename(temporary, target) } finally { await rm(temporary, { force: true }) }
}
console.log('Modèle vocal MLS vérifié')
