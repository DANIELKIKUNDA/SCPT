import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { execa } from 'execa'
import sharp from 'sharp'
import { z } from 'zod'

export const imageRequest = z
  .object({
    projetId: z.ulid(),
    action: z.enum(['save', 'ocr']),
    image: z
      .instanceof(Uint8Array)
      .refine((bytes) => bytes.length > 8 && bytes.length <= 16 * 1024 * 1024),
    source: z.string().trim().min(1).max(180)
  })
  .strict()

// No archive paths, commands, extensions or file names supplied by the renderer.
export async function normalizePicture(bytes: Uint8Array) {
  const png = [137, 80, 78, 71, 13, 10, 26, 10].every((n, i) => bytes[i] === n)
  if (!png && !(bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255))
    throw Error('Invalid format')
  return sharp(Buffer.from(bytes), { limitInputPixels: 16000000, failOn: 'error' })
    .rotate()
    .resize({ width: 2400, height: 2400, fit: 'inside', withoutEnlargement: true })
    .png()
    .toBuffer()
}
export function pictureName(source: string) {
  return source.replace(/[^\p{L}\p{N} ._-]/gu, '_').slice(0, 112).trim() + '.png'
}
export function sourceName(source: string) {
  return pictureName('Extrait-' + source.slice(0, 112))
}
// Preprocess a copy only. Keep the colour illustration intact for the lesson.
export async function prepareScan(image: Buffer) {
  return sharp(image, { limitInputPixels: 16000000 })
    .flatten({ background: '#ffffff' })
    .greyscale()
    .normalise({ lower: 0, upper: 100 })
    .sharpen({ sigma: 1 })
    .png()
    .toBuffer()
}
// Estimate the background locally: white margins can hide faint ink inside a grey scan.
export async function localContrast(image: Buffer) {
  const mono = sharp(image, { limitInputPixels: 16000000 })
    .flatten({ background: '#fff' })
    .greyscale()
  const { data, info } = await mono.clone().raw().toBuffer({ resolveWithObject: true })
  const background = await mono.blur(14).raw().toBuffer()
  for (let i = 0; i < data.length; i++)
    data[i] = data[i] + 7 < background[i] || data[i] < 55 ? 0 : 255
  return sharp(data, { raw: { width: info.width, height: info.height, channels: 1 } })
    .png()
    .toBuffer()
}
export async function recognizeFrench(image: Buffer) {
  const program =
    process.platform === 'win32'
      ? join(process.env.ProgramFiles || 'C:\\Program Files', 'Tesseract-OCR', 'tesseract.exe')
      : '/usr/bin/tesseract'
  if (!existsSync(program)) return null
  try {
    const deadline = Date.now() + 45000
    for (const prepare of [prepareScan, localContrast]) {
      const input = await prepare(image)
      const timeout = deadline - Date.now()
      if (timeout <= 0) return null
      const result = await execa(program, ['stdin', 'stdout', '-l', 'fra', '--psm', '6'], {
        input,
        shell: false,
        timeout,
        maxBuffer: 256000,
        windowsHide: true,
        env: { OMP_THREAD_LIMIT: '1' }
      })
      if (result.stdout.trim()) return result.stdout.trim()
    }
    return ''
  } catch {
    return null
  }
}
