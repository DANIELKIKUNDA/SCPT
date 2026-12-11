import { execFileSync } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { createRequire } from 'node:module'
import { rebuild } from '@electron/rebuild'
import { sqliteBinaries as binaries } from './sqlite-binary-paths.mjs'

const require = createRequire(import.meta.url)
if (process.versions.node.split('.')[0] !== '24') {
  throw new Error('La construction de SCPT nécessite Node 24.')
}

// Probe in separate processes so native modules are unloaded before replacement.
function checkNode() {
  execFileSync(process.execPath, ['-e', "require('better-sqlite3')(':memory:').close()"],
    { cwd: binaries.packageDir })
}

const sqliteVersion = require('better-sqlite3/package.json').version
if (Number(sqliteVersion.split('.')[0]) >= 13) {
  // Since v13 the upstream addon uses Node-API 10, shared by Node and Electron.
  // Keep the existing swap hooks and verify both runtimes before caching it.
  const prebuild = require(join(binaries.packageDir, 'lib', 'binding.js')).getPrebuildPath()
  if (!prebuild) throw new Error('Binaire SQLite Node-API absent pour cette plateforme.')
  mkdirSync(dirname(binaries.active), { recursive: true })
  copyFileSync(prebuild, binaries.active)
  checkNode()
  execFileSync(require('electron'), ['-e', "const db=require('better-sqlite3')(':memory:'); console.log('SQLite', db.prepare('select sqlite_version() as v').get().v, 'Electron', process.versions.electron, 'Node-API', process.versions.napi); db.close()"],
    { cwd: process.cwd(), env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' }, stdio: 'inherit' })
  copyFileSync(prebuild, binaries.node)
  copyFileSync(prebuild, binaries.electron)
} else if (existsSync(binaries.node) && existsSync(binaries.electron)) {
  copyFileSync(binaries.node, binaries.active)
  checkNode()
} else {
  try {
    checkNode()
  } catch {
    execFileSync(process.execPath, [require.resolve('node-gyp/bin/node-gyp.js'), 'rebuild', '--release'],
      { cwd: binaries.packageDir, stdio: 'inherit' })
    checkNode()
  }
  // electron-rebuild can remove the whole build directory.
  const work = mkdtempSync(join(tmpdir(), 'scpt-abi-'))
  const saved = join(work, 'node')
  try {
    copyFileSync(binaries.active, saved)
    try {
      await rebuild({
        buildPath: process.cwd(),
        electronVersion: binaries.electronVersion,
        onlyModules: ['better-sqlite3'],
        force: true
      })
      copyFileSync(binaries.active, binaries.electron)
    } finally {
      mkdirSync(dirname(binaries.active), { recursive: true })
      copyFileSync(saved, binaries.node)
      copyFileSync(saved, binaries.active)
    }
    checkNode()
  } finally {
    rmSync(work, { recursive: true, force: true })
  }
}
