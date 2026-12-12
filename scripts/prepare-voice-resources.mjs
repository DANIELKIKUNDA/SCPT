import { createHash } from 'node:crypto'
import { existsSync } from 'node:fs'
import { readFile, writeFile, rename, rm } from 'node:fs/promises'
import { resolve } from 'node:path'

const target = resolve('resources/voices/fr/fr_FR-upmc-medium/model.onnx')
const digest = '5fb1f33170653efe62f5d209d7c89743c5402e24e6010cb0b66cd39ec836e315'
const size = 76753841
const valid = (bytes) => bytes.length === size && createHash('sha256').update(bytes).digest('hex') === digest
if (!existsSync(target) || !valid(await readFile(target))) {
  const url = 'https://huggingface.co/rhasspy/piper-voices/resolve/03b8afc6a42ab34599a268d00c874e0024f4345c/fr/fr_FR/upmc/medium/fr_FR-upmc-medium.onnx'
  const response = await fetch(url, { signal: AbortSignal.timeout(180000) })
  if (!response.ok) throw new Error('Téléchargement du modèle vocal impossible')
  const bytes = Buffer.from(await response.arrayBuffer())
  if (!valid(bytes)) throw new Error('Empreinte du modèle vocal incorrecte')
  const temporary = target + '.tmp'
  try { await writeFile(temporary, bytes); await rename(temporary, target) } finally { await rm(temporary, { force: true }) }
}
console.log('Modèle vocal UPMC vérifié')
