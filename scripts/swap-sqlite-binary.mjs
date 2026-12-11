// Keep verified SQLite caches for the Node test process and Electron desktop.
// Node-API builds may be identical; both runtimes are probed by postinstall.
// Versioned platform-specific names prevent reuse after a runtime upgrade.
import { copyFileSync, existsSync } from 'node:fs'
import { sqliteBinaries as binaries } from './sqlite-binary-paths.mjs'

const target = process.argv[2]
if (target !== 'node' && target !== 'electron') {
  console.error('[scpt] Usage: node scripts/swap-sqlite-binary.mjs <node|electron>')
  process.exit(1)
}
if (!existsSync(binaries[target])) {
  console.error('[scpt] Binaire SQLite absent pour ce runtime. Exécutez pnpm install --frozen-lockfile.')
  process.exit(1)
}
copyFileSync(binaries[target], binaries.active)
console.log(target === 'node'
  ? '[scpt] SQLite → Node ' + process.versions.node + ' (ABI ' + process.versions.modules + ')'
  : '[scpt] SQLite → Electron ' + binaries.electronVersion)
