// Windows package check. Run in a new directory, with a second pass using only cached audio.
const { spawnSync } = require('node:child_process')
const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const dir = path.resolve(process.argv[2])
const out = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'scpt-cache-'))
try {
  const worker = path.join(dir,'worker.cjs')
  const isolated = path.join(out,'worker.cjs')
  fs.copyFileSync(worker,isolated)
  const scenes = ['Une résistance de 6 Ω est soumise à une tension de 18 V.', 'Quelle est la valeur du courant ?'].map((text,i)=>({id:String(i),text,rhythm:'classe'}))
  function run(file,label) {
    const output = path.join(out,label+'.wav')
    const from = performance.now()
    const result = spawnSync(process.execPath,[file],{cwd:path.dirname(file),encoding:'utf8',timeout:300000,
      input:JSON.stringify({voiceId:'fr_FR-kokoro-studio',text:'Électricité',output,scenes})})
    assert.equal(result.status,0,result.error?.message || result.stderr)
    const wav=fs.readFileSync(output)
    const timings=JSON.parse(result.stdout)
    console.log(label,Math.round(performance.now()-from),'ms',wav.length,'bytes')
    assert.equal(timings.length,2)
    assert.equal(wav.readUInt32LE(40),wav.length-44)
    assert.ok(wav.length>48000)
    return {wav,timings}
  }
  const first=run(worker,'synthese')
  assert.deepEqual(run(isolated,'cache-sans-modele'),first)
} finally { fs.rmSync(out,{recursive:true,force:true}) }
