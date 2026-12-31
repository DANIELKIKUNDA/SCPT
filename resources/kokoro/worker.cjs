// Isolated offline TTS process. Input is UTF-8 JSON over stdin, not shell arguments.
const fs = require('node:fs')
const { join, dirname } = require('node:path')
const { createHash } = require('node:crypto')
const { stdin } = require('node:process')
function profile(id = 'fr_FR-kokoro-siwis') {
  switch (id) {
    case 'fr_FR-kokoro-siwis': return { sid: 30, speed: 0.94, classic: true }
    case 'fr_FR-kokoro-studio': return { sid: 30, speed: 0.99, classic: false }
    case 'fr_FR-kokoro-michael': return { sid: 16, speed: 0.99, classic: false }
    case 'fr_FR-pocket-estelle': return { pocket: 'estelle.wav', speed: 1, classic: false }
    case 'fr_FR-pocket-fabien': return { pocket: 'fabien.wav', speed: 1, classic: false }
    case 'fr_FR-pocket-moi': return { pocket: 'personal', speed: 1, classic: false }
    default: throw Error('Unknown voice')
  }
}
function pauseSeconds(classic, text, sceneEnd) {
  if (classic) return 0.18
  if (/[?？]\s*[»”"]?$/u.test(text)) return 0.65
  return sceneEnd ? 0.45 : 0.25
}
function pauseFor(group,classic,text,last) {
  const question=/[?？]\s*[»”"]?$/u.test(text)
  if(group.rhythm==='classe')return question?2.5:!last?0.28:group.internal?0.38:0.7
  if(group.rhythm==='revision')return question?0.85:!last?0.16:group.internal?0.2:0.36
  return pauseSeconds(classic,text,last)
}
// Expand only quantities with explicit units. Preserve source text and captions.
function pronounce(text) {
  const units={'V':'volt','A':'ampère','Ω':'ohm','Hz':'hertz','kN':'kilonewton','mm':'millimètre','m/s':'mètre par seconde','m':'mètre','s':'seconde','km/h':'kilomètre par heure','tr/min':'tour par minute'}
  return text.replace(/(^|[^\p{L}\d_])(\d+(?:[.,]\d+)?)\s*(km\/h|tr\/min|m\/s|Hz|kN|mm|Ω|V|A|m|s)(?![\p{L}\d_/²³])/gu,
    (_,before,n,u)=>{
      const value=n.replace('.',',')
      const word=units[u]
      return before+value+' '+(Number(n.replace(',','.')) >=2&&u!=='Hz'?word.replace(/^([^ ]+)/u,'$1s'):word)
    })
}
function soften(pcm,sr) { return fadeInPlace(Buffer.from(pcm),sr) }
function fadeInPlace(copy,sr) {
  const n=Math.min(Math.floor(copy.length/4),Math.round(sr*0.005))
  for(let i=0;i<n;i++){
    const gain=(1-Math.cos(Math.PI*i/n))/2
    for(const j of [2*i,copy.length-2-2*i])copy.writeInt16LE(Math.round(copy.readInt16LE(j)*gain),j)
  }
  return copy
}
// Pocket TTS n’a pas de dictionnaire phonétique : une lettre isolée se lit mieux écrite comme elle se dit.
const LETTERS = { b:'bé', c:'cé', d:'dé', f:'effe', g:'gé', h:'hache', k:'ka', l:'elle', m:'emme', n:'enne', p:'pé', q:'cu', r:'erre', s:'esse', t:'té', u:'u', v:'vé', x:'ixe', z:'zède' }
function spellLetters(text) {
  return text.replace(/(?<![\p{L}\p{N}'’-])([bcdfghklmnpqrstuvxz])(?![\p{L}\p{N}'’-])/giu, (_, letter) => LETTERS[letter.toLowerCase()])
}
// Le modèle ne connaît pas l’apostrophe courbe, les guillemets ni le point-virgule : il bégaie ou ajoute des bruits quand il les rencontre.
function cleanForPocket(text) {
  return text.replace(/[’‘ʼ]/gu, "'").replace(/[«»“”„"()[\]{}*_]/gu, ' ').replace(/\s*[:;–—]\s*/gu, ', ').replace(/…/gu, '.').replace(/\s+([,.?!])/gu, '$1').replace(/,(?=[,.?!])/gu, '').replace(/^[\s,]+/u, '').replace(/\s+/gu, ' ').trim()
}
function pocketHandle(addon, dir) {
  const f = name => join(dir, name)
  return addon.createOfflineTts({ model: { pocket: {
    lmFlow: f('lm_flow.onnx'), lmMain: f('lm_main.int8.onnx'), encoder: f('encoder.onnx'), decoder: f('decoder.onnx'),
    textConditioner: f('text_conditioner.onnx'), vocabJson: f('vocab.json'), tokenScoresJson: f('token_scores.json')
  }, numThreads: process.env.SCPT_ECO_8GB==='1'?1:2, provider: 'cpu' }, maxNumSentences: 1 })
}
async function run() {
  const chunks = []
  for await (const chunk of stdin) chunks.push(chunk)
  const request = JSON.parse(Buffer.concat(chunks).toString('utf8'))
  if (typeof request.text !== 'string' || !request.text.trim() || request.text.length > 100000) throw Error('Invalid narration')
  const { sid, speed, classic, pocket } = profile(request.voiceId)
  const root = __dirname
  const modelDir = join(root, 'model')
  const referencePath = pocket === 'personal' ? request.reference : pocket && join(root, 'pocket-voices', pocket)
  if (pocket && (typeof referencePath !== 'string' || !fs.existsSync(referencePath))) throw Error('Missing reference voice')
  // The cache format is mono PCM16 at 24 kHz. A full cache hit needs no ONNX session.
  const sr = 24000
  let addon, reference, handle
  function loadVoice() {
    if (addon) return
    addon = require(join(root, 'runtime', 'sherpa-onnx.node'))
    reference = pocket ? addon.readWave(referencePath, false) : null
    handle = pocket ? pocketHandle(addon, join(root, 'pocket')) : addon.createOfflineTts({ model: { kokoro: {
      model: join(modelDir, 'model.int8.onnx'), voices: join(modelDir, 'voices.bin'),
      tokens: join(modelDir, 'tokens.txt'), dataDir: join(modelDir, 'espeak-ng-data'), lang: 'fr'
    }, numThreads: process.env.SCPT_ECO_8GB==='1'?1:2, provider: 'cpu' }, maxNumSentences: 1 })
    if (addon.getOfflineTtsSampleRate(handle) !== sr) throw Error('Unexpected sample rate')
  }
  // Split into short sentence groups, keeping paragraphs and natural punctuation.
  const segmenter = new Intl.Segmenter('fr', { granularity: 'sentence' })
  function splitParts(text) { return text.trim().split(/\n\s*\n/u).flatMap(paragraph => {
    const sentences = [...segmenter.segment(paragraph)].map(s => s.segment.trim()).filter(Boolean)
    return sentences.flatMap(sentence => {
      const longest = pocket ? 240 : 450
      if (sentence.length <= longest) return [sentence]
      const words = sentence.split(/\s+/u); const groups = []; let current = ''
      for (const word of words) {
        if (current.length + word.length > longest - 30 && current) { groups.push(current); current = '' }
        current += (current ? ' ' : '') + word
      }
      if (current) groups.push(current)
      return groups
    })
  }) }
  const groups = Array.isArray(request.scenes) ? request.scenes : [{id:null, text:request.text}]
  const timings = []
  const cacheDir = join(dirname(request.output), 'kokoro-cache-v1')
  fs.mkdirSync(cacheDir, {recursive:true})
  const digest = value => createHash('sha256').update(value).digest('hex')
  const identity = pocket ? `pocket-fr-6l-mixte-4p-t05|${digest(fs.readFileSync(referencePath))}|pcm-v2|` : `kokoro-v1.0-int8|sid${sid}|speed${speed}|pcm-v1|`
  function speakPart(text) {
    loadVoice()
    if (!pocket) return addon.offlineTtsGenerate(handle, { text, sid, speed, enableExternalBuffer: false })
    // Le modèle peut s’arrêter trop tôt. Une prise trop courte pour son texte est refaite.
    let best
    for (const seed of [7, 19, 42]) {
      const audio = addon.offlineTtsGenerateWithConfig(handle, { text: cleanForPocket(spellLetters(text)), sid: 0, speed, enableExternalBuffer: false, generationConfig: { speed, referenceAudio: reference.samples, referenceSampleRate: reference.sampleRate, numSteps: 4, extra: { max_reference_audio_len: 15, seed, temperature: 0.5 } } })
      if (!best || audio.samples.length > best.samples.length) best = audio
      if (audio.samples.length / audio.sampleRate >= text.length * 0.035) return audio
    }
    return best
  }
  // Write the PCM as it arrives. A long lesson must not require several copies of the full WAV.
  const fd=fs.openSync(request.output,'wx')
  let complete = false
  function writeAt(bytes,position){
    let done=0
    while(done<bytes.length){
      const count=fs.writeSync(fd,bytes,done,bytes.length-done,position+done)
      if(!count)throw Error('Incomplete WAV write')
      done+=count
    }
  }
  try {
  let sampleCount = 0
  for (const group of groups) {
    const start = sampleCount
    const parts = splitParts(group.rhythm ? pronounce(group.text) : group.text)
    if (!parts.length) throw Error('Empty scene narration')
    for (const [index, text] of parts.entries()) {
    const cacheKey = digest(identity + text)
    const cacheFile = join(cacheDir, cacheKey + '.pcm')
    let pcm
    try {
      // Reject corrupt size metadata before reading a potentially huge cache entry into RAM.
      if (fs.statSync(cacheFile + '.sha256').size === 64) {
        const checksum = fs.readFileSync(cacheFile + '.sha256', 'utf8')
        const size = fs.statSync(cacheFile).size
        if (size > 0 && size % 2 === 0 && size <= 2 * (sr * 3600 - sampleCount)) {
          const candidate = fs.readFileSync(cacheFile)
          if (candidate.length === size && digest(candidate) === checksum) pcm = candidate
        }
      }
    } catch { /* Cache is optional; always regenerate on missing/corrupt entry. */ }
    if (!pcm) {
    const audio = speakPart(text)
    if (!audio.samples?.length || audio.sampleRate !== sr) throw Error('Empty or invalid audio segment')
    const samples = audio.samples
    pcm = Buffer.alloc(samples.length * 2)
    let peak = 0
    for (const v of samples) { if (!Number.isFinite(v)) throw Error('Invalid audio sample'); peak = Math.max(peak, Math.abs(v)) }
    const gain = Math.min(1, 0.85 / Math.max(peak, 0.01))
    for (let i = 0; i < samples.length; i++) pcm.writeInt16LE(Math.round(Math.max(-1, Math.min(1, samples[i] * gain)) * 32767), i * 2)
    try {
      fs.writeFileSync(cacheFile + '.tmp', pcm)
      fs.renameSync(cacheFile + '.tmp', cacheFile)
      fs.writeFileSync(cacheFile + '.sha256', digest(pcm))
    } catch { /* An unavailable cache never prevents narration. */ }
    }
    writeAt(group.rhythm ? fadeInPlace(pcm,sr) : pcm,44+2*sampleCount); sampleCount += pcm.length / 2
    const pause = Buffer.alloc(Math.round(sr * pauseFor(group,classic, text, index === parts.length - 1)) * 2)
    writeAt(pause,44+2*sampleCount); sampleCount += pause.length / 2
    if (sampleCount > sr * 60 * 60) throw Error('Narration too long')
    }
    if (group.id) timings.push({sceneId:group.id,dureeMs:Math.round(sampleCount / sr * 1000) - Math.round(start / sr * 1000)})
  }
  const dataSize=sampleCount*2
  const h = Buffer.alloc(44)
  h.write('RIFF'); h.writeUInt32LE(dataSize + 36, 4); h.write('WAVEfmt ', 8)
  h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22)
  h.writeUInt32LE(sr, 24); h.writeUInt32LE(sr * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34)
  h.write('data', 36); h.writeUInt32LE(dataSize, 40)
  writeAt(h,0)
  complete = true
  } finally {
    fs.closeSync(fd)
    if (!complete) {
      try { fs.unlinkSync(request.output) } catch { /* Preserve the original narration error. */ }
    }
  }
  process.stdout.write(JSON.stringify(timings))
}
module.exports = { profile, pauseSeconds, pauseFor, pronounce, soften, spellLetters, cleanForPocket }
if (require.main === module) run().catch(error => { console.error('Kokoro worker:', error.message); process.exitCode = 1 })
