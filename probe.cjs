const {OfflineTts,writeWave,readWave}=require('sherpa-onnx-node');const fs=require('fs'),p=require('path')
const [,,dir,voices]=process.argv,lines=fs.readFileSync('texte.txt','utf8').trim().split('\n')
const norm=t=>t.replace(/[’‘]/g,"'").replace(/[«»“”"()]/g,'').replace(/\s*[:;–—]\s*/g,', ').replace(/\s+([?!])/g,'$1').replace(/\s+/g,' ').trim()
const configs=[['A-avant',{n:0,dec:'int8',flow:'int8',s:1,t:.7}],['B-texte',{n:1,dec:'int8',flow:'int8',s:1,t:.7}],['C-son',{n:1,dec:'fp',flow:'int8',s:1,t:.7}],['D-pas4',{n:1,dec:'fp',flow:'fp',s:4,t:.7}],['E-calme',{n:1,dec:'fp',flow:'fp',s:4,t:.5}],['F-calme1',{n:1,dec:'fp',flow:'int8',s:1,t:.5}]]
for(const [name,c] of configs){
 const f=(n,q)=>p.join(dir,n+(q==='int8'?'.int8':'')+'.onnx')
 const tts=new OfflineTts({model:{pocket:{lmFlow:f('lm_flow',c.flow),lmMain:f('lm_main','int8'),encoder:f('encoder'),decoder:f('decoder',c.dec),textConditioner:f('text_conditioner'),vocabJson:p.join(dir,'vocab.json'),tokenScoresJson:p.join(dir,'token_scores.json')},numThreads:2,provider:'cpu'},maxNumSentences:1})
 for(const v of ['estelle','fabien']){const ref=readWave(p.join(voices,v+'.wav'));let ms=0,dur=0
  for(const seed of [7,19,42]){fs.mkdirSync(`out/${name}_${v}_${seed}`,{recursive:true})
   lines.forEach((l,i)=>{const t=Date.now(),a=tts.generate({text:c.n?norm(l):l,sid:0,speed:1,enableExternalBuffer:false,generationConfig:{speed:1,referenceAudio:ref.samples,referenceSampleRate:ref.sampleRate,numSteps:c.s,extra:{max_reference_audio_len:15,seed,temperature:c.t}}});ms+=Date.now()-t;dur+=a.samples.length/a.sampleRate;writeWave(`out/${name}_${v}_${seed}/${i}.wav`,{samples:a.samples,sampleRate:a.sampleRate})})}
  console.log('PROBE',name,v,'rtf',(ms/1000/dur).toFixed(2),'duree',dur.toFixed(1),'MiB',Math.round(process.resourceUsage().maxRSS/1024))}}
