import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { resolveFfmpegExecutable, resolveFfprobeExecutable } from '../ffmpeg-binary-resolver'
import { parseFfprobeInspection } from '../ffprobe-inspection-adapter'

it('encodes and inspects local audio with the actual bundled native tools', () => {
  const directory = mkdtempSync(join(tmpdir(), 'scpt-native-media-'))
  try {
    const file = join(directory, 'signal.wav')
    execFileSync(resolveFfmpegExecutable(), [
      '-nostdin', '-v', 'error', '-f', 'lavfi', '-i', 'sine=frequency=440:duration=0.1',
      '-ar', '48000', '-c:a', 'pcm_s16le', file
    ], { timeout: 15000, windowsHide: true })
    const output = execFileSync(resolveFfprobeExecutable(), [
      '-v', 'error', '-print_format', 'json', '-show_format', '-show_streams', file
    ], { encoding: 'utf8', timeout: 15000, windowsHide: true })
    const inspected = parseFfprobeInspection(output)
    expect(inspected.durationMs).toBe(100)
    expect(inspected.streams).toHaveLength(1)
    expect(inspected.streams[0]).toMatchObject({
      codecType: 'audio', codecName: 'pcm_s16le', sampleRate: 48000
    })
  } finally {
    rmSync(directory, { recursive: true, force: true })
  }
})
