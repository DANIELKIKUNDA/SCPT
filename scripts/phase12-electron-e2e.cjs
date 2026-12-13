/**
 * SCPT Phase 12 — real Electron end-to-end certification.
 *
 * Drives the built desktop application through Playwright's Electron transport.
 * The suite uses an isolated Electron userData directory so it never touches a
 * user's real SCPT catalogue, preferences, projects or recovery data.
 */
const { checkExampleScenes } = require('./check-example-scenes.cjs')
const { _electron: electron } = require('playwright-core')
const { mkdtempSync, rmSync } = require('node:fs')
const { tmpdir } = require('node:os')
const { dirname, join } = require('node:path')

const results = []
let screenshotWindow
const testRunId = Date.now()
const userDataDir = mkdtempSync(join(tmpdir(), 'scpt-phase12-e2e-'))

function record(name, pass, detail = '') {
  results.push({ name, pass, detail })
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`)
}

async function assertStep(name, fn) {
  try {
    const detail = await fn()
    record(name, true, typeof detail === 'string' ? detail : '')
  } catch (error) {
    record(name, false, error instanceof Error ? error.message : String(error))
  } finally {
    if (screenshotWindow && process.env.SCPT_E2E_SCREENSHOTS) {
      require('node:fs').mkdirSync(process.env.SCPT_E2E_SCREENSHOTS, { recursive: true })
      await screenshotWindow.screenshot({ path: join(process.env.SCPT_E2E_SCREENSHOTS, name + '.png') })
    }
  }
}

async function main() {
  const packagedExecutable = process.env.SCPT_E2E_EXECUTABLE
  const electronPath = packagedExecutable || require('electron')
  console.log(`[E2E] launching ${electronPath}`)
  const app = await electron.launch({
    executablePath: electronPath,
    chromiumSandbox: true,
    args: [
      ...(packagedExecutable ? [] : [process.cwd()]),
      `--user-data-dir=${userDataDir}`,
      '--disable-gpu',
      '--disable-software-rasterizer'
    ],
    cwd: packagedExecutable ? dirname(packagedExecutable) : process.cwd(),
    env: { ...process.env, ELECTRON_RUN_AS_NODE: undefined },
    timeout: 90_000
  })
  console.log('[E2E] Electron transport connected')
  const electronProcess = app.process()

  const consoleErrors = []
  const pageErrors = []
  const mainFatalErrors = []
  electronProcess.stderr?.on('data', (chunk) => {
    const text = chunk.toString()
    process.stderr.write(`[MAIN-ERR] ${text}`)
    if (/unhandled|uncaught|fatal/i.test(text)) mainFatalErrors.push(text.trim())
  })

  try {
    const window = await app.firstWindow({ timeout: 30_000 })
    screenshotWindow = window
    window.on('console', (msg) => { if (msg.type() === 'error') consoleErrors.push(msg.text()) })
    window.on('pageerror', (error) => pageErrors.push(String(error)))

    await assertStep('E2E_01_REAL_ELECTRON_LAUNCH', async () => {
      await window.getByRole('heading', { name: /Transformez vos idées/i }).waitFor({ timeout: 30_000 })
      const title = await window.title()
      if (title !== 'SCPT') throw new Error(`Titre inattendu: ${JSON.stringify(title)}`)
      return `title=${title}`
    })

    await assertStep('E2E_02_SECURITY_BOUNDARY', async () => {
      const security = await window.evaluate(() => ({
        process: typeof window.process,
        require: typeof window.require,
        electronAPI: typeof window.electronAPI
      }))
      if (security.process !== 'undefined' || security.require !== 'undefined' || security.electronAPI !== 'object') {
        throw new Error(JSON.stringify(security))
      }
      return JSON.stringify(security)
    })

    await assertStep('E2E_03_1366_768_NO_HORIZONTAL_OVERFLOW', async () => {
      await window.setViewportSize({ width: 1366, height: 768 })
      await window.waitForTimeout(250)
      const layout = await window.evaluate(() => ({
        width: window.innerWidth,
        height: window.innerHeight,
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth
      }))
      if (layout.width !== 1366 || layout.height !== 768 || layout.scrollWidth > layout.clientWidth + 1) {
        throw new Error(JSON.stringify(layout))
      }
      return JSON.stringify(layout)
    })

    if (process.env.SCPT_E2E_SCREENSHOTS) {
      const { mkdirSync } = require('node:fs')
      mkdirSync(process.env.SCPT_E2E_SCREENSHOTS, { recursive: true })
      await window.screenshot({ path: join(process.env.SCPT_E2E_SCREENSHOTS, 'accueil.png') })
    }

    await assertStep('AFFICHAGE_RETOUR_TAILLE_NORMALE', async () => {
      await app.evaluate(({ BrowserWindow }) => {
        const win = BrowserWindow.getAllWindows()[0]
        win.webContents.setZoomFactor(1.5)
        win.setFullScreen(true)
      })
      await window.getByRole('button', { name: 'Taille normale' }).click()
      const deadline = Date.now() + 5000
      let state
      do {
        state = await app.evaluate(({ BrowserWindow }) => {
          const win = BrowserWindow.getAllWindows()[0]
          return { fullscreen: win.isFullScreen(), zoom: win.webContents.getZoomFactor() }
        })
        if (!state.fullscreen && state.zoom === 1) break
        await window.waitForTimeout(100)
      } while (Date.now() < deadline)
      if (state.fullscreen || state.zoom !== 1) throw new Error(JSON.stringify(state))
      await window.setViewportSize({ width: 1366, height: 768 })
    })

    await assertStep('MENU_MES_PROJETS_DIRECT', async () => {
      await app.evaluate(({ Menu, BrowserWindow }) => {
        const item = Menu.getApplicationMenu().items.find(i => i.label === 'Fichier').submenu.items.find(i => i.label === 'Mes projets')
        item.click(item, BrowserWindow.getAllWindows()[0], {})
      })
      await window.getByRole('heading', { name: 'Mes projets' }).waitFor({ timeout: 10000 })
      await window.getByRole('searchbox').waitFor()
      if (await window.locator('.hero-panel').count()) throw new Error('Le catalogue est masqué par le panneau de bienvenue')
      if (process.env.SCPT_E2E_SCREENSHOTS) await window.screenshot({path:join(process.env.SCPT_E2E_SCREENSHOTS,'catalogue-vide.png')})
      await window.getByRole('button', { name: 'Accueil', exact: true }).click()
    })
    await assertStep('E2E_04_CREATE_AND_OPEN_PROJECT', async () => {
      await window.getByRole('button', { name: 'Nouveau projet' }).first().click()
      const title = `E2E Phase 12 ${testRunId}`
      const wizard = window.getByRole('dialog')
      await wizard.waitFor()
      if (process.env.SCPT_E2E_SCREENSHOTS) await window.screenshot({ path: join(process.env.SCPT_E2E_SCREENSHOTS, 'assistant-projet-etape-1.png') })
      await window.getByPlaceholder('Ex. Comprendre les logarithmes').fill(title)
      await window.getByPlaceholder('Cours, démonstration, publicité…').fill('démonstration')
      await window.getByRole('button', { name: 'Continuer' }).click()
      if (process.env.SCPT_E2E_SCREENSHOTS) await window.screenshot({ path: join(process.env.SCPT_E2E_SCREENSHOTS, 'assistant-projet-etape-2.png') })
      await window.getByPlaceholder('Quel résultat voulez-vous obtenir ?').fill('Valider le parcours Electron réel')
      await window.getByPlaceholder('Ex. Élèves de 4e secondaire').fill('Certification Phase 12')
      await window.getByRole('button', { name: /Créer et ouvrir/ }).click()
      await window.getByText(title, { exact: true }).waitFor({ timeout: 20_000 })
      await window.getByRole('region', { name: 'Liste des scènes' }).waitFor({ timeout: 20_000 })
      return title
    })

    await assertStep('E2E_05_CREATE_SCENE', async () => {
      await window.getByRole('button', { name: 'Nouvelle scène' }).click()
      await window.getByText('Scènes (1)', { exact: true }).waitFor({ timeout: 15_000 })
      await window.getByPlaceholder('Titre de la scène').waitFor({ timeout: 10_000 })
      return 'sceneCount=1'
    })

    const sceneTitle = `Scène certifiée ${testRunId}`
    await assertStep('E2E_06_EDIT_AND_SAVE_SCENE', async () => {
      const titleInput = window.getByPlaceholder('Titre de la scène')
      await titleInput.fill(sceneTitle)
      await window.getByPlaceholder('Texte visible à l’écran').fill('SCPT Phase 12 — contenu E2E persistant')
      await window.getByPlaceholder('Texte destiné à la narration').fill('Cette narration valide la sauvegarde réelle de la scène.')
      await window.getByRole('button', { name: /Sauvegarder/ }).click()
      await window.getByText('Sauvegardé', { exact: true }).waitFor({ timeout: 15_000 })
      return sceneTitle
    })

    await assertStep('CONVERSION_SCENE_SANS_PERTE', async () => {
      await window.getByPlaceholder('Texte visible à l’écran').fill('v=d/t')
      await window.getByRole('button', { name: /Sauvegarder/ }).click()
      await window.getByText('Sauvegardé', { exact: true }).waitFor()
      const before = await window.getByPlaceholder('Texte visible à l’écran').inputValue()
      await window.getByRole('combobox', { name: 'Type de scène', exact: true }).selectOption('formule')
      await window.getByLabel('Formule mathématique').waitFor()
      if (await window.getByLabel('Formule mathématique').inputValue() !== before) throw new Error('Contenu de la scène perdu')
      await window.getByRole('button', { name: /Sauvegarder/ }).click()
      await window.getByText('Sauvegardé', { exact: true }).waitFor()
    })
    await assertStep('E2E_07_PRODUCTION_TABS_AND_KEYBOARD', async () => {
      const narration = window.getByRole('tab', { name: 'Narration' })
      await narration.focus()
      await window.keyboard.press('ArrowRight')
      const subtitles = window.getByRole('tab', { name: 'Sous-titres' })
      if ((await subtitles.getAttribute('aria-selected')) !== 'true') throw new Error('ArrowRight did not select Sous-titres')
      await window.keyboard.press('End')
      const reliability = window.getByRole('tab', { name: 'Fiabilité' })
      if ((await reliability.getAttribute('aria-selected')) !== 'true') throw new Error('End did not select Fiabilité')
      await window.keyboard.press('Home')
      if ((await narration.getAttribute('aria-selected')) !== 'true') throw new Error('Home did not return to Narration')
      return 'ArrowRight/End/Home OK'
    })

    await assertStep('E2E_08_ALL_STUDIO_TOOLS_OPEN', async () => {
      const tabs = ['Narration', 'Sous-titres', 'Médias', 'Formats', 'Rendus', 'Export final', 'Fiabilité']
      for (const name of tabs) {
        const tab = window.getByRole('tab', { name })
        await tab.click()
        if ((await tab.getAttribute('aria-selected')) !== 'true') throw new Error(`${name} non sélectionné`)
        const panel = window.getByRole('tabpanel')
        await panel.waitFor({ state: 'visible', timeout: 10_000 })
      }
      return `${tabs.length}/7 outils ouverts`
    })

    await assertStep('IMPORT_IMAGE_VIA_NATIVE_SELECTION', async () => {
      // Automate only the OS picker. The click, preload, IPC, file copy, thumbnail
      // and SQLite record all use the running application.
      await app.evaluate(({ dialog }, path) => {
        const original = dialog.showOpenDialog
        dialog.showOpenDialog = async () => {
          dialog.showOpenDialog = original
          return { canceled: false, filePaths: [path] }
        }
      }, join(__dirname, '..', 'build', 'icon.png'))
      await window.getByRole('tab', { name: 'Médias' }).click()
      await window.getByTitle('Importer un média', { exact: true }).click()
      await window.getByText('icon.png', { exact: true }).waitFor()
    })

    if (process.env.SCPT_E2E_SCREENSHOTS) {
      await window.screenshot({ path: join(process.env.SCPT_E2E_SCREENSHOTS, 'editeur.png') })
    }

    await assertStep('E2E_09_CLOSE_REOPEN_PERSISTENCE', async () => {
      await window.getByRole('button', { name: /Projets/ }).first().click()
      await window.getByRole('heading', { name: 'Mes projets' }).waitFor({ timeout: 20_000 })
      if (await window.locator('.hero-panel').count()) throw new Error('Le catalogue affiche encore le panneau de bienvenue')
      await window.getByRole('searchbox').fill('E2E Phase 12 ' + testRunId)
      const projectCard = window.getByText(`E2E Phase 12 ${testRunId}`, { exact: true })
      await projectCard.waitFor({ timeout: 15_000 })
      if (process.env.SCPT_E2E_SCREENSHOTS) await window.screenshot({path:join(process.env.SCPT_E2E_SCREENSHOTS,'catalogue-projets.png')})
      const card = projectCard.locator('xpath=ancestor::li[contains(@class,"project-item")]')
      await card.getByRole('button', { name: /Ouvrir/ }).click()
      await window.getByPlaceholder('Titre de la scène').waitFor({ timeout: 20_000 })
      const persistedTitle = await window.getByPlaceholder('Titre de la scène').inputValue()
      if (persistedTitle !== sceneTitle) throw new Error(`Titre persistant inattendu: ${persistedTitle}`)
      if (await window.getByRole('combobox', { name: 'Type de scène', exact: true }).inputValue() !== 'formule') throw new Error('Type converti non persisté')
      if (await window.getByLabel('Formule mathématique').inputValue() !== 'v=d/t') throw new Error('Formule non persistée')
      return `persisted=${persistedTitle}`
    })

    await assertStep('E2E_10_CTRL_S_SHORTCUT', async () => {
      await window.getByPlaceholder('Titre de la scène').fill(`${sceneTitle} CtrlS`)
      await window.keyboard.press('Control+S')
      await window.getByText('Sauvegardé', { exact: true }).waitFor({ timeout: 15_000 })
      return 'Ctrl+S OK'
    })

    if (process.platform === 'win32' || process.env.SCPT_E2E_KOKORO === '1') {
      await assertStep('KOKORO_MINUTAGE_SCENE', async () => {
        await window.getByRole('tab', { name: 'Narration' }).click()
        await window.getByRole('button', { name: 'Agrandir les outils' }).click()
        try {
          await window.getByLabel('Voix de narration').selectOption('fr_FR-kokoro-siwis')
          await window.getByRole('button', { name: 'Reprendre le texte des scènes' }).click()
          await window.getByRole('button', { name: 'Générer avec minutage par scène' }).click()
          await window.getByText('Durées mesurées sur la voix générée').waitFor({ timeout: 180000 })
          await window.getByRole('button', { name: 'Adapter les durées des scènes' }).click()
          await window.getByText('Sauvegardé', { exact: true }).waitFor()
        } finally { await window.getByRole('button', { name: 'Afficher les scènes' }).click() }
      })
    }
    await assertStep('RC6_CONTRASTE_ET_ZOOM_SOUS_TITRES', async () => {
      await window.getByRole('tab', { name: 'Sous-titres' }).click()
      await window.getByRole('button', { name: 'Agrandir les outils' }).click()
      try {
        for (const theme of ['light', 'dark']) {
          await window.evaluate(theme => document.documentElement.dataset.theme = theme, theme)
          const contrast = await window.locator('.subtitle-add-card textarea').evaluate(el => {
            const parse = value => value.match(/[\d.]+/g).slice(0, 3).map(Number)
            const lum = values => values.map(v => v / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)
              .reduce((sum, v, i) => sum + v * [.2126, .7152, .0722][i], 0)
            const styles = getComputedStyle(el)
            const a = lum(parse(styles.color)), b = lum(parse(styles.backgroundColor))
            return (Math.max(a, b) + .05) / (Math.min(a, b) + .05)
          })
          if (!(contrast >= 4.5)) throw new Error(`Contraste des sous-titres ${theme}: ${contrast}`)
          if (process.env.SCPT_E2E_SCREENSHOTS) await window.screenshot({ path: join(process.env.SCPT_E2E_SCREENSHOTS, `sous-titres-${theme}.png`) })
        }
        await window.getByLabel('Zoom').selectOption('4')
        const scrollable = await window.locator('.subtitle-timeline-scroll').evaluate(el => el.scrollWidth > el.clientWidth)
        if (!scrollable) throw new Error('Zoom sous-titres sans défilement horizontal')
        await window.getByLabel('Zoom').selectOption('1')
        for (const theme of ['light', 'dark']) {
          await window.evaluate(theme => document.documentElement.dataset.theme = theme, theme)
          await window.getByRole('tab', { name: 'Formats' }).click()
          if (process.env.SCPT_E2E_SCREENSHOTS) await window.screenshot({ path: join(process.env.SCPT_E2E_SCREENSHOTS, `formats-rc6-${theme}.png`) })
          await window.getByRole('tab', { name: 'Rendus' }).click()
          if (process.env.SCPT_E2E_SCREENSHOTS) await window.screenshot({ path: join(process.env.SCPT_E2E_SCREENSHOTS, `rendus-rc6-${theme}.png`) })
        }
      } finally {
        await window.evaluate(() => document.documentElement.dataset.theme = 'system')
        await window.getByRole('button', { name: 'Afficher les scènes' }).click()
      }
      return 'Contraste texte >= 4.5 en clair/sombre, zoom avec défilement'
    })

    await assertStep('OUVERTURE_EXEMPLE_LOGARITHMES', async () => {
      await window.getByRole('button', { name: /Projets/ }).first().click()
      await window.getByRole('button', { name: 'Accueil', exact: true }).click()
      await window.getByRole('button', { name: 'Créer l’exemple « Les logarithmes »' }).click()
      await checkExampleScenes(window, 10)
      await window.setViewportSize({ width: 1024, height: 700 })
      await checkExampleScenes(window, 10)
      await window.setViewportSize({ width: 1366, height: 768 })
      await window.getByRole('region', { name: 'Liste des scènes' }).getByText('La courbe de f(x) = log₂(x)', { exact: true }).click()
      await window.getByRole('region', { name: 'Aperçu vidéo' }).waitFor()
      if (process.env.SCPT_E2E_SCREENSHOTS) {
        await window.screenshot({ path: join(process.env.SCPT_E2E_SCREENSHOTS, 'logarithmes.png') })
      }
    })

    await assertStep('OUTILS_ACCESSIBLES_PETIT_ECRAN', async () => {
      for (const [width, height] of [[1366, 650], [1024, 620]]) {
        await window.setViewportSize({ width, height })
        await window.getByRole('tab', { name: 'Narration' }).click()
        const controls = window.locator('.narration-player-controls')
        await controls.scrollIntoViewIfNeeded()
        const reachable = await controls.evaluate((el) => {
          const r = el.getBoundingClientRect()
          const list = document.querySelector('.narration-take-list')
          const workspace = document.querySelector('.editor-workspace')
          return r.top >= 0 && r.bottom <= innerHeight + 1 && getComputedStyle(list).display !== 'none' &&
            workspace.getBoundingClientRect().bottom <= innerHeight + 1
        })
        if (!reachable) throw new Error(`Commandes inaccessibles à ${width}×${height}`)
        await window.getByRole('button', { name: 'Agrandir les outils' }).click()
        await window.getByRole('button', { name: 'Suivant' }).click()
        if ((await window.getByRole('tab', { name: 'Sous-titres' }).getAttribute('aria-selected')) !== 'true') throw new Error('Assistant : navigation incorrecte')
        await window.getByRole('button', { name: 'Précédent' }).click()
        await window.getByRole('button', { name: 'Afficher les scènes' }).click()
      }
      await window.setViewportSize({ width: 1366, height: 768 })
      return '1366×650 et 1024×620, commandes et assistant accessibles'
    })

    if (process.platform === 'win32') {
      await assertStep('VOIX_LOCALES_GRAVE_CLAIRE_KOKORO', async () => {
        await window.getByRole('tab', { name: 'Narration' }).click()
        await window.getByRole('button', { name: 'Agrandir les outils' }).click()
        try {
        for (const [id, label] of [['fr_FR-mls-grave', 'Voix grave'], ['fr_FR-mls-claire', 'Voix claire'], ['fr_FR-kokoro-siwis', 'Kokoro']]) {
          await window.getByLabel('Voix de narration').selectOption(id)
          await window.getByLabel('Texte de narration').fill('Bonjour. Ceci est une narration pédagogique de contrôle de la voix française.')
          await window.getByRole('button', { name: 'Générer la voix' }).click()
          await window.getByRole('button', { name: 'Générer la voix' }).waitFor({ timeout: 120000 })
          const takeLabel = window.getByText(new RegExp(label + ' ·'))
          await takeLabel.waitFor({ timeout: 5000 })
          await takeLabel.click()
          await window.locator('.narration-take.selected').filter({ hasText: label + ' ·' }).waitFor()
          const listen = window.getByRole('button', { name: 'Écouter la narration' })
          await listen.scrollIntoViewIfNeeded()
          await window.waitForFunction(() => { const button = document.querySelector('button[aria-label="Écouter la narration"]'); return button && !button.disabled })
          await listen.click()
          await window.getByRole('button', { name: 'Mettre en pause' }).waitFor({ timeout: 4000 })
          await window.getByRole('button', { name: 'Mettre en pause' }).click()
          if (process.env.SCPT_E2E_SCREENSHOTS) await window.screenshot({ path: join(process.env.SCPT_E2E_SCREENSHOTS, 'voix-' + label + '.png') })
        }
        } finally { await window.getByRole('button', { name: 'Afficher les scènes' }).click() }
      })
    }

    await assertStep('RESTAURATION_EXEMPLE_APRES_MODIFICATION', async () => {
      const title = window.getByPlaceholder('Titre de la scène')
      const original = 'La courbe de f(x) = log₂(x)'
      // React Hook Form updates the field after the scene list selection.
      // Assert the exact known scene before editing and after reopening.
      async function expectTitle(value) {
        await window.waitForFunction(
          (expected) => document.querySelector('input[placeholder="Titre de la scène"]')?.value === expected,
          value, { timeout: 5000 }
        )
        if (await title.inputValue() !== value) throw new Error('Titre de scène inattendu')
      }
      await expectTitle(original)
      await window.getByRole('tab', { name: 'Fiabilité' }).click()
      const panel = window.getByRole('region', { name: 'Fiabilité et récupération' })
      await panel.getByRole('button', { name: 'Créer un point de récupération' }).click()
      const manual = panel.locator('.reliability-backup-row').filter({ hasText: 'Manuelle' })
      await manual.waitFor()
      await title.fill('Modification avant restauration')
      await expectTitle('Modification avant restauration')
      // Only automate the confirmation. The renderer must flush this pending
      // edit before the main process creates its real pre-restore snapshot.
      await window.evaluate(() => {
        const confirm = window.confirm
        window.confirm = (message) => {
          window.confirm = confirm
          return message.startsWith('Restaurer le point ')
        }
      })
      await manual.getByRole('button', { name: 'Restaurer' }).click()
      const example = window.locator('.project-item').filter({ hasText: 'Les logarithmes' })
      await example.getByRole('button', { name: /Ouvrir/ }).click({ timeout: 20000 })
      await checkExampleScenes(window, 10)
      await window.getByRole('region', { name: 'Liste des scènes' }).getByText(original, { exact: true }).click()
      await expectTitle(original)
      await window.getByRole('tab', { name: 'Fiabilité' }).click()
      await panel.getByText('Avant restauration', { exact: true }).waitFor()
    })

    await assertStep('E2E_11_RENDERER_AND_MAIN_NO_FATAL_ERRORS', async () => {
      if (consoleErrors.length || pageErrors.length || mainFatalErrors.length) {
        throw new Error(JSON.stringify({
          consoleErrors,
          pageErrors,
          mainFatalErrors
        }))
      }
      return '0 renderer/page/main fatal errors'
    })
  } finally {
    await app.close()
  }

  await new Promise((resolve) => setTimeout(resolve, 300))
  record('E2E_12_CLEAN_ELECTRON_CLOSE', electronProcess.exitCode === 0, `exitCode=${electronProcess.exitCode}`)

  const failed = results.filter((item) => !item.pass)
  console.log(`\nSCPT PHASE 12 ELECTRON E2E: ${results.length - failed.length}/${results.length} PASS`)
  if (failed.length) {
    console.log('Failed gates:', failed.map((item) => item.name).join(', '))
    process.exitCode = 1
  }
}

main()
  .catch((error) => {
    console.error('E2E FATAL', error)
    process.exitCode = 1
  })
  .finally(() => {
    try { rmSync(userDataDir, { recursive: true, force: true }) } catch { /* best effort */ }
  })
