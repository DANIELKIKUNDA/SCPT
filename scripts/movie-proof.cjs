// Keep the measurement process small even when verifying a long MP4.
const fs = require('node:fs')
const assert = require('node:assert/strict')
const { createHash } = require('node:crypto')
const { execFileSync } = require('node:child_process')

function checksum(file) {
  const hash = createHash('sha256')
  const buffer = Buffer.allocUnsafe(256 * 1024)
  const fd = fs.openSync(file, 'r')
  try {
    for (;;) {
      const length = fs.readSync(fd, buffer, 0, buffer.length, null)
      if (!length) return hash.digest('hex')
      hash.update(buffer.subarray(0, length))
    }
  } finally {
    fs.closeSync(fd)
  }
}

function resumedBlocks(entries) {
  const start = entries.findLastIndex(e => e.event === 'budget')
  assert.ok(start >= 0, 'Profil du rendu absent du journal')
  const budget = entries[start]
  const blocks = entries.slice(start + 1).filter(e => e.event === 'block')
  assert.ok(blocks.length > 0, 'Aucun bloc après la reprise')
  for (const [index, block] of blocks.entries()) {
    assert.equal(block.index, index + 1, 'Bloc manquant ou répété après la reprise')
    assert.equal(block.total, blocks.length, 'Nombre de blocs incohérent après la reprise')
  }
  const reused = blocks.filter(b => b.reused === true).length
  assert.ok(reused > 0, 'Aucun bloc réutilisé pendant la dernière tentative')
  return { budget, blocks, reused }
}

function decodeMovie(file, ffmpeg) {
  // FFmpeg writes only progress counters to stdout. Require both streams.
  const result = execFileSync(ffmpeg, [
    '-nostdin', '-v', 'error', '-xerror', '-nostats', '-progress', 'pipe:1',
    '-threads', '1', '-filter_threads', '1', '-i', file, '-map', '0:v:0',
    '-map', '0:a:0', '-vsync', '0', '-f', 'null', '-'
  ], { encoding: 'utf8', windowsHide: true, timeout: 600000, maxBuffer: 2 * 1024 * 1024 })
  assert.match(result, /^progress=end\s*$/m)
  const frames = Number([...result.matchAll(/^frame= *(\d+)/gm)].at(-1)?.[1])
  assert.ok(Number.isSafeInteger(frames) && frames > 0, 'Aucune image décodée')
  return frames
}

module.exports = { checksum, resumedBlocks, decodeMovie }
