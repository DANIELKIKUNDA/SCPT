import { existsSync, readFileSync, statSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { join, resolve } from 'node:path'

const root = resolve(import.meta.dirname, '..')
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
const failures = []
const checks = []
const check = (condition, label) => {
  checks.push({ condition, label })
  if (!condition) failures.push(label)
}

check(pkg.build?.appId === 'com.scpt.app', 'appId stable: com.scpt.app')
check(pkg.build?.productName === 'SCPT', 'productName stable: SCPT')
check(pkg.build?.win?.icon === 'build/icon.ico', 'official Windows icon configured')
check(pkg.build?.nsis?.installerIcon === 'build/icon.ico', 'NSIS installer icon configured')
check(pkg.build?.nsis?.uninstallerIcon === 'build/icon.ico', 'NSIS uninstaller icon configured')
check(existsSync(join(root, 'build', 'icon.ico')), 'Windows multi-resolution icon exists')
check(existsSync(join(root, 'build', 'icon.png')), 'Electron PNG icon exists')
check(pkg.build?.npmRebuild === false, 'npmRebuild remains false (native ABI swap strategy)')
check(pkg.build?.win?.target?.[0]?.target === 'nsis', 'Windows target is NSIS')
check(pkg.build?.win?.target?.[0]?.arch?.includes('x64'), 'Windows target explicitly includes x64')
check(pkg.build?.nsis?.oneClick === false, 'NSIS assisted installer (oneClick=false)')
check(pkg.build?.nsis?.perMachine === false, 'NSIS installs per-user without mandatory admin rights')
check(pkg.build?.nsis?.allowToChangeInstallationDirectory === true, 'Install directory can be changed')
check(pkg.build?.nsis?.deleteAppDataOnUninstall === false, 'Uninstall preserves user data/projects')
check(pkg.build?.nsis?.runAfterFinish === false, 'Installer does not auto-launch before certification')
check(pkg.build?.nsis?.createStartMenuShortcut === true, 'Start menu shortcut enabled')
check(pkg.build?.nsis?.createDesktopShortcut === 'always', 'Desktop shortcut enabled')

const version = pkg.version
const setup = join(root, 'dist', `SCPT Setup ${version}.exe`)
if (!process.argv.includes('--config-only')) {
  check(existsSync(setup), `installer exists: dist/SCPT Setup ${version}.exe`)
  if (existsSync(setup)) check(statSync(setup).size > 0, 'installer is non-empty')
  check(existsSync(`${setup}.blockmap`), `blockmap exists: dist/SCPT Setup ${version}.exe.blockmap`)
  const unpacked = join(root, 'dist', 'win-unpacked')
  const resources = join(unpacked, 'resources')
  check(existsSync(join(unpacked, 'SCPT.exe')), 'application SCPT.exe')
  for (const file of [
    'app.asar', 'remotion/index.html', 'remotion/bundle.js', 'branding/scpt-icon.png',
    'resources/piper/windows-x64/piper.exe', 'resources/voices/fr/fr_FR-siwis-medium/model.onnx',
    'resources/voices/fr/fr_FR-siwis-medium/model.onnx.json',
    'resources/voices/fr/fr_FR-upmc-medium/model.onnx',
    'resources/voices/fr/fr_FR-upmc-medium/model.onnx.json',
    'resources/voices/fr/fr_FR-upmc-medium/MODEL_CARD',
    'resources/voices/fr/fr_FR-upmc-medium/LICENSE-CC-BY-SA-4.0.txt',
    'app.asar.unpacked/node_modules/ffmpeg-static/ffmpeg.exe',
    'app.asar.unpacked/node_modules/@remotion/compositor-win32-x64-msvc/remotion.exe',
    'app.asar.unpacked/node_modules/@remotion/compositor-win32-x64-msvc/ffmpeg.exe',
    'app.asar.unpacked/node_modules/@remotion/compositor-win32-x64-msvc/ffprobe.exe',
    'third-party/inventory.json', 'third-party/Electron-LICENSE', 'third-party/Electron-LICENSES.chromium.html',
    'resources/legal/piper-runtime-sha256.json', 'resources/legal/espeak-ng-GPL-3.0.txt',
    'resources/legal/onnxruntime-1.14.1-ThirdPartyNotices.txt',
    'app.asar.unpacked/node_modules/better-sqlite3/build/Release/better_sqlite3.node'
  ]) check(existsSync(join(resources, file)), file)
  check(!existsSync(join(resources, 'resources/piper/windows-x64/libtashkeel_model.ort')), 'Arabic-only model excluded')
  const inventoryPath = join(resources, 'third-party/inventory.json')
  if (existsSync(inventoryPath)) {
    const inventory = JSON.parse(readFileSync(inventoryPath, 'utf8'))
    const digest = (file) => createHash('sha256').update(readFileSync(file)).digest('hex')
    check(inventory.version === version && inventory.platform === 'win32' && inventory.arch === 'x64',
      'notice inventory identifies this Windows x64 candidate')
    check(inventory.lockfileSha256 === digest(join(root, 'pnpm-lock.yaml')), 'notice inventory matches the lockfile')
    const notices = inventory.packages.flatMap((entry) => entry.files)
    check(notices.length > 0 && notices.every((entry) => {
      const file = join(resources, 'third-party', entry.path)
      return existsSync(file) && digest(file) === entry.sha256
    }), 'all inventoried notice files exist with matching SHA-256')
    console.log(`Notice dossiers requiring legal review: ${inventory.packagesRequiringReview.length}`)
    check(digest(join(resources, 'resources/voices/fr/fr_FR-upmc-medium/model.onnx')) === '5fb1f33170653efe62f5d209d7c89743c5402e24e6010cb0b66cd39ec836e315', 'UPMC voice model SHA-256')
    const runtime = JSON.parse(readFileSync(join(root, 'resources/legal/piper-runtime-sha256.json'), 'utf8'))
    check(runtime.every((entry) => {
      const file = join(resources, entry.path)
      return existsSync(file) && digest(file) === entry.sha256
    }), 'Piper runtime files match the recorded SHA-256')
  }
}

for (const item of checks) console.log(`${item.condition ? 'PASS' : 'FAIL'}  ${item.label}`)
if (failures.length) {
  console.error(`\nWindows package verification failed (${failures.length} gate(s)).`)
  process.exit(1)
}
console.log(`\nWindows package configuration verified (${checks.length}/${checks.length}).`)
