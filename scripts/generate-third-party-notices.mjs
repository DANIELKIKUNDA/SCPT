import { createHash } from 'node:crypto'
import { createRequire } from 'node:module'
import { readFile, readdir, mkdir, writeFile, realpath, copyFile, rm } from 'node:fs/promises'
import { dirname, join, resolve, relative } from 'node:path'
import { existsSync } from 'node:fs'

const root = resolve(import.meta.dirname, '..')
const output = join(root, 'out', 'third-party')
const manifest = JSON.parse(await readFile(join(root, 'package.json'), 'utf8'))
const packages = new Map()
const missing = new Set()
const supplements = JSON.parse(await readFile(join(root, 'resources/legal/npm/provenance.json'), 'utf8'))

async function locate(name, parent) {
  const require = createRequire(join(parent, 'package.json'))
  // Names such as events, path and buffer may also be npm polyfill packages.
  // Node returns null search paths for built-ins; use an ordinary package name.
  for (const base of require.resolve.paths('scpt-notice-locator') ?? []) {
    const candidate = join(base, name, 'package.json')
    if (existsSync(candidate)) return realpath(dirname(candidate))
  }
  return null
}

async function visit(name, parent, optional = false) {
  const dir = await locate(name, parent)
  if (!dir) {
    if (!optional) throw new Error('Dépendance introuvable pour les notices ' + name)
    return
  }
  const pkg = JSON.parse(await readFile(join(dir, 'package.json'), 'utf8'))
  const key = pkg.name + '@' + pkg.version
  if (packages.has(key)) return
  const entry = {
    name: pkg.name, version: pkg.version, license: pkg.license ?? pkg.licenses ?? 'UNKNOWN',
    repository: typeof pkg.repository === 'string' ? pkg.repository : pkg.repository?.url ?? null,
    author: pkg.author ?? null, files: []
  }
  packages.set(key, entry)
  const folder = key.replaceAll('/', '__')
  await mkdir(join(output, 'licenses', folder), { recursive: true })
  async function collect(directory, prefix = '', depth = 0) {
    for (const file of await readdir(directory, { withFileTypes: true })) {
      if (pkg.name === 'victory-vendor' && file.isDirectory() &&
          ((!prefix && file.name === 'lib-vendor') || prefix === 'lib-vendor')) {
        await collect(join(directory, file.name), join(prefix, file.name), depth + 1)
        continue
      }
      const rel = join(prefix, file.name)
      if (file.isDirectory() && depth < 2 && /^(licenses?|legal|notices?)$/i.test(file.name)) {
        await collect(join(directory, file.name), rel, depth + 1)
      } else if (file.isFile() && (/^(licen[cs]e|copying|notice|copyright|third[-_]party[-_]notices?)([._-]|$)/i.test(file.name) ||
          /\.LICENSE$/i.test(file.name) || (prefix && !prefix.startsWith('lib-vendor')))) {
        const data = await readFile(join(directory, file.name))
        const target = join('licenses', folder, rel)
        await mkdir(dirname(join(output, target)), { recursive: true })
        await writeFile(join(output, target), data)
        entry.files.push({ path: target.replaceAll('\\', '/'), sha256: createHash('sha256').update(data).digest('hex') })
      }
    }
  }
  await collect(dir)
  if (!entry.files.length) {
    for (const file of await readdir(dir)) {
      if (!/^readme(\.|$)/i.test(file)) continue
      const data = await readFile(join(dir, file))
      if (!/Permission is hereby granted|Redistribution and use in source and binary forms/i.test(data.toString())) continue
      const target = join('licenses', folder, file)
      await writeFile(join(output, target), data)
      entry.files.push({ path: target.replaceAll('\\', '/'), sha256: createHash('sha256').update(data).digest('hex') })
    }
  }
  const supplement = supplements[key]
  if (supplement) {
    const data = await readFile(join(root, 'resources/legal/npm', supplement.file))
    const sha256 = createHash('sha256').update(data).digest('hex')
    if (sha256 !== supplement.sha256) throw new Error('Notice supplémentaire altérée : ' + key)
    const target = join('licenses', folder, 'UPSTREAM-LICENSE.txt')
    await writeFile(join(output, target), data)
    entry.files.push({ path: target.replaceAll('\\', '/'), sha256, source: supplement.url })
  }
  if (!entry.files.length || entry.license === 'UNKNOWN') missing.add(key)
  const optionalNames = new Set(Object.keys(pkg.optionalDependencies ?? {}))
  for (const child of Object.keys(pkg.dependencies ?? {}).sort()) await visit(child, dir, optionalNames.has(child))
  for (const child of [...optionalNames].sort()) await visit(child, dir, true)
  for (const child of Object.keys(pkg.peerDependencies ?? {}).sort()) await visit(child, dir, true)
}

await rm(output, { recursive: true, force: true })
await mkdir(output, { recursive: true })
for (const name of Object.keys(manifest.dependencies).sort()) await visit(name, root)
await visit('electron', root)

const electronDist = join(await locate('electron', root), 'dist')
for (const name of ['LICENSE', 'LICENSES.chromium.html']) {
  const source = join(electronDist, name)
  if (!existsSync(source)) throw new Error('Notice Electron absente ' + name)
  await copyFile(source, join(output, 'Electron-' + name))
}
const index = {
  product: 'SCPT', version: manifest.version, platform: process.platform, arch: process.arch,
  lockfileSha256: createHash('sha256').update(await readFile(join(root, 'pnpm-lock.yaml'))).digest('hex'),
  packages: [...packages.values()].sort((a, b) => (a.name + a.version).localeCompare(b.name + b.version)),
  packagesRequiringReview: [...missing].sort()
}
await writeFile(join(output, 'inventory.json'), JSON.stringify(index, null, 2) + '\n')
await writeFile(join(output, 'README.txt'),
  'SCPT ' + manifest.version + '\n\n' +
  'Ce dossier conserve les licences et attributions des paquets installés pour cette plateforme.\n' +
  'inventory.json indique les versions, licences déclarées, fichiers de notices et empreintes.\n' +
  'Les textes d’origine sont conservés dans licenses/. Les avis Chromium sont fournis séparément.\n' +
  'La présence de ces notices ne remplace pas les obligations de fourniture des sources des binaires GPL.\n' +
  'Les ressources Piper et les voix disposent de notices distinctes dans resources/.\n')
console.log('Notices générées', packages.size, 'paquets,', missing.size, 'dossiers à examiner,', relative(root, output))
