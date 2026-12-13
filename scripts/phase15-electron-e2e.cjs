/** Installed Electron smoke for Phase 15. Synthetic localhost; no real API, no provider keys. */
const { _electron: electron } = require('playwright-core')
const { mkdtempSync, rmSync, readFileSync, existsSync } = require('node:fs')
const { tmpdir } = require('node:os')
const { join, dirname } = require('node:path')
const { createServer } = require('node:http')
const assert = require('node:assert/strict')
const root = mkdtempSync(join(tmpdir(), 'scpt-phase15-'))
const fixtureKey = 'scpt-synthetic-key-not-a-real-credential'
let requests = 0
let loaded = true
let installed = false
const digest = 'a'.repeat(64)
const server = createServer((req, res) => {
  requests++
  if (req.headers.authorization || req.headers['x-goog-api-key']) { res.writeHead(400); res.end(); return }
  const reply = body => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(body)) }
  if (req.method === 'GET' && req.url === '/v1/models') return reply({ data: [{ id: 'stub:1b' }] })
  if (req.method === 'GET' && req.url === '/api/tags') return reply({ models: installed ? [{name:'install-stub:1b',digest}] : [] })
  if (req.method === 'GET' && req.url === '/api/ps') return reply({ models: loaded ? [{ name: 'stub:1b', size: 1024 }] : [] })
  let raw = ''
  req.on('data', chunk => { raw += chunk })
  req.on('end', () => {
    try {
      const body = JSON.parse(raw)
      if (req.method === 'POST' && req.url === '/api/pull') {
        assert.equal(body.model, 'install-stub:1b'); assert.equal(body.stream, false); installed = true; return reply({status:'success'})
      }
      assert.equal(body.model, 'stub:1b')
      if (req.method === 'POST' && req.url === '/v1/chat/completions') {
        assert.equal(body.max_tokens, 256)
        return reply({ choices: [{ message: { content: '{"answer":"Réponse synthétique"}' } }], usage: { prompt_tokens: 18, completion_tokens: 9, total_tokens: 27 } })
      }
      if (req.method === 'POST' && req.url === '/api/generate') {
        assert.equal(body.keep_alive, 0)
        assert.equal(body.prompt, undefined)
        loaded = false
        return reply({ done: true })
      }
      res.writeHead(400); res.end()
    } catch { res.writeHead(400); res.end() }
  })
})
async function launch(isolatedFixture = true) {
  const executablePath = process.env.SCPT_E2E_EXECUTABLE || require('electron')
  const packaged = Boolean(process.env.SCPT_E2E_EXECUTABLE)
  return electron.launch({ executablePath, chromiumSandbox: true, args: [...(packaged ? [] : [process.cwd()]), ...(isolatedFixture ? ['--user-data-dir=' + root] : []), '--disable-gpu', '--disable-software-rasterizer'], cwd: packaged ? dirname(executablePath) : process.cwd(), env: { ...process.env, ELECTRON_RUN_AS_NODE: undefined }, timeout: 90000 })
}
async function main() {
  let app
  try {
    await new Promise((resolve, reject) => { server.once('error', reject); server.listen(11434, '127.0.0.1', resolve) })
    app = await launch()
    let page = await app.firstWindow({timeout:30000})
    await page.getByRole('heading', { name: /Transformez vos idées/i }).waitFor({timeout:30000})
    const profile = await app.evaluate(({app}) => ({name:app.getName(),version:app.getVersion(),userData:app.getPath('userData')}))
    assert.equal(profile.name,'SCPT V2 Preview')
    assert.equal(profile.version,'2.0.0-alpha.1')
    assert.equal(profile.userData.toLowerCase(),root.toLowerCase())
    assert.deepEqual(await page.evaluate(() => ({ process: typeof window.process, require: typeof window.require })), { process:'undefined', require:'undefined' })
    await page.getByRole('button', { name:'Configurer et tester un moteur IA' }).click()
    await page.getByText(/RAM :/).waitFor()
    await page.getByLabel('Moteur', { exact: true }).selectOption('ollama')
    await page.getByRole('button', { name:'Détecter les modèles locaux' }).click()
    await page.getByLabel('Modèles détectés', { exact: true }).selectOption('stub:1b')
    await page.getByRole('button', { name:'Mémoriser ce choix' }).click()
    await page.getByText('Préférences enregistrées, sans clé ni question.').waitFor()
    // The native modal is intercepted ONLY in this test, first refusal then explicit consent.
    await app.evaluate(({dialog}) => { dialog.showMessageBox = async () => ({response:0,checkboxChecked:false}) })
    const request = {provider:'ollama', model:'stub:1b', prompt:'Question synthétique', profile:'eco'}
    const before = requests
    const refused = await page.evaluate(input => window.electronAPI.aiTest(input), request)
    assert.equal(refused.ok, false); assert.equal(refused.error.code,'AI_CONSENT'); assert.equal(requests,before)
    await app.evaluate(({dialog}) => { dialog.showMessageBox = async () => ({response:1,checkboxChecked:false}) })
    const result = await page.evaluate(input => window.electronAPI.aiTest(input), request)
    assert.equal(result.ok,true,JSON.stringify(result)); assert.equal(result.data.answer,'Réponse synthétique'); assert.equal(result.data.usage.totalTokens,27)
    const names = await page.evaluate(() => window.electronAPI.aiOllamaLoaded())
    assert.equal(names.data[0].name,'stub:1b')
    const released = await page.evaluate(() => window.electronAPI.aiOllamaRelease('stub:1b'))
    assert.equal(released.ok,true,JSON.stringify(released)); assert.equal(loaded,false)
    const pulled = await page.evaluate(input => window.electronAPI.aiOllamaInstall(input), {model:'install-stub:1b',digest})
    assert.deepEqual(pulled,{ok:true,data:{model:'install-stub:1b',digest,alreadyInstalled:false}})
    assert.equal(installed,true)
    const set = await page.evaluate(key => window.electronAPI.aiSetKey({provider:'gemini',key,remember:true}), fixtureKey)
    assert.equal(set.ok,true,JSON.stringify(set.ok))
    assert.equal(set.data.providerKeys.gemini.persisted,true)
    assert.equal(JSON.stringify(set).includes(fixtureKey),false)
    const encrypted = readFileSync(join(root,'ai','gemini.enc'))
    assert.equal(encrypted.includes(Buffer.from(fixtureKey)),false)
    // Restart verifies persistence of encrypted fixture and non-sensitive preferences.
    await app.close(); app = await launch(); page = await app.firstWindow({timeout:30000})
    await page.getByRole('heading', {name:/Transformez vos idées/i}).waitFor({timeout:30000})
    const restored = await page.evaluate(() => window.electronAPI.aiStatus())
    assert.equal(restored.data.providerKeys.gemini.configured,true)
    assert.equal(JSON.stringify(restored).includes(fixtureKey),false)
    const prefs = await page.evaluate(() => window.electronAPI.aiPrefsGet())
    assert.deepEqual(prefs.data,{provider:'ollama',model:'stub:1b',profile:'eco'})
    const cleared = await page.evaluate(() => window.electronAPI.aiClearKey('gemini'))
    assert.equal(cleared.ok,true)
    assert.equal(existsSync(join(root,'ai','gemini.enc')),false)
    await app.close(); app = await launch(false)
    const defaultPage = await app.firstWindow({timeout:30000})
    await defaultPage.getByRole('heading',{name:/Transformez vos idées/i}).waitFor({timeout:30000})
    const defaultProfile = await app.evaluate(({app}) => ({ userData:app.getPath('userData'), appData:app.getPath('appData') }))
    assert.equal(defaultProfile.userData.toLowerCase(),join(defaultProfile.appData,'SCPT-V2-Preview').toLowerCase())
    console.log('PASS isolation du profil V2 par défaut distinct de RC.6')
    console.log('PASS Phase15 : vraie fenêtre Electron, isolation, consentement refusé puis simulé, TCP localhost, usage, déchargement, pull synthétique et empreinte, coffre Windows, redémarrage et suppression.')
  } finally {
    if (app) await app.close().catch(() => undefined)
    server.closeAllConnections(); server.close()
    try { rmSync(root,{recursive:true,force:true}) } catch { /* fixture only */ }
  }
}
main().catch(error => { console.error('FAIL Phase15: ' + error.message); process.exitCode=1 })
