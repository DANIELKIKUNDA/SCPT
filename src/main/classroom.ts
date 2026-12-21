type Lesson = {title:string; chapters:{ms:number;name:string;question:string;answer:string}[]}

export function classroomHtml(lesson:Lesson):string {
 const data=JSON.stringify(lesson).replace(/</g,'\\u003c')
 return `<!doctype html>
<html lang="fr"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; media-src 'self' file:">
<title>SCPT • En classe</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#071627;color:#f3f8ff;font:16px system-ui,sans-serif}
main{width:min(96%,1500px);margin:24px auto}header,footer,.tools{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
header,footer{justify-content:space-between}b,small{color:#60e6d2;letter-spacing:.08em}h1{font-size:clamp(23px,3vw,42px);margin:14px 0 24px;overflow-wrap:anywhere}
.grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(260px,26%);gap:20px}
video{display:block;width:100%;max-height:65vh;background:#000;border-radius:14px}
button,select{font:inherit;color:inherit;background:#18334b;border:1px solid #305068;border-radius:10px;padding:11px;cursor:pointer}
button:hover,button:focus-visible{border-color:#60e6d2}button:disabled{opacity:.45;cursor:default}
nav{overflow:auto;max-height:70vh}nav button{width:100%;text-align:left;display:flex;gap:14px;margin:7px 0;overflow-wrap:anywhere}
time{font-variant-numeric:tabular-nums;color:#93bbce}button[aria-current=true],.primary{color:#052d34;background:#66ead7;font-weight:650}button[aria-current=true] time{color:#175667}
.tools{margin:16px 0}footer{border-top:1px solid #274054;margin-top:20px;padding:18px 0;color:#a1bbd1}
dialog{border:1px solid #4d7487;background:#10283e;color:white;border-radius:20px;width:min(92%,760px);padding:28px;overflow-wrap:anywhere}
dialog::backdrop{background:#03111af2}h2{font-size:clamp(22px,3vw,36px);white-space:pre-wrap}p{white-space:pre-wrap;font-size:20px;color:#ffda90}
@media(max-width:800px){.grid{display:block}nav{max-height:none}main{margin-top:16px}.tools{gap:7px}button{padding:9px}}
</style></head>
<body><main><header><b>SCPT　 /　 EN CLASSE</b><label><input type="checkbox" id="auto" checked> Pauses pour les questions</label></header>
<h1></h1><div class="grid"><section><video playsinline controls preload="metadata" src="./Cours.mp4"></video>
<div class="tools"><button class="primary" id="play">Lire le cours</button><button id="again">Revoir ce chapitre</button><button id="next">Suivant →</button>
<select id="speed" aria-label="Vitesse"><option value=".75">0,75 ×</option><option value="1" selected>1 ×</option><option value="1.25">1,25 ×</option><option value="1.5">1,5 ×</option></select></div>
<p role="status" id="error"></p></section><aside><small>CHAPITRES</small><nav aria-label="Chapitres"></nav></aside></div>
<footer><span>From Volcano Tech</span><span>Lecture hors ligne</span></footer></main>
<dialog aria-labelledby="question"><small>À VOUS DE JOUER</small><h2 id="question"></h2><p id="answer" hidden></p>
<div class="tools"><button id="show">Afficher la réponse</button><button id="resume" class="primary">Continuer →</button></div></dialog>
<script>
const lesson=${data}
const $=s=>document.querySelector(s),v=$('video'),d=$('dialog'),cs=lesson.chapters
document.title=$('h1').textContent=lesson.title
let active=-1,asked=-1
function start(){v.play().catch(()=>{if(v.error)failure()})}
function failure(){$('#error').textContent='Placez Cours.mp4 à côté de ce fichier HTML puis rechargez la page dans Chrome ou Edge.'}
v.onerror=failure
if(v.error)failure()
function jump(i){asked=-1;v.currentTime=cs[i].ms/1000;update();if(!d.open)start()}
const buttons=cs.map((c,i)=>{
 const b=document.createElement('button'),t=document.createElement('time'),s=Math.floor(c.ms/1000)
 t.textContent=Math.floor(s/60)+':'+String(s%60).padStart(2,'0')
 const label=document.createElement('span');label.textContent=c.name+(c.question?'  •  ?':'')
 b.append(t,label);b.onclick=()=>jump(i);$('nav').append(b);return b
})
function update(){
 const t=v.currentTime*1000
 let i=0;while(i+1<cs.length&&cs[i+1].ms<=t+0.5)i++
 if(active!==i){
  active=i;buttons.forEach((b,k)=>b.setAttribute('aria-current',String(i===k)))
  $('#next').disabled=i===cs.length-1
  if(asked!==i)asked=-1
 }
 const c=cs[i]
 if(!d.open&&c.question&&asked!==i&&$('#auto').checked&&(!v.paused||t<=c.ms+1)){
  asked=i;v.pause();$('#question').textContent=c.question;$('#answer').textContent=c.answer
  $('#answer').hidden=true;$('#show').hidden=!c.answer;d.showModal()
 }
}
$('#show').onclick=()=>{$('#answer').hidden=false;$('#show').hidden=true}
$('#resume').onclick=()=>{d.close();start()}
$('#again').onclick=()=>jump(active)
$('#next').onclick=()=>{if(active+1<cs.length)jump(active+1)}
$('#play').onclick=()=>v.paused?start():v.pause()
$('#speed').onchange=e=>v.playbackRate=Number(e.target.value)
v.onplay=()=>{$('#play').textContent='Pause';update()}
v.onpause=()=>$('#play').textContent='Reprendre'
v.onended=()=>{asked=-1;$('#play').textContent='Recommencer'}
v.ontimeupdate=update
buttons[0].setAttribute('aria-current','true');active=0;$('#next').disabled=cs.length===1
</script></body></html>`
}
