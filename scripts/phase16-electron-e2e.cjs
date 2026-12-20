const { _electron } = require('playwright-core')
const { mkdtempSync, mkdirSync, rmSync } = require('node:fs')
const { join, resolve } = require('node:path')
const { tmpdir } = require('node:os')
const assert = require('node:assert/strict')

async function run() {
  const root = mkdtempSync(join(tmpdir(), 'scpt16-'))
  const fixtures = resolve(process.argv[2])
  const proof = resolve(process.argv[3])
  mkdirSync(proof, { recursive: true })
  let app, page
  try {
    app = await _electron.launch({
      executablePath: process.env.SCPT_E2E_EXECUTABLE || require('electron'),
      chromiumSandbox: true,
      args: [
        ...(process.env.SCPT_E2E_EXECUTABLE ? [] : [process.cwd()]),
        '--user-data-dir=' + root,
        '--disable-gpu',
        ...(process.platform === 'linux' && !process.env.DISPLAY
          ? ['--ozone-platform=headless', '--ozone-override-screen-size=1366,768']
          : [])
      ],
      env: { ...process.env, ELECTRON_RUN_AS_NODE: undefined }
    })
    page = await app.firstWindow()
    await page.setViewportSize({ width: 1280, height: 720 })
    page.setDefaultTimeout(10000)
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => {
      if (m.type() === 'error') console.error(m.text().slice(0, 200))
    })
    const button = (name) => page.getByRole('button', { name, exact: true }).first().click()
    const shot = (name) => page.screenshot({ path: join(proof, name + '.png') })
    await button('Nouveau projet')
    await page.getByPlaceholder('Ex. Comprendre les logarithmes').fill('Cours interdisciplinaire')
    await page.getByPlaceholder('Cours, démonstration, publicité…').fill('Cours pédagogique')
    await button('Continuer')
    await page.getByPlaceholder('Quel résultat voulez-vous obtenir ?').fill('Appliquer une méthode')
    await page.getByPlaceholder('Ex. Élèves de 4e secondaire').fill('4e scientifique')
    await page.getByRole('button', { name: /Créer et ouvrir/ }).click()
    await button('Nouvelle scène')
    const screen = page.locator('textarea[name="texteAffiche"]')
    const voice = page.locator('textarea[name="narrationTexte"]')
    await button('Modèles pédagogiques')
    const simulation = page.getByRole('dialog', { name: 'Modèles pédagogiques' })
    await simulation.getByRole('button', { name: 'Retour', exact: true }).click()
    await simulation.locator('input[type=range]').fill('100')
    await simulation.getByRole('img', { name: 'MRU à 15 s, position 50 m, distance 300 m' }).waitFor()
    await shot('15-mru')
    await button('Appliquer le modèle')
    await page.getByText('MRU · 350 m · -72 km/h · 15 s', { exact: true }).first().waitFor()
    await button('Modifier le MRU')
    assert.equal(await simulation.getByLabel('Vitesse (km/h)').inputValue(), '-72')
    await simulation.getByRole('button', { name: 'Fermer' }).click()
    await button('Retirer le modèle')
    await button('Modèles pédagogiques')
    const choose = name => simulation.getByRole('button', { name, exact: true }).click()
    await choose('Question')
    await simulation.getByRole('textbox', { name: 'Réponse', exact: true }).fill('Le groupe sujet')
    const slide = simulation.locator('svg[role=img]')
    assert.ok(!(await slide.textContent()).includes('Le groupe sujet'))
    await simulation.locator('input[type=range]').fill('75')
    assert.ok((await slide.textContent()).includes('Le groupe sujet'))
    await shot('16-question')
    await choose('Comparaison')
    await simulation.locator('input[type=range]').fill('95')
    await choose('Aperçu portrait')
    await slide.scrollIntoViewIfNeeded()
    await shot('17-comparaison')
    await choose('Synthèse')
    await simulation.locator('input[type=range]').fill('95')
    await slide.scrollIntoViewIfNeeded()
    await shot('18-synthese')
    await choose('Aperçu paysage')
    for (const [name, token] of [['Équation','x = 7'],['Graphique','Temps (min)'],['Optique','i = r'],['Solide 3D','72 cm³']]) {
      await choose(name)
      await simulation.locator('input[type=range]').fill('95')
      await slide.scrollIntoViewIfNeeded()
      assert.ok((await slide.textContent()).includes(token), name)
      await shot('modele-'+name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(' ','-'))
    }
    const length = simulation.getByRole('textbox', { name: 'Longueur (cm)', exact: true })
    await length.fill('0')
    assert.equal(await simulation.getByRole('button',{name:'Appliquer le modèle'}).isDisabled(),true)
    await length.fill('8')
    assert.ok((await slide.textContent()).includes('96 cm³'))
    await choose('Question')
    await choose('Appliquer le modèle')
    await button('Modifier le modèle')
    assert.equal(await simulation.getByRole('textbox', { name: 'Réponse', exact: true }).inputValue(), 'Le groupe sujet')
    await choose('Fermer')
    await button('Retirer le modèle')
    await screen.fill('Observation')
    const file = page.locator('input[aria-label="Document du cours"]')
    const draft = page.getByLabel('Extrait du document')
    const select = page.getByLabel('Passage source')
    async function load(name) {
      await file.setInputFiles(join(fixtures, name))
      await page.getByText(name, { exact: true }).waitFor()
      await draft.waitFor()
    }
    await button('Importer un document')
    await load('francais.docx')
    await select.selectOption('7')
    assert.equal(await draft.inputValue(), '[[1 ; 2] ; [3 ; 4]]')
    await shot('11-matrice')
    await select.selectOption('5')
    await button('Reprendre tout le tableau')
    assert.equal(await draft.inputValue(), 'Sujet | Verbe\nNous | chantons')
    await shot('10-tableau')
    await select.selectOption('4')
    assert.equal(await draft.inputValue(), 'v = 30 / 3')
    await shot('06-fraction')
    await select.selectOption('3')
    await button('Ajouter aux médias')
    await page.getByText(/Disponible dans Médias/).waitFor()
    await shot('07-illustration')
    await select.selectOption('2')
    assert.equal(await draft.inputValue(), 'Je | chante')
    await select.selectOption('1')
    assert.equal(await draft.inputValue(), 'Nous chantons dans la cour.')
    await shot('01-francais')
    assert.equal(await screen.inputValue(), 'Observation')
    await button('Ajouter à la narration')
    await page.waitForFunction(
      () =>
        document.querySelector('textarea[name=narrationTexte]')?.value ===
        'Nous chantons dans la cour.'
    )
    assert.equal(await voice.inputValue(), 'Nous chantons dans la cour.')
    await button('Importer un document')
    await load('physique.pptx')
    await select.selectOption('4')
    await button('Ajouter aux médias')
    await page.getByText(/Disponible dans Médias/).waitFor()
    await select.selectOption('3')
    assert.match(await draft.inputValue(), /30 \/ 3 = 10 m\/s/)
    await shot('02-physique')
    assert.equal(await screen.inputValue(), 'Observation')
    await button('Ajouter à l’écran')
    const expected = 'Observation\nRésolution : 30 / 3 = 10 m/s'
    await page.waitForFunction(
      (value) => document.querySelector('textarea[name=texteAffiche]')?.value === value,
      expected
    )
    assert.equal(await screen.inputValue(), expected)
    await button('Sauvegarder')
    await page.locator('.save-status.saved').waitFor()
    await button('Importer un document')
    await load('cours.pdf')
    await select.selectOption('1')
    assert.equal(await draft.inputValue(), 'La vitesse est constante.')
    await shot('03-pdf')
    await select.selectOption('2')
    assert.equal(await draft.inputValue(), '')
    assert.equal(await page.getByRole('button', { name: 'Ajouter à l’écran' }).isDisabled(), true)
    await button('Voir la page en image')
    await button('Ajouter aux médias')
    await page.getByText(/Disponible dans Médias/).waitFor()
    await button('Lire le texte de l’image en français')
    if (process.env.SCPT_TEST_OCR !== 'absent') {
      const text = page.getByLabel('Texte reconnu', { exact: true })
      await text.waitFor({ timeout: 55000 })
      assert.match(await text.inputValue(), /La vitesse est constante/)
      assert.equal(await draft.inputValue(), '')
      await text.scrollIntoViewIfNeeded()
      await shot('08-lecture')
      await button('Ajouter le texte reconnu à l’extrait')
      assert.match(await draft.inputValue(), /La vitesse est constante/)
    } else {
      await page.getByText(/Vérifiez Tesseract/).waitFor({ timeout: 55000 })
      await shot('08-sans-module')
    }
    if (process.env.SCPT_TEST_OCR !== 'absent') {
      await select.selectOption('3')
      await button('Voir la page en image')
      await button('Lire le texte de l’image en français')
      const low = page.getByLabel('Texte reconnu', { exact: true })
      await low
        .or(
          page
            .locator('.course-picture [role=status]')
            .filter({ hasText: /Aucun texte|impossible/i })
        )
        .waitFor({ timeout: 55000 })
      if (!(await low.isVisible())) throw Error(await page.locator('.course-picture').innerText())
      assert.match(await low.inputValue(), /Distance\s*=\s*30\s*m/)
      await low.scrollIntoViewIfNeeded()
      await shot('12-contraste')
    }
    await file.setInputFiles(join(fixtures, 'erreur.docx'))
    await page.getByText(/Document incomplet/).waitFor()
    await shot('04-erreur')
    await page.keyboard.press('Escape')
    assert.equal(await screen.inputValue(), expected)
    await page.locator('.save-status.saved').waitFor()
    await page
      .getByRole('button', { name: /Projets/ })
      .first()
      .click()
    await page.getByText('Cours interdisciplinaire', { exact: true }).waitFor()
    await page
      .getByRole('button', { name: /Ouvrir/ })
      .first()
      .click()
    await page.locator('.scene-list-panel .scene-item').first().click()
    assert.equal(await screen.inputValue(), expected)
    assert.equal(await voice.inputValue(), 'Nous chantons dans la cour.')
    await shot('05-reouverture')
    await page.getByText('Sources de la scène (2)', { exact: true }).click()
    await page.getByText('Extrait inchangé', { exact: false }).nth(1).waitFor()
    const history = page.locator('.source-history')
    assert.match(await history.innerText(), /francais.docx\s+Bloc Word 2 · Narration/)
    assert.match(await history.innerText(), /physique.pptx\s+Diapositive 4 · Écran/)
    const hashes = await history
      .locator('small')
      .evaluateAll((items) => items.map((item) => item.title))
    const { createHash } = require('node:crypto')
    for (const [i, filename] of ['francais.docx', 'physique.pptx'].entries()) {
      assert.equal(
        hashes[i],
        createHash('sha256')
          .update(require('node:fs').readFileSync(join(fixtures, filename)))
          .digest('hex')
      )
    }
    await history.scrollIntoViewIfNeeded()
    await shot('13-sources')
    await screen.fill('Texte corrigé')
    await page.getByText(/Extrait modifié ou déplacé/).waitFor()
    await screen.fill(expected)
    await page.getByText('Extrait inchangé', { exact: false }).nth(1).waitFor()
    await button('Agrandir les outils')
    await page.getByRole('tab', { name: 'Médias' }).click()
    const cards = page.locator('.media-card')
    await cards.nth(1).waitFor()
    assert.equal(await cards.count(), 2)
    assert.equal(await page.locator('.media-card .media-rights-badge.rights-inconnue').count(), 2)
    await shot('09-medias')
    await page.getByRole('tab', { name: 'Narration' }).click()
    const durations = []
    for (const id of ['fr_FR-kokoro-studio', 'fr_FR-kokoro-michael']) {
      await page.getByLabel('Voix de narration').selectOption(id)
      await button('Tester la voix sans créer de prise')
      const audio = page.getByLabel('Essai vocal')
      await audio.waitFor({ timeout: 90000 })
      await page.waitForFunction(
        () => document.querySelector('audio[aria-label="Essai vocal"]')?.readyState >= 2
      )
      durations.push(await audio.evaluate((el) => el.duration))
      await shot(id)
    }
    assert.ok(durations.every((d) => Number.isFinite(d) && d > 0.4))
    assert.notEqual(durations[0], durations[1])
    await page
      .getByText(/· 0 prise$/)
      .first()
      .waitFor()
    console.log('Deux essais sans prise', durations)
    assert.deepEqual(errors, [])
    console.log('PASS Electron • DOCX, PPTX, PDF, page sans texte, erreur, réouverture')
  } catch (e) {
    if (page) await page.screenshot({ path: join(proof, 'failure.png') }).catch(() => {})
    throw e
  } finally {
    if (app) await app.close()
    rmSync(root, { recursive: true, force: true })
  }
}
run().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
