import { createHash } from 'node:crypto'
import { createReadStream } from 'node:fs'
import { mkdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { execa } from 'execa'
import { resolveFfmpegExecutable, resolveFfprobeExecutable } from '../final-export/ffmpeg-binary-resolver'

export function frameRanges(frames: number, fps: number, seconds:10|20=20): [number, number][] {
  if (!Number.isSafeInteger(frames) || frames < 1 || !Number.isFinite(fps) || fps <= 0) throw new Error('RENDER_INVALID_DURATION')
  const size = Math.max(1, Math.round(fps * seconds))
  return Array.from({ length: Math.ceil(frames / size) }, (_, index) =>
    [index * size, Math.min(frames - 1, (index + 1) * size - 1)])
}

async function checksum(path: string): Promise<string> {
  const hash = createHash('sha256')
  for await (const chunk of createReadStream(path)) hash.update(chunk)
  return hash.digest('hex')
}

interface VideoSpec { width: number; height: number; fps: number }

export async function verifyVideo(path: string, frames: number, spec: VideoSpec, signal: AbortSignal): Promise<void> {
  const { stdout } = await execa(resolveFfprobeExecutable(), [
    '-v', 'error', '-select_streams', 'v:0', '-show_entries',
    'stream=codec_name,width,height,nb_frames,avg_frame_rate,pix_fmt', '-of', 'json', path
  ], { cancelSignal: signal, windowsHide: true, timeout: 30000 })
  const video = JSON.parse(stdout).streams?.[0]
  const [num, den] = String(video?.avg_frame_rate).split('/').map(Number)
  if (video?.codec_name !== 'h264' || video.width !== spec.width || video.height !== spec.height ||
      Number(video.nb_frames) !== frames || Math.abs(num / den - spec.fps) > 0.001 ||
      !Number.isFinite(num / den) || video.pix_fmt !== 'yuv420p') throw new Error(`RENDER_CHECKPOINT_INVALID: attendu ${frames} images ${spec.width}x${spec.height} à ${spec.fps} i/s, obtenu ${JSON.stringify(video ?? null)}`)
}

export async function renderCheckpointed(input: {
  directory: string; fingerprint: string; frames: number; spec: VideoSpec; output: string;
  signal: AbortSignal; progress: (value: number) => void;
  render: (range: [number, number], path: string, progress: (value: number) => void) => Promise<void>;
  seconds?:10|20;
  beforeMerge?: (bytes:number)=>Promise<void>;
  onBlock?: (index:number,total:number,reused:boolean,elapsedMs:number)=>Promise<void>;
  verify?: typeof verifyVideo;
  merge?: (directory: string, list: string, output: string, signal: AbortSignal) => Promise<void>;
}): Promise<void> {
  const ranges = frameRanges(input.frames, input.spec.fps,input.seconds)
  const directory = join(input.directory, createHash('sha256').update(input.fingerprint).digest('hex'))
  const verify = input.verify ?? verifyVideo
  const checkAbort = (): void => { if (input.signal.aborted) throw new Error('RENDER_CANCELLED') }
  await mkdir(directory, { recursive: true })
  const names: string[] = []
  let bytes=0
  for (const [index, range] of ranges.entries()) {
    checkAbort()
    const started=Date.now()
    const name = `part-${String(index).padStart(6, '0')}.mp4`
    names.push(name)
    const path = join(directory, name)
    const marker = path + '.sha256'
    const partial = path + '.partial.mp4'
    const frames = range[1] - range[0] + 1
    let reusable = false
    try {
      reusable = (await readFile(marker, 'utf8')) === await checksum(path)
      if (reusable) await verify(path, frames, input.spec, input.signal)
    } catch { reusable = false }
    checkAbort()
    if (!reusable) {
      await rm(marker, { force: true })
      await rm(path, { force: true })
      await rm(partial, { force: true })
      try {
        await input.render(range, partial, (value) => input.progress(0.98 * (range[0] + frames * value) / input.frames))
        checkAbort()
        await verify(partial, frames, input.spec, input.signal)
        const digest = await checksum(partial)
        await rename(partial, path)
        await writeFile(marker, digest)
      } finally { await rm(partial, { force: true }) }
    }
    if(input.beforeMerge)bytes+=(await stat(path)).size
    await input.onBlock?.(index+1,ranges.length,reusable,Date.now()-started)
    input.progress(0.98 * (range[1] + 1) / input.frames)
  }
  checkAbort()
  await input.beforeMerge?.(bytes)
  checkAbort()
  const list = join(directory, 'concat.txt')
  await writeFile(list, names.map(name => `file '${name}'`).join('\n') + '\n')
  if (input.merge) await input.merge(directory, list, input.output, input.signal)
  else await execa(resolveFfmpegExecutable(), [
    '-hide_banner', '-nostdin', '-y', '-f', 'concat', '-safe', '1', '-i', resolve(list),
    '-map', '0:v:0', '-c:v', 'copy', '-an', '-movflags', '+faststart', resolve(input.output)
  ], { cwd: directory, cancelSignal: input.signal, windowsHide: true })
  checkAbort()
  await verify(input.output, input.frames, input.spec, input.signal)
  input.progress(1)
}
