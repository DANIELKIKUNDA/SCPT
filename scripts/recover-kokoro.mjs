// Offline resources only. Never execute the downloaded installer or reuse its code.
import { createReadStream, createWriteStream } from 'node:fs'
import { mkdir, open, readFile, stat } from 'node:fs/promises'
import { join } from 'node:path'
import { pipeline } from 'node:stream/promises'
import { execFileSync } from 'node:child_process'

// Same immutable release, size and digest as scripts/telecharger-scpt.cmd.
const release = 'https://github.com/DANIELKIKUNDA/SCPT/releases/download/v2.0.0-alpha.24/SCPT-V2-Preview-Setup-2.0.0-alpha.24.exe'
const installerHash = '976d1f1cd0a28171d5b2d44c473dcd125f163c826c713132c67cb6635b571475'

// Electron Builder stores a 7z payload inside its NSIS executable.
// Extract only after authenticating the complete installer, even when the download looks valid.
export async function copyPayload(installer, archive) {
  const file = await open(installer, 'r')
  let start, length
  try {
    const { size } = await file.stat()
    const prefix = Buffer.alloc(Math.min(size, 8 * 1024 * 1024))
    const { bytesRead } = await file.read(prefix, 0, prefix.length, 0)
    const magic = Buffer.from('377abcaf271c00', 'hex')
    for (let i = prefix.indexOf(magic); i >= 0 && i + 32 <= bytesRead; i = prefix.indexOf(magic, i + 1)) {
      const bytes = 32n + prefix.readBigUInt64LE(i + 12) + prefix.readBigUInt64LE(i + 20)
      if (bytes > 100n * 1024n * 1024n && bytes <= BigInt(size - i)) {
        start = i
        length = Number(bytes)
        break
      }
    }
  } finally { await file.close() }
  if (start === undefined) throw Error('Archive SCPT embarquée introuvable')
  await pipeline(createReadStream(installer, { start, end: start + length - 1 }), createWriteStream(archive, { flags: 'wx' }))
}

export async function recoverModel(temp, expectedSource, digest) {
  const installer = join(temp, 'setup.exe')
  const archive = join(temp, 'model.7z')
  const extracted = join(temp, 'verified')
  console.log('Récupération du modèle depuis le paquet SCPT alpha.24 vérifié')
  const response = await fetch(release, { signal: AbortSignal.timeout(600000) })
  if (!response.ok || !response.body) throw Error('Paquet SCPT indisponible, HTTP ' + response.status)
  await pipeline(response.body, createWriteStream(installer, { flags: 'wx' }))
  if ((await stat(installer)).size !== 591430619 || await digest(installer) !== installerHash) {
    throw Error('Taille ou empreinte du paquet SCPT incorrecte')
  }
  await copyPayload(installer, archive)
  await mkdir(extracted)
  execFileSync('7z.exe', ['x', '-y', '-o' + extracted, archive, 'resources/resources/kokoro/model/*'], { stdio: 'inherit' })
  const model = join(extracted, 'resources', 'resources', 'kokoro', 'model')
  if (await readFile(join(model, '.verified-source'), 'utf8') !== expectedSource) {
    throw Error('Origine du modèle Kokoro incompatible')
  }
  return model
}
