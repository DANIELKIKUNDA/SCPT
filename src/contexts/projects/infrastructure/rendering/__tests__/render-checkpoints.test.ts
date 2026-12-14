import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { execa } from 'execa'
import { resolveFfmpegExecutable, resolveFfprobeExecutable } from '../../final-export/ffmpeg-binary-resolver'
import { frameRanges, renderCheckpointed, verifyVideo } from '../render-checkpoints'

describe('resumable low-resource rendering', () => {
  let dir: string
  beforeEach(async () => { dir = await mkdtemp(join(tmpdir(), 'scpt-checkpoints-')) })
  afterEach(async () => { await rm(dir, { recursive: true, force: true }) })

  it('covers every frame exactly once including a short final segment', () => {
    expect(frameRanges(1201, 30)).toEqual([[0, 599], [600, 1199], [1200, 1200]])
  })

  it('retains verified parts after interruption, rejects corrupt parts and invalidates changed sources', async () => {
    const controller = new AbortController()
    const verify = vi.fn(async (path: string) => { expect((await readFile(path)).length).toBeGreaterThan(0) })
    const render = vi.fn(async (_range: [number, number], path: string) => { await writeFile(path, 'video') })
    const merge = vi.fn(async (_dir: string, _list: string, output: string) => { await writeFile(output, 'merged') })
    const options = {
      directory: dir, fingerprint: 'source-a', frames: 61, spec: { width: 160, height: 90, fps: 1 },
      output: join(dir, 'output.mp4'), signal: controller.signal, progress: vi.fn(), verify, merge
    }
    await expect(renderCheckpointed({ ...options, render: async (range, path) => {
      await render(range, path)
      if (range[0] === 20) controller.abort()
    }})).rejects.toThrow('RENDER_CANCELLED')
    render.mockClear()
    await renderCheckpointed({ ...options, signal: new AbortController().signal, render })
    expect(render.mock.calls.map(call => call[0])).toEqual([[20, 39], [40, 59], [60, 60]])
    const folder = (await readdir(dir)).find(name => name.length === 64)!
    await writeFile(join(dir, folder, 'part-000001.mp4'), 'damaged')
    render.mockClear()
    await renderCheckpointed({ ...options, signal: new AbortController().signal, render })
    expect(render.mock.calls.map(call => call[0])).toEqual([[20, 39]])
    render.mockClear()
    await renderCheckpointed({ ...options, fingerprint: 'source-b', signal: new AbortController().signal, render })
    expect(render).toHaveBeenCalledTimes(4)
  })

  it('normalizes Remotion JPEG frames to limited-range BT.709 using the packaged compositor encoder', async () => {
    const source = join(dir, 'frame-%03d.jpeg')
    const destination = join(dir, 'limited.mp4')
    const spec = { width: 160, height: 90, fps: 30 }
    await execa(resolveFfmpegExecutable(), ['-y', '-f', 'lavfi', '-i', 'testsrc2=size=160x90:rate=30', '-frames:v', '30', source])
    const native = join(dirname(resolveFfprobeExecutable()), process.platform === 'win32' ? 'ffmpeg.exe' : 'ffmpeg')
    const base = ['-filter_threads', '1', '-r', '30', '-f', 'image2', '-s', '160x90', '-start_number', '1', '-i', source,
      '-an', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-preset', 'veryfast', '-threads', '1', '-bf', '0']
    const full = join(dir, 'default.mp4')
    await execa(native, [...base, full])
    await expect(verifyVideo(full, 30, spec, new AbortController().signal)).rejects.toThrow('RENDER_CHECKPOINT_INVALID')
    await execa(native, [...base, '-colorspace:v', 'bt709', '-color_primaries:v', 'bt709', '-color_trc:v', 'bt709', '-color_range', 'tv',
      '-vf', 'zscale=matrix=709:range=limited:primariesin=709:primaries=709:transferin=709:transfer=709', destination])
    await verifyVideo(destination, 30, spec, new AbortController().signal)
  })

  it('concatenates real H264 files without losing frames', async () => {
    const spec = { width: 160, height: 90, fps: 30 }
    const signal = new AbortController().signal
    const output = join(dir, 'result.mp4')
    await renderCheckpointed({
      directory: dir, fingerprint: 'real-video', frames: 1201, spec, output, signal, progress: () => {},
      render: async ([start, end], path) => {
        await execa(resolveFfmpegExecutable(), ['-y', '-f', 'lavfi', '-i', 'color=c=blue:s=160x90:r=30',
          '-frames:v', String(end - start + 1), '-c:v', 'libx264', '-threads', '1', '-bf', '0', '-pix_fmt', 'yuv420p', path])
      }
    })
    await verifyVideo(output, 1201, spec, signal)
  })
})
