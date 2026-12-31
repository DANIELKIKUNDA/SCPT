// @vitest-environment node
import { expect, it } from 'vitest'
import { mkdtemp, rm, truncate } from 'node:fs/promises'
import { join } from 'node:path'
import { execa } from 'execa'
import { resolveFfmpegExecutable } from '../final-export/ffmpeg-binary-resolver'
import { renderCheckpointed } from './render-checkpoints'

it('reprend un dossier relatif avec espaces et répare seulement le bloc altéré', async () => {
  const directory = await mkdtemp('scpt essai-')
  try {
    const built: number[] = []
    let first = ''
    const run = () => renderCheckpointed({
      directory, fingerprint: 'relative', frames: 21, seconds: 10,
      spec: { width: 64, height: 64, fps: 2 },
      signal: new AbortController().signal, progress: () => undefined,
      output: join(directory, 'film.mp4'),
      render: async ([start, end], file) => {
        built.push(start)
        if (start === 0) first = file.replace(/\.partial\.mp4$/, '')
        await execa(resolveFfmpegExecutable(), [
          '-v', 'error', '-f', 'lavfi', '-i', 'color=size=64x64:rate=2',
          '-frames:v', String(end - start + 1), '-pix_fmt', 'yuv420p',
          '-c:v', 'libx264', '-bf', '0', '-threads', '1', file
        ])
      }
    })
    await run()
    expect(built).toEqual([0, 20])
    await truncate(first, 16)
    await run()
    expect(built).toEqual([0, 20, 0])
    await run()
    expect(built).toEqual([0, 20, 0])
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
}, 60000)
