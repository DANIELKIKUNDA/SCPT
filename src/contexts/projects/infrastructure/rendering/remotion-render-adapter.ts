import { existsSync } from 'node:fs'
import { basename, dirname, join } from 'node:path'
import { rm } from 'node:fs/promises'
import { renderCheckpointed } from './render-checkpoints'
import { bundle } from '@remotion/bundler'
import { makeCancelSignal, renderMedia, selectComposition } from '@remotion/renderer'
import type { MoteurRenduPort, RenderEngineRequest, RenderEngineResult } from '../../application/ports/moteur-rendu.port'

// Windows CreateProcess and its DLL loader need physical paths outside ASAR.
// Use Remotion's public binariesDirectory option instead of mutating its module.
let packagedBinariesDirectory: string | null = null
export function configurePackagedCompositor(appPath: string): void {
  const directory = join(appPath + '.unpacked', 'node_modules', '@remotion/compositor-win32-x64-msvc')
  for (const executable of ['remotion.exe', 'ffmpeg.exe', 'ffprobe.exe']) {
    if (!existsSync(join(directory, executable))) throw new Error('RENDER_ENGINE_MISSING')
  }
  packagedBinariesDirectory = directory
}

function cancelledError(): Error {
  return new Error('RENDER_CANCELLED')
}

/**
 * Infrastructure-only Remotion adapter. The domain never imports Remotion.
 * The bundle is code-only and therefore reusable across projects: project data
 * is passed as inputProps to selectComposition/renderMedia.
 */
export class RemotionRenderAdapter implements MoteurRenduPort {
  private bundleEntryPoint: string | null = null
  private bundlePromise: Promise<string> | null = null
  private bundleLocation: string | null = null

  async render(
    request: RenderEngineRequest,
    options: { signal: AbortSignal; onProgress: (value: { progress: number }) => void | Promise<void> }
  ): Promise<RenderEngineResult> {
    if (!existsSync(request.entryPoint)) throw new Error('RENDER_ENTRY_POINT_MISSING')
    if (options.signal.aborted) throw cancelledError()

    const serveUrl = await this.ensureBundle(request.entryPoint)
    if (options.signal.aborted) throw cancelledError()

    const composition = await selectComposition({
      serveUrl,
      id: request.compositionId,
      inputProps: request.inputProps,
      browserExecutable: request.browserExecutable,
      binariesDirectory: packagedBinariesDirectory
    })
    if (options.signal.aborted) throw cancelledError()

    const cancellation = makeCancelSignal()
    const onAbort = (): void => cancellation.cancel()
    options.signal.addEventListener('abort', onAbort, { once: true })

    try {
      const render = async (frameRange: [number, number] | undefined, outputLocation: string, progress: (value: number) => void): Promise<void> => {
        await renderMedia({
          composition,
          serveUrl,
          codec: 'h264',
          outputLocation,
          inputProps: request.inputProps,
          browserExecutable: request.browserExecutable,
          binariesDirectory: packagedBinariesDirectory,
          cancelSignal: cancellation.cancelSignal,
          frameRange,
          concurrency: 1,
          offthreadVideoThreads: 1,
          disallowParallelEncoding: true,
          muted: true,
          pixelFormat: 'yuv420p',
          colorSpace: 'bt709',
          x264Preset: 'veryfast',
          ffmpegOverride: ({ args }) => ['-filter_threads', '1', ...args.slice(0, -1), '-threads', '1', '-bf', '0', args[args.length - 1]],
          onProgress: ({ progress: value }) => progress(value)
        })
      }
      const progress = (value: number): void => { void options.onProgress({ progress: value }) }
      if (request.checkpointDir) {
        await renderCheckpointed({
          directory: request.checkpointDir,
          fingerprint: JSON.stringify(['rc6-render-v3-cumulative-bt709', request.compositionId, composition, request.inputProps]),
          frames: composition.durationInFrames,
          spec: { width: composition.width, height: composition.height, fps: composition.fps },
          output: request.outputPath,
          signal: options.signal,
          progress,
          render
        })
      } else await render(undefined, request.outputPath, progress)
      if (options.signal.aborted) throw cancelledError()
      return { outputPath: request.outputPath }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      if (options.signal.aborted || message.includes('renderMedia() got cancelled')) throw cancelledError()
      throw error
    } finally {
      options.signal.removeEventListener('abort', onAbort)
    }
  }

  async warmBundle(entryPoint: string): Promise<string> {
    return this.ensureBundle(entryPoint)
  }

  async dispose(): Promise<void> {
    const location = this.bundleLocation
    this.bundleLocation = null
    this.bundlePromise = null
    this.bundleEntryPoint = null
    if (location) await rm(location, { recursive: true, force: true })
  }

  private ensureBundle(entryPoint: string): Promise<string> {
    // The installed composition is immutable and already compiled during packaging.
    if (basename(entryPoint) === 'index.html') return Promise.resolve(dirname(entryPoint))
    if (this.bundlePromise && this.bundleEntryPoint === entryPoint) return this.bundlePromise
    this.bundleEntryPoint = entryPoint
    this.bundlePromise = bundle({ entryPoint })
      .then((location) => {
        this.bundleLocation = location
        return location
      })
      .catch((error) => {
        this.bundlePromise = null
        this.bundleEntryPoint = null
        throw error
      })
    return this.bundlePromise
  }
}
