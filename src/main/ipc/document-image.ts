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
export function sourceName(source: string) {
  return 'Extrait-' + source.replace(/[^\p{L}\p{N} ._-]/gu, '_').slice(0, 112) + '.png'
}
export async function recognizeFrench(image: Buffer) {
  const program =
    process.platform === 'win32'
      ? join(process.env.ProgramFiles || 'C:\\Program Files', 'Tesseract-OCR', 'tesseract.exe')
      : '/usr/bin/tesseract'
  if (!existsSync(program)) return null
  try {
    const result = await execa(program, ['stdin', 'stdout', '-l', 'fra', '--psm', '6'], {
      input: image,
      shell: false,
      timeout: 45000,
      maxBuffer: 256000,
      windowsHide: true,
      env: { OMP_THREAD_LIMIT: '1' }
    })
    return result.stdout.trim()
  } catch {
    return null
  }
}
