import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { bundle } from '@remotion/bundler'

const require = createRequire(import.meta.url)
try {
  if (process.platform !== 'win32' || process.arch !== 'x64') {
    throw new Error('Le paquet doit contenir les binaires natifs Windows x64 de SQLite, FFmpeg et Remotion. Construisez-le sur Windows x64.')
  }
  execFileSync(process.execPath, ['scripts/prepare-voice-resources.mjs'], { stdio: 'inherit' })
  execFileSync(process.execPath, ['scripts/prepare-kokoro-resources.mjs'], { stdio: 'inherit' })
  execFileSync(process.execPath, [resolve('node_modules/electron-vite/bin/electron-vite.js'), 'build'], { stdio: 'inherit' })
  await bundle({ entryPoint: resolve('src/remotion/index.ts'), outDir: resolve('out/remotion') })
  execFileSync(process.execPath, ['scripts/generate-third-party-notices.mjs'], { stdio: 'inherit' })
  execFileSync(process.execPath, [require.resolve('electron-builder/cli.js'), '--win', '--publish', 'never'], { stdio: 'inherit' })
} finally {
  // pnpm does not execute postpackage:win when the build fails.
  execFileSync(process.execPath, ['scripts/swap-sqlite-binary.mjs', 'node'], { stdio: 'inherit' })
}
