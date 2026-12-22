/* Essai réel de la mise à jour : une version installée trouve la suivante sur un serveur local, télécharge ce qui change, s’installe et se rouvre.
   Usage : node scripts/essai-mise-a-jour.cjs <SCPT.exe installé> <dossier servi> <version suivante> <dossier des preuves> */
const http = require('node:http'), fs = require('node:fs'), path = require('node:path'), os = require('node:os'), { execFileSync } = require('node:child_process'), { _electron: electron } = require('playwright-core')
const [exe, folder, next, proof] = process.argv.slice(2), config = path.join(path.dirname(exe), 'resources', 'app-update.yml')
const sleep = ms => new Promise(r => setTimeout(r, ms))
let served = 0
const server = http.createServer((req, res) => {
  const name = path.basename(decodeURIComponent(new URL(req.url, 'http://x').pathname)), file = path.join(folder, name)
  if (!fs.existsSync(file)) { console.log('ABSENT', name); res.writeHead(404); return res.end() }
  const size = fs.statSync(file).size, range = /^bytes=(\d+)-(\d+)?$/.exec(req.headers.range || '')
  const from = range ? +range[1] : 0, to = range && range[2] ? Math.min(+range[2], size - 1) : size - 1
  served += to - from + 1
  res.writeHead(range ? 206 : 200, { 'Content-Length': to - from + 1, 'Accept-Ranges': 'bytes', ...(range ? { 'Content-Range': `bytes ${from}-${to}/${size}` } : {}) })
  if (req.method === 'HEAD') return res.end()
  fs.createReadStream(file, { start: from, end: to }).pipe(res)
})
// La version du fichier .exe ne garde pas « alpha ». Le registre Windows donne la version réellement installée.
const version = () => execFileSync('powershell', ['-NoProfile', '-Command', "(Get-ItemProperty 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*' | Where-Object { $_.DisplayName -like 'SCPT V2 Preview*' }).DisplayVersion"], { encoding: 'utf8' }).trim()
const stop = () => { try { execFileSync('taskkill', ['/F', '/T', '/IM', path.basename(exe)], { stdio: 'ignore' }) } catch { /* déjà fermé */ } }
async function open(data) {
  const app = await electron.launch({ executablePath: exe, args: ['--user-data-dir=' + data], env: { ...process.env, SCPT_UPDATE_TEST: '1' } }), page = await app.firstWindow()
  await page.locator('#demo').waitFor({ timeout: 60000 }); await page.keyboard.press('Escape')
  return { app, page }
}
async function main() {
  fs.mkdirSync(proof, { recursive: true })
  await new Promise(r => server.listen(0, '127.0.0.1', r))
  const original = fs.readFileSync(config, 'utf8'), data = fs.mkdtempSync(path.join(os.tmpdir(), 'scpt-maj-')), before = version()
  if (!/provider: github/.test(original) || !/repo: SCPT/.test(original)) throw Error('Adresse de mise à jour absente du paquet')
  fs.writeFileSync(config, `provider: generic\nurl: http://127.0.0.1:${server.address().port}/\nchannel: latest\nuseMultipleRangeRequest: false\nupdaterCacheDirName: ${/updaterCacheDirName: (.+)/.exec(original)[1].trim()}\n`)
  let { app, page } = await open(data)
  const id = await page.evaluate(async () => { const r = await window.electronAPI.projectsCreate({ titre: 'Projet gardé', type: 'Cours', objectif: 'Rester après la mise à jour', publicCible: '4e', langueSource: 'fr' }); if (!r.ok) throw Error(JSON.stringify(r)); return r.data.id })
  const button = page.locator('.update-notice .update-go')
  await button.waitFor({ timeout: 300000 }); const label = await button.textContent()
  await page.screenshot({ path: path.join(proof, 'mise-a-jour.png') })
  const whole = fs.statSync(path.join(folder, `SCPT-V2-Preview-Setup-${next}.exe`)).size
  console.log(`MISE A JOUR : ${(served / 1048576).toFixed(1)} Mo téléchargés sur ${(whole / 1048576).toFixed(0)} Mo, bouton « ${label} »`)
  if (label !== 'Mettre à jour') throw Error('Le téléchargement partiel n’a pas fonctionné')
  if (served > whole * 0.2) throw Error('Téléchargement trop lourd')
  const closed = new Promise(r => app.once('close', r))
  await button.click(); await Promise.race([closed, sleep(60000)])
  for (let i = 0; i < 120 && version() !== next; i++) await sleep(3000)
  if (version() !== next) throw Error('Version restée à ' + version())
  let reopened = false
  for (let i = 0; i < 40 && !reopened; i++) { await sleep(3000); reopened = execFileSync('tasklist', ['/FI', `IMAGENAME eq ${path.basename(exe)}`], { encoding: 'utf8' }).includes(path.basename(exe).slice(0, 20)) }
  console.log('PASS installée', before, '→', version(), reopened ? ', rouverte seule' : ', NON rouverte')
  if (!reopened) throw Error('SCPT ne s’est pas rouvert')
  await sleep(4000); stop(); await sleep(2000)
  ;({ app, page } = await open(data))
  const kept = await page.evaluate(async i => { const r = await window.electronAPI.projectsOpen(i); return r.ok && r.data.titre }, id)
  if (kept !== 'Projet gardé') throw Error('Projet perdu')
  const running = await app.evaluate(({ app: a }) => a.getVersion())
  if (running !== next) throw Error('Application ouverte en ' + running)
  console.log('PASS projet conservé après la mise à jour'); await app.close(); server.close()
}
main().catch(e => { console.error('MISE A JOUR EN ECHEC', e.stack); stop(); process.exit(1) })
