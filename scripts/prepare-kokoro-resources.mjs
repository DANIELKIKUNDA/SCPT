import { createHash } from 'node:crypto'
import { createReadStream, existsSync } from 'node:fs'
import { mkdir, mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import { join, resolve } from 'node:path'
import { pipeline } from 'node:stream/promises'
import { Readable } from 'node:stream'
import { createWriteStream } from 'node:fs'

const root = resolve('resources/kokoro')
const model = { url: 'https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/kokoro-int8-multi-lang-v1_0.tar.bz2', sha: '72c347230107ef8a31098ec4d468a605244beef5f1ed00db97efa13518800653', files: ['model.int8.onnx','voices.bin','tokens.txt','espeak-ng-data','LICENSE','README.md'] }
const win = { url: 'https://registry.npmjs.org/sherpa-onnx-win-x64/-/sherpa-onnx-win-x64-1.13.8.tgz', sha: 'fe522f02a5c113c2567a43982107ef41ae517f9a431931e90731e7e4d4341073', files:['sherpa-onnx.node','onnxruntime.dll','onnxruntime_providers_shared.dll','sherpa-onnx-c-api.dll','sherpa-onnx-cxx-api.dll'] }
if (process.platform !== 'win32' || process.arch !== 'x64') throw Error('Préparation Kokoro réservée au paquet Windows x64')
await mkdir(root, { recursive:true })
async function digest(path) { const d=createHash('sha256'); for await(const chunk of createReadStream(path)) d.update(chunk); return d.digest('hex') }
async function install(folder, asset) {
  const destination = join(root,folder)
  const stamp=join(destination,'.verified-source')
  if (existsSync(stamp) && (await readFile(stamp,'utf8'))===asset.sha && asset.files.every(file=>existsSync(join(destination,file)))) return
  const temp=await mkdtemp(join(root,'.prepare-'))
  try {
    const archive=join(temp,'asset.tar')
    const response=await fetch(asset.url,{signal:AbortSignal.timeout(240000)})
    if(!response.ok||!response.body) throw Error('Téléchargement Kokoro impossible')
    await pipeline(Readable.fromWeb(response.body),createWriteStream(archive,{flags:'wx'}))
    if(await digest(archive)!==asset.sha) throw Error('Empreinte Kokoro incorrecte')
    const extracted=join(temp,'payload');await mkdir(extracted)
    execFileSync('tar',['-xf',archive,'-C',extracted,'--strip-components=1'],{stdio:'inherit'})
    if(!asset.files.every(file=>existsSync(join(extracted,file)))) throw Error('Ressource Kokoro incomplète')
    await writeFile(join(extracted,'.verified-source'),asset.sha)
    await rm(destination,{recursive:true,force:true})
    await rename(extracted,destination)
  } finally { await rm(temp,{recursive:true,force:true}) }
}
await install('model',model);await install('runtime',win)
console.log('Ressources Kokoro vérifiées')
