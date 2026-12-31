// Run with node scripts/check-narration-cache.cjs. Only the native synthesizer is simulated.
const fs = require('node:fs')
const { join } = require('node:path')
const { tmpdir } = require('node:os')
const { spawnSync } = require('node:child_process')
const assert = require('node:assert/strict')
const root = fs.mkdtempSync(join(tmpdir(), 'scpt-voix-'))
try {
  const worker = join(root, 'worker.cjs')
  const runtime = join(root, 'runtime')
  const trace = join(root, 'trace')
  const cache = join(root, 'kokoro-cache-v1')
  const reference = join(root, 'ref.wav')
  fs.writeFileSync(reference, 'ref')
  fs.mkdirSync(runtime)
  fs.copyFileSync(join(__dirname, '../resources/kokoro/worker.cjs'), worker)
  fs.writeFileSync(join(runtime, 'sherpa-onnx.node.js'), `
    const log = value => require('node:fs').appendFileSync(process.env.SCPT_TEST_TRACE,value)
    log('L')
    function generate() {
      log('G')
      return {sampleRate:24000,samples:new Float32Array(48000).fill(0.4)}
    }
    module.exports = {
      readWave:()=>({samples:[],sampleRate:24000}),
      createOfflineTts:()=>{log('M');return {}},
      getOfflineTtsSampleRate:()=>Number(process.env.TEST_RATE),
      offlineTtsGenerate:generate, offlineTtsGenerateWithConfig:generate
    }
  `)
  let n = 0
  function render(voiceId, expected, rate=24000) {
    const output = join(root, ++n+'.wav')
    fs.writeFileSync(trace,'')
    const scenes = ['Bonjour.', 'Combien font deux et deux ?', 'Bonjour.'].map((text,id)=>({text,id:String(id),rhythm:'classe'}))
    const result = spawnSync(process.execPath,[worker],{encoding:'utf8',timeout:15000,
      env:{...process.env,SCPT_TEST_TRACE:trace,TEST_RATE:String(rate)},
      input:JSON.stringify({reference,voiceId,output,scenes,text:'Cours'})})
    if(rate!==24000) {
      assert.notEqual(result.status,0)
      assert.equal(fs.existsSync(output),false)
      assert.match(result.stderr,/Unexpected sample rate/)
      return
    }
    assert.equal(result.status,0,result.stderr)
    assert.equal(fs.readFileSync(trace,'utf8'),expected)
    const wav=fs.readFileSync(output)
    assert.equal(wav.readUInt32LE(40),wav.length-44)
    assert.equal(wav.readUInt32LE(24),24000)
    assert.equal(wav.readInt16LE(44),0)
    assert.equal(wav.readInt16LE(444),13107)
    assert.deepEqual(JSON.parse(result.stdout).map(t=>t.dureeMs),[2700,4500,2700])
    return wav
  }
  const voice='fr_FR-kokoro-studio'
  const first=render(voice,'LMGG')
  assert.deepEqual(render(voice,''),first)
  const part=fs.readdirSync(cache).find(f=>f.endsWith('.pcm'))
  fs.writeFileSync(join(cache,part),Buffer.alloc(96000))
  assert.deepEqual(render(voice,'LMG'),first)
  assert.deepEqual(render(voice,''),first)
  fs.truncateSync(join(cache,part),172800002)
  assert.deepEqual(render(voice,'LMG'),first)
  render('fr_FR-kokoro-michael','LMGG')
  const personal='fr_FR-pocket-moi'
  const other=render(personal,'LMGG')
  assert.deepEqual(render(personal,''),other)
  fs.writeFileSync(reference,'new')
  render(personal,'LMGG')
  render('fr_FR-kokoro-siwis','',16000)
  console.log('OK: cold, warm, repeat, checksum repair, voice, reference, rate, fades and timings')
} finally { fs.rmSync(root,{recursive:true,force:true}) }
