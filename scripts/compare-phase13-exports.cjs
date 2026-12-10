// Compare decoded content, since MP4 containers can differ after re-encoding.
const { spawnSync } = require('node:child_process')
const { dirname, join } = require('node:path')

function compareExports(reference, reproduction) {
  const installed = process.env.SCPT_E2E_EXECUTABLE
  const ffmpeg = installed
    ? join(dirname(installed), 'resources', 'app.asar.unpacked', 'node_modules', 'ffmpeg-static', 'ffmpeg.exe')
    : require('ffmpeg-static')
  function decode(args) {
    const result = spawnSync(ffmpeg, ['-nostdin', '-hide_banner', '-nostats', '-xerror', ...args],
      { encoding: 'utf8', timeout: 300_000, windowsHide: true })
    if (result.error) throw result.error
    if (result.status !== 0) throw new Error(result.stderr.slice(-1500))
    return result
  }
  function audio(file) {
    const result = decode(['-i', file, '-map', '0:a:0', '-c:a', 'pcm_s16le', '-f', 'hash', '-hash', 'sha256', '-'])
    const hash = result.stdout.match(/SHA256=([0-9a-f]{64})/i)?.[1]
    if (!hash || hash === 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855') {
      throw new Error('Piste audio absente ou vide')
    }
    return hash
  }
  const audioSha256 = audio(reference)
  if (audioSha256 !== audio(reproduction)) throw new Error('Les pistes audio décodées diffèrent.')
  const result = decode(['-i', reference, '-i', reproduction, '-filter_complex', '[0:v:0][1:v:0]ssim[v]',
    '-map', '[v]', '-an', '-f', 'null', '-'])
  const ssim = Number(result.stderr.match(/SSIM .*All:([0-9.]+)/)?.[1])
  if (!Number.isFinite(ssim) || ssim < 0.999 || ssim > 1) throw new Error(`Écart vidéo ou mesure SSIM invalide (${ssim})`)
  return { audioSha256, ssim }
}

module.exports = { compareExports }
