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

check(pkg.build?.appId === 'com.scpt.v2.preview', 'appId alpha distinct: com.scpt.v2.preview')
check(pkg.build?.productName === 'SCPT V2 Preview', 'productName alpha distinct: SCPT V2 Preview')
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
check(pkg.build?.nsis?.allowToChangeInstallationDirectory === false, 'Preview install directory locked to separate default')
check(pkg.build?.nsis?.deleteAppDataOnUninstall === false, 'Uninstall preserves user data/projects')
check(pkg.build?.nsis?.runAfterFinish === false, 'Installer does not auto-launch before certification')
check(pkg.build?.nsis?.createStartMenuShortcut === true, 'Start menu shortcut enabled')
check(pkg.build?.nsis?.createDesktopShortcut === 'always', 'Desktop shortcut enabled')

const version = pkg.version
const setup = join(root, 'dist', `SCPT V2 Preview Setup ${version}.exe`)
if (!process.argv.includes('--config-only')) {
  check(existsSync(setup), `installer exists: dist/SCPT V2 Preview Setup ${version}.exe`)
  if (existsSync(setup)) check(statSync(setup).size > 0, 'installer is non-empty')
  check(existsSync(`${setup}.blockmap`), `blockmap exists: dist/SCPT V2 Preview Setup ${version}.exe.blockmap`)
  const unpacked = join(root, 'dist', 'win-unpacked')
  const resources = join(unpacked, 'resources')
  check(existsSync(join(unpacked, 'SCPT V2 Preview.exe')), 'application SCPT V2 Preview.exe')
  for (const file of [
    'app.asar', 'remotion/index.html', 'remotion/bundle.js', 'branding/scpt-icon.png',
    'resources/piper/windows-x64/piper.exe', 'resources/voices/fr/fr_FR-siwis-medium/model.onnx',
    'resources/voices/fr/fr_FR-siwis-medium/model.onnx.json',
    'resources/voices/fr/fr_FR-mls-medium/model.onnx',
    'resources/voices/fr/fr_FR-mls-medium/model.onnx.json',
    'resources/voices/fr/fr_FR-mls-medium/MODEL_CARD',
    'resources/kokoro/worker.cjs', 'resources/kokoro/model/model.int8.onnx', 'resources/kokoro/model/voices.bin',
    'resources/kokoro/model/tokens.txt', 'resources/kokoro/model/LICENSE', 'resources/kokoro/runtime/sherpa-onnx.node',
    'resources/kokoro/runtime/onnxruntime.dll', 'resources/kokoro/runtime/sherpa-onnx-c-api.dll',
    ...['lm_main.int8.onnx','lm_flow.int8.onnx','encoder.onnx','decoder.int8.onnx','text_conditioner.onnx','vocab.json','token_scores.json'].map(file => 'resources/kokoro/pocket/' + file),
    'resources/kokoro/pocket-voices/estelle.wav', 'resources/kokoro/pocket-voices/fabien.wav', 'resources/kokoro/POCKET-SOURCES.md',
    'resources/voices/fr/fr_FR-mls-medium/LICENSE-CC-BY-4.0.txt',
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
    check(digest(join(resources, 'resources/voices/fr/fr_FR-mls-medium/model.onnx')) === '0ed223f78466917f2bae05ee90096ce69ab1fdeb251f55590d0e7422d234e162', 'MLS voice model SHA-256')
    const kokoroModel = join(resources, 'resources/kokoro/model/model.int8.onnx')
    const kokoroVoices = join(resources, 'resources/kokoro/model/voices.bin')
    check(existsSync(kokoroModel) && digest(kokoroModel) === '75635ea3b85a32d00094dcdd61a258aba87c160f7c264c304a7b3ae9d734195e', 'Kokoro model SHA-256')
    check(existsSync(kokoroVoices) && digest(kokoroVoices) === '1c5a5b983d3d50d8586d437a51f3faa2da7919ce76a013c081e65671a3447c29', 'Kokoro voices SHA-256')
    const newRuntime = {
      'sherpa-onnx.node': 'f5fd562bdc4bea167eee8ac981c6acd88c05cc8d2792b67d8951566818e293ca',
      'onnxruntime.dll': '7f66f939a881baf4f46a2216496798edf4a1429878b646d12674aa62f27d8a25',
      'sherpa-onnx-c-api.dll': 'b0801cd8eeead83213c60b92cc004de6f3ac4cd4a9ac7c388c16b97c590f1e99',
      'sherpa-onnx-cxx-api.dll': 'e709c46a63e4b84f3862aa0c843a804040b42ea054a398b420142f6c8e58ec77',
      'onnxruntime_providers_shared.dll': '551d0e1fe4c227d8542314ba718d52f4379e0c7bfe729a37c59833a884e27b4d'
    }
    check(Object.entries(newRuntime).every(([file, hash]) => { const path = join(resources, 'resources/kokoro/runtime', file); return existsSync(path) && digest(path) === hash }), 'Kokoro native runtime SHA-256')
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
