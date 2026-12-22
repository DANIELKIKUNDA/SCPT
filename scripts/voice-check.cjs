/* Essai réel des voix Pocket TTS avec le moteur livré. Usage : node scripts/voice-check.cjs <dossier kokoro> <dossier de sortie> */
const { spawnSync } = require('node:child_process'), fs = require('node:fs'), path = require('node:path')
const [dir, out] = process.argv.slice(2).map(p => path.resolve(p))
fs.mkdirSync(out, { recursive: true })
const scenes = ['Bonjour chers élèves. Aujourd’hui, nous allons résoudre une équation du premier degré.', 'Nous avons deux x plusse cinq égale neuf, donc deux x égale quatre.', 'Un marchand vend septante-deux mangues lundi, et nonante-cinq mangues mardi. Combien en vend-il en tout ?'].map((text, i) => ({ id: 's' + i, text }))
for (const voice of ['estelle', 'fabien', 'moi']) {
  const file = path.join(out, 'voix-' + voice + '.wav'); fs.rmSync(file, { force: true })
  const from = Date.now()
  // « moi » utilise ici un enregistrement libre à la place de la voix d’une personne.
  const run = spawnSync(process.execPath, [path.join(dir, 'worker.cjs')], { cwd: dir, encoding: 'utf8', timeout: 600000, input: JSON.stringify({ voiceId: 'fr_FR-pocket-' + voice, text: 'x', output: file, scenes, ...(voice === 'moi' ? { reference: path.join(dir, 'pocket-voices', 'fabien.wav') } : {}) }) })
  if (run.status) throw Error(voice + ' : ' + run.stderr)
  const times = JSON.parse(run.stdout), seconds = (fs.statSync(file).size - 44) / 48000
  if (times.length !== scenes.length || times.some(t => t.dureeMs < 2000 || t.dureeMs > 20000)) throw Error(voice + ' : durées anormales ' + run.stdout)
  console.log('PASS voix', voice, seconds.toFixed(1) + ' s, calcul', ((Date.now() - from) / 1000).toFixed(1) + ' s', times.map(t => t.dureeMs).join(' '))
}
fs.rmSync(path.join(out, 'kokoro-cache-v1'), { recursive: true, force: true })
