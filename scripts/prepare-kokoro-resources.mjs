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
// Pocket TTS français, six couches. Révisions figées : un fichier modifié en ligne est refusé par son empreinte.
const pocket = { url: 'https://huggingface.co/zephxs/pocket-tts-onnx-fr-6l/resolve/4be5c3891d34ad47cce9e0c12194b5d03fa10f05/pocket-fr-6l-int8.tar.bz2', sha: 'ce3f8bfd232847936912d0f5a62365ae71ea8786a0e7d44e5ddf8a62bb32de96', files: ['lm_main.int8.onnx','lm_flow.onnx','encoder.onnx','decoder.onnx','text_conditioner.onnx','vocab.json','token_scores.json'], only: true }
const pocketVoices = { url: 'https://huggingface.co/Duf-1/pocket-tts-sherpa-onnx/resolve/d92afeb9a95280981a81ab4af17f5fd665312419/pocket-french-int8.tar.bz2', sha: 'e8ade9d1043dfec6e5d0e85770171cf5363d2def53196e9c19dbb1624095f9ef', files: ['estelle.wav','fabien.wav'], only: true, inside: 'voices' }
if (process.platform !== 'win32' || process.arch !== 'x64') throw Error('Préparation Kokoro réservée au paquet Windows x64')
await mkdir(root, { recursive:true })
async function digest(path) { const d=createHash('sha256'); for await(const chunk of createReadStream(path)) d.update(chunk); return d.digest('hex') }
async function install(folder, asset) {
  const destination = join(root,folder)
  const stamp=join(destination,'.verified-source')
  if (existsSync(stamp) && (await readFile(stamp,'utf8'))===asset.sha && asset.files.every(file=>existsSync(join(destination,file)))) return
  if (asset.only && existsSync(destination) && existsSync(stamp)) await rm(destination,{recursive:true,force:true})
  const temp=await mkdtemp(join(root,'.prepare-'))
  try {
    const archive=join(temp,'asset.tar')
    const response=await fetch(asset.url,{signal:AbortSignal.timeout(600000)})
    if(!response.ok||!response.body) throw Error('Téléchargement Kokoro impossible')
    await pipeline(Readable.fromWeb(response.body),createWriteStream(archive,{flags:'wx'}))
    const actual = await digest(archive)
    let extracted
    if (actual !== asset.sha) {
      const diagnostic = 'Empreinte Kokoro incorrecte pour ' + folder + ' (SHA-256 reçu ' + actual + ')'
      if (folder !== 'model' || process.env.SCPT_RECOVER_MODEL !== '1') throw Error(diagnostic)
      console.warn(diagnostic + '. Archive refusée.')
      await rm(archive)
      const { recoverModel } = await import('./recover-kokoro.mjs')
      extracted = await recoverModel(temp, asset.sha, digest)
    } else {
      extracted=join(temp,'payload');await mkdir(extracted)
      execFileSync('tar',['-xf',archive,'-C',extracted,'--strip-components=1'],{stdio:'inherit'})
    }
    if(asset.only){
      // L’archive contient aussi des versions plus lourdes du même modèle : elles n’entrent pas dans l’installateur.
      const kept=join(temp,'kept');await mkdir(kept)
      for(const file of asset.files)await rename(join(extracted,asset.inside??'',file),join(kept,file))
      extracted=kept
    }
    if(!asset.files.every(file=>existsSync(join(extracted,file)))) throw Error('Ressource Kokoro incomplète')
    await writeFile(join(extracted,'.verified-source'),asset.sha)
    await rm(destination,{recursive:true,force:true})
    await rename(extracted,destination)
  } finally { await rm(temp,{recursive:true,force:true}) }
}
await install('model',model);await install('runtime',win);await install('pocket',pocket);await install('pocket-voices',pocketVoices)
console.log('Ressources Kokoro vérifiées')
