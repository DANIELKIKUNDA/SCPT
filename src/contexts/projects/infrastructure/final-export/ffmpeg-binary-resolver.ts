import { existsSync } from 'node:fs'
import ffmpegPath from 'ffmpeg-static'
import { RenderInternals } from '@remotion/renderer'

function unpackAsarPath(value: string): string {
  return value.includes('app.asar') ? value.replace('app.asar', 'app.asar.unpacked') : value
}

function assertBinary(value: string | null | undefined, code: string): string {
  if (!value) throw new Error(code)
  const resolved = unpackAsarPath(value)
  if (!existsSync(resolved)) throw new Error(code)
  return resolved
}

export function resolveFfmpegExecutable(): string {
  return assertBinary(ffmpegPath, 'FFMPEG_NOT_FOUND')
}

export function resolveFfprobeExecutable(): string {
  // Reuse the maintained native probe already shipped with our pinned renderer.
  // ffprobe-static previously shipped a 2018 binary from the defunct Zeranoe site.
  return assertBinary(RenderInternals.getExecutablePath({
    type: 'ffprobe', binariesDirectory: null, indent: false, logLevel: 'error'
  }), 'FFPROBE_NOT_FOUND')
}

export function resolvePackagedBinaryPathForTest(value: string): string {
  return unpackAsarPath(value)
}
