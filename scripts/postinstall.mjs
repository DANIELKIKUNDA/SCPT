import { execFileSync } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { createRequire } from 'node:module'
import { rebuild } from '@electron/rebuild'

const require = createRequire(import.meta.url)
const pkgDir = dirname(require.resolve('better-sqlite3/package.json'))
const active = join(pkgDir, 'build', 'Release', 'better_sqlite3.node')
const nodeBackup = active + '.node24'
const electronBackup = active + '.electron33'
const electronVersion = require('electron/package.json').version
if (process.versions.node.split('.')[0] !== '24' || !electronVersion.startsWith('33.')) {
  throw new Error('La double ABI SQLite nécessite Node 24 et Electron 33.')
}

// Probe in a child process so Windows releases the native DLL before a swap.
function checkNode() {
  execFileSync(process.execPath, ['-e', "require('better-sqlite3')(':memory:').close()"], { cwd: pkgDir })
}

if (existsSync(nodeBackup) && existsSync(electronBackup)) {
  copyFileSync(nodeBackup, active)
  checkNode()
} else {
  try {
    checkNode()
  } catch {
    execFileSync(process.execPath, [require.resolve('node-gyp/bin/node-gyp.js'), 'rebuild', '--release'],
      { cwd: pkgDir, stdio: 'inherit' })
    checkNode()
  }
  // electron-rebuild may replace the entire build directory.
  const work = mkdtempSync(join(tmpdir(), 'scpt-abi-'))
  const saved = join(work, 'node24')
  try {
    copyFileSync(active, saved)
    try {
      await rebuild({ buildPath: process.cwd(), electronVersion, onlyModules: ['better-sqlite3'], force: true })
      copyFileSync(active, electronBackup)
    } finally {
      mkdirSync(dirname(active), { recursive: true })
      copyFileSync(saved, nodeBackup)
      copyFileSync(saved, active)
    }
    checkNode()
  } finally {
    rmSync(work, { recursive: true, force: true })
  }
}
