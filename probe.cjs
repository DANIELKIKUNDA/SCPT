const {OfflineTts,writeWave,readWave}=require('sherpa-onnx-node');const fs=require('fs'),p=require('path')
const [,,name,dir,voice]=process.argv
const f=n=>[n,n.replace('.int8','')].map(x=>p.join(dir,x)).find(fs.existsSync)
const tts=new OfflineTts({model:{pocket:{lmFlow:f('lm_flow.int8.onnx'),lmMain:f('lm_main.int8.onnx'),encoder:f('encoder.onnx'),decoder:f('decoder.int8.onnx'),textConditioner:f('text_conditioner.onnx'),vocabJson:f('vocab.json'),tokenScoresJson:f('token_scores.json')},numThreads:2,provider:'cpu'},maxNumSentences:1})
const ref=readWave(voice),lines=fs.readFileSync('texte.txt','utf8').trim().split('\n');let all=[],ms=0,rep=[],sr
fs.mkdirSync('out/'+name,{recursive:true})
for(const [i,text] of lines.entries()){const t=Date.now()
 const a=tts.generate({text,sid:0,speed:1,enableExternalBuffer:false,generationConfig:{speed:1,referenceAudio:ref.samples,referenceSampleRate:ref.sampleRate,numSteps:1,extra:{max_reference_audio_len:15,seed:7}}})
 ms+=Date.now()-t;sr=a.sampleRate;writeWave(`out/${name}/${i}.wav`,{samples:a.samples,sampleRate:sr});rep.push((a.samples.length/sr).toFixed(1));all.push(a.samples,new Float32Array(sr*.35))}
const n=all.reduce((s,x)=>s+x.length,0),o=new Float32Array(n);let k=0;for(const x of all){o.set(x,k);k+=x.length}
writeWave(`out/${name}.wav`,{samples:o,sampleRate:sr});console.log('PROBE',name,'audio',(n/sr).toFixed(1),'calcul',(ms/1000).toFixed(1),'rtf',(ms/1000/(n/sr)).toFixed(2),'MiB',Math.round(process.resourceUsage().maxRSS/1024),rep.join(' '))
