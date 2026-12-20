// Runs only on a disposable, dedicated Windows runner.
const { _electron } = require('playwright-core')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')

async function run() {
  const [mode,exe,expected,proof]=process.argv.slice(2)
  assert.equal(process.env.GITHUB_ACTIONS,'true')
  assert.ok(['before','after'].includes(mode))
  fs.mkdirSync(proof,{recursive:true})
  const app=await _electron.launch({
    executablePath:exe,chromiumSandbox:true,args:['--disable-gpu'],
    env:{...process.env,ELECTRON_RUN_AS_NODE:undefined}
  })
  let page
  try {
    page=await app.firstWindow()
    await page.setViewportSize({width:1280,height:720})
    page.setDefaultTimeout(25000)
    const info=await app.evaluate(({app})=>({version:app.getVersion(),data:app.getPath('userData')}))
    assert.equal(info.version,expected)
    assert.equal(path.basename(info.data),'SCPT-V2-Preview')
    const state=path.join(proof,'upgrade.json')
    const click=name=>page.getByRole('button',{name,exact:true}).first().click()
    const name='Physique — contrôle de mise à jour'
    const marker='MRU · Position initiale de 50 mètres.'
    const field=page.locator('textarea[name="texteAffiche"]')
    if(mode==='before'){
      await click('Nouveau projet')
      await page.getByPlaceholder('Ex. Comprendre les logarithmes').fill(name)
      await page.getByPlaceholder('Cours, démonstration, publicité…').fill('Cours pédagogique')
      await click('Continuer')
      await page.getByPlaceholder('Quel résultat voulez-vous obtenir ?').fill('Lire la position')
      await page.getByPlaceholder('Ex. Élèves de 4e secondaire').fill('4e scientifique')
      await page.getByRole('button',{name:/Créer et ouvrir/}).click()
      await click('Nouvelle scène')
      await field.fill(marker)
      await click('Sauvegarder')
      await page.locator('.save-status.saved').waitFor({state:'attached'})
      assert.equal(await field.inputValue(),marker)
      fs.writeFileSync(state,JSON.stringify({data:info.data,exe}))
    } else {
      assert.deepEqual(JSON.parse(fs.readFileSync(state,'utf8')),{data:info.data,exe})
      await page.getByText(name,{exact:true}).first().waitFor()
      await page.getByRole('button',{name:/Ouvrir/}).first().click()
      await page.locator('.scene-list-panel .scene-item').first().click()
      await field.waitFor()
      assert.equal(await field.inputValue(),marker)
      const menu=await app.evaluate(({Menu})=>Menu.getApplicationMenu()?.items.flatMap(i=>i.submenu?.items.map(s=>s.label)??[]))
      assert.ok(menu.includes('Version et mise à jour'))
    }
    await page.screenshot({path:path.join(proof,'upgrade-'+mode+'.png')})
    console.log('PASS UPGRADE',mode,info.version,info.data,exe)
  } catch(error){
    if(page)await page.screenshot({path:path.join(proof,'upgrade-failure.png')}).catch(()=>{})
    throw error
  } finally {await app.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
