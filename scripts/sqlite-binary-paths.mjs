import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'

const require = createRequire(import.meta.url)
const packageDir = dirname(require.resolve('better-sqlite3/package.json'))
const electronVersion = require('electron/package.json').version
const platform = process.platform + '-' + process.arch
const active = join(packageDir, 'build', 'Release', 'better_sqlite3.node')

export const sqliteBinaries = {
  packageDir,
  electronVersion,
  active,
  node: active + '.node-' + process.versions.modules + '-' + platform,
  electron: active + '.electron-' + electronVersion + '-' + platform
}
