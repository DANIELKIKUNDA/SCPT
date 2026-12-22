/* Robot de contrôle : ouvre chaque fenêtre, active chaque commande sans risque et relève les défauts visibles.
   Usage : node scripts/robot-parcours.cjs [dossier du rapport]. SCPT_EXE désigne une application déjà installée. */
const { _electron: electron } = require('playwright-core')
const fs = require('node:fs'), os = require('node:os'), path = require('node:path')
const root = path.resolve(__dirname, '..'), report = path.resolve(process.argv[2] || path.join(root, 'out', 'robot'))
const sizes = (process.env.ROBOT_TAILLES || '1366x768,1024x620,1920x1000').split(',').map(s => s.split('x').map(Number))
// Ces commandes sont contrôlées à l’écran, mais pas activées : elles détruisent, quittent ou lancent un long calcul.
const AVOID = /supprimer|retirer|fermer|archiver|restaurer|quitter|retour|^générer|exporter|lancer|démarrer|rendu|installer|télécharger|réinitialiser|réduire|annuler|remplacer|enregistrer$/iu
const findings = new Map(), counts = { ecrans: 0, commandes: 0 }

function audit() {
  const out = [], add = (type, el, detail = '') => out.push({ type, what: ((el.getAttribute?.('aria-label') || el.textContent || el.className || el.tagName) + '').trim().replace(/\s+/g, ' ').slice(0, 70), tag: el.tagName.toLowerCase() + (typeof el.className === 'string' && el.className ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : ''), detail })
  const open = [...document.querySelectorAll('dialog[open]')], scope = open.at(-1) || document.body
  const seen = el => { const r = el.getBoundingClientRect(), s = getComputedStyle(el); return r.width > 1 && r.height > 1 && s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity > .05 && el.checkVisibility?.({ checkOpacity: true }) !== false }
  if (document.documentElement.scrollWidth > innerWidth + 1) add('débordement horizontal', document.documentElement, document.documentElement.scrollWidth - innerWidth + ' px')
  const color = v => { const m = /rgba?\(([\d.]+)[, ]+([\d.]+)[, ]+([\d.]+)(?:[,/ ]+([\d.]+))?/.exec(v); return m ? [+m[1], +m[2], +m[3], m[4] === undefined ? 1 : +m[4]] : null }
  const lum = c => { const f = c.slice(0, 3).map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * f[0] + .7152 * f[1] + .0722 * f[2] }
  const behind = el => { const layers = []; for (let e = el; e; e = e.parentElement) { const s = getComputedStyle(e); if (s.backgroundImage !== 'none') return null; const c = color(s.backgroundColor); if (c && c[3] > 0) { layers.push(c); if (c[3] === 1) break } } let b = [255, 255, 255]; if (!layers.length || layers.at(-1)[3] < 1) return null; for (const l of layers.reverse()) b = b.map((v, i) => l[i] * l[3] + v * (1 - l[3])); return b }
  const reach = el => { for (let e = el.parentElement; e; e = e.parentElement) { const s = getComputedStyle(e); if (/(auto|scroll)/.test(s.overflowY + s.overflowX) && (e.scrollHeight > e.clientHeight || e.scrollWidth > e.clientWidth)) return true } return document.documentElement.scrollHeight > innerHeight + 1 }
  for (const el of scope.querySelectorAll('*')) {
    if (el.closest('svg') && el.tagName !== 'svg' || !seen(el)) continue
    const own = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()), s = getComputedStyle(el), r = el.getBoundingClientRect()
    const control = el.matches('button,a[href],input:not([type=hidden]),select,textarea,summary,[role=button],[role=tab]')
    if (own && /\b(undefined|NaN|null|\[object)\b/.test([...el.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join(''))) add('valeur technique affichée', el)
    if (control) {
      const label = el.getAttribute('aria-label') || el.getAttribute('title') || (el.labels && [...el.labels].map(l => l.textContent).join('')) || (el.getAttribute('aria-labelledby') || '').split(' ').map(i => document.getElementById(i)?.textContent || '').join('') || (el.matches('input,select,textarea') ? '' : el.textContent)
      if (!label.trim() && !el.closest('.monaco-editor')) add('commande sans nom', el)
      if ((r.right > innerWidth + 1 || r.bottom > innerHeight + 1 || r.left < -1 || r.top < -1) && !reach(el)) add('commande hors de l’écran', el, [r.left, r.top, r.right, r.bottom].map(Math.round).join(' '))
      const x = r.left + r.width / 2, y = r.top + r.height / 2
      if (x > 0 && y > 0 && x < innerWidth && y < innerHeight && !el.disabled) { const top = document.elementFromPoint(x, y); let cut = false; for (let e = el.parentElement; e; e = e.parentElement) { const b = e.getBoundingClientRect(), o = getComputedStyle(e); if (/(auto|scroll|hidden|clip)/.test(o.overflowY + o.overflowX) && (y < b.top || y > b.bottom || x < b.left || x > b.right)) { cut = true; break } } if (!cut && top && !el.contains(top) && !top.contains(el) && !(el.labels && [...el.labels].some(l => l.contains(top)))) add('commande recouverte', el, 'par ' + top.tagName.toLowerCase() + '.' + String(top.className).slice(0, 40)) }
      if (el.matches('button') && (r.height < 20 || r.width < 20)) add('commande trop petite', el, Math.round(r.width) + ' × ' + Math.round(r.height))
    }
    if (own && !el.closest('.monaco-editor')) {
      if (/(hidden|clip)/.test(s.overflowX) && el.scrollWidth > el.clientWidth + 2 && !el.title && !el.closest('[title]')) add('texte coupé', el, el.scrollWidth - el.clientWidth + ' px')
      if (/(hidden|clip)/.test(s.overflowY) && el.scrollHeight > el.clientHeight + 4 && s.webkitLineClamp === 'none') add('texte coupé en hauteur', el, el.scrollHeight - el.clientHeight + ' px')
      if (parseFloat(s.fontSize) < 10) add('texte trop petit', el, s.fontSize)
      let faded = 1; for (let e = el; e; e = e.parentElement) faded *= +getComputedStyle(e).opacity
      const c = color(s.color), b = behind(el)
      if (c && b && !el.closest(':disabled,[aria-disabled=true]') && el.tagName !== 'OPTION') { const f = c.slice(0, 3).map((v, i) => v * c[3] * faded + b[i] * (1 - c[3] * faded)), l = [lum(f), lum(b)].sort((x, y) => y - x), k = (l[0] + .05) / (l[1] + .05), big = parseFloat(s.fontSize) >= 24 || parseFloat(s.fontSize) >= 18.5 && +s.fontWeight >= 700; if (k < (big ? 3 : 4.5)) add('contraste faible', el, k.toFixed(1)) }
    }
    if (el.tagName === 'IMG' && el.complete && !el.naturalWidth) add('image cassée', el)
  }
  return out
}

async function main() {
  fs.rmSync(report, { recursive: true, force: true }); fs.mkdirSync(report, { recursive: true })
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'scpt-robot-')), exe = process.env.SCPT_EXE
  const app = await electron.launch({ executablePath: exe || path.join(root, 'node_modules/electron/dist', process.platform === 'win32' ? 'electron.exe' : 'electron'), args: [...(process.platform === 'linux' ? ['--no-sandbox'] : []), '--user-data-dir=' + path.join(home, 'data'), ...(exe ? [] : [root])], cwd: root, env: { ...process.env, ...(process.platform === 'linux' ? { HOME: home, XDG_CONFIG_HOME: home } : {}) } })
  const page = await app.firstWindow(); page.setDefaultTimeout(6000)
  let where = 'démarrage', size = ''
  const note = (type, what, detail = '', tag = '') => { const key = type + '|' + what + '|' + tag; const old = findings.get(key); if (old) { if (!old.tailles.includes(size)) old.tailles.push(size); return false } findings.set(key, { type, element: what, balise: tag, detail, ecran: where, tailles: [size] }); return true }
  page.on('pageerror', e => note('erreur de programme', e.message.slice(0, 200)))
  page.on('console', m => { if (m.type() === 'error') note('erreur signalée', m.text().slice(0, 200)) })
  page.on('dialog', d => void d.dismiss().catch(() => undefined))
  // Aucun fichier ouvert, aucun envoi : les boîtes système répondent « Annuler » et Internet est simulé.
  await app.evaluate(({ dialog, shell }) => {
    dialog.showOpenDialog = async () => ({ canceled: true, filePaths: [] }); dialog.showSaveDialog = async () => ({ canceled: true, filePath: '' }); dialog.showMessageBox = async () => ({ response: 0, checkboxChecked: false })
    shell.openPath = async () => ''; shell.openExternal = async () => undefined; shell.showItemInFolder = () => undefined
    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAIAAAACUFjqAAAAEklEQVR4nGP4z8CAB+GTG8HSALfKY52fTcuYAAAAAElFTkSuQmCC', 'base64')
    globalThis.fetch = async url => String(url).includes('commons.wikimedia.org') ? new Response(JSON.stringify({ query: { pages: Object.fromEntries(Array.from({ length: 5 }, (_, i) => [i + 1, { pageid: i + 1, index: i, title: 'File:Microscope optique du laboratoire de biologie ' + i + '.png', imageinfo: [{ thumburl: 'https://upload.wikimedia.org/x' + i + '.png', descriptionurl: 'https://commons.wikimedia.org/wiki/File:X.png', mime: 'image/png', width: 900, height: 700, extmetadata: { LicenseShortName: { value: i % 2 ? 'CC BY-SA 4.0' : 'CC0' }, Artist: { value: 'Auteur ' + i } } }] }])) } })) : String(url).includes('upload.wikimedia.org') ? new Response(png) : Promise.reject(Error('réseau simulé'))
  })
  const calm = async (ms = 160) => { await page.waitForTimeout(ms) }
  async function look(name) {
    where = name; counts.ecrans++
    let fresh = 0
    for (const f of await page.evaluate(audit)) if (note(f.type, f.what, f.detail, f.tag)) fresh++
    if (fresh) await page.screenshot({ path: path.join(report, String(counts.ecrans).padStart(4, '0') + '-' + size + '-' + name.replace(/[^\p{L}\p{N}]+/gu, '-').slice(0, 60) + '.png') }).catch(() => undefined)
  }
  const depth = () => page.locator('dialog[open]').count()
  async function closeTo(n) { for (let i = 0; i < 5 && await depth() > n; i++) { await page.keyboard.press('Escape'); await calm(120); if (await depth() > n) await page.locator('dialog[open]').last().getByRole('button', { name: /fermer/iu }).first().click({ timeout: 1500 }).catch(() => undefined) } }
  async function commands() {
    return page.evaluate(() => { const scope = [...document.querySelectorAll('dialog[open]')].at(-1) || document.querySelector('[data-robot-zone]') || document.body; document.querySelectorAll('[data-robot]').forEach(e => e.removeAttribute('data-robot')); return [...scope.querySelectorAll('button,summary,select,[role=tab],input[type=checkbox],input[type=range]')].filter(e => !e.disabled && e.checkVisibility() && !e.closest('.monaco-editor')).map((e, i) => { e.dataset.robot = i; return { i, kind: e.tagName === 'INPUT' ? e.type : e.tagName.toLowerCase(), name: (e.getAttribute('aria-label') || e.textContent || e.title || '').trim().replace(/\s+/g, ' ').slice(0, 60) } }) })
  }
  /** Active chaque commande une fois. Une fenêtre ouverte par une commande est explorée à son tour. */
  async function explore(name, level = 0, limit = 60) {
    await look(name)
    const base = await depth(), done = new Set()
    for (let turn = 0; turn < limit; turn++) {
      const next = (await commands()).find(c => !done.has(c.kind + c.name) && !AVOID.test(c.name))
      if (!next) break
      done.add(next.kind + next.name); counts.commandes++
      const target = page.locator(`[data-robot="${next.i}"]`)
      try {
        if (next.kind === 'select') { const n = await target.locator('option').count(); for (const k of [n - 1, 0]) await target.selectOption({ index: k }, { timeout: 1500 }).catch(() => undefined) }
        else if (next.kind === 'range') { await target.press('End', { timeout: 1500 }); await target.press('Home', { timeout: 1500 }) }
        else await target.click({ timeout: 2500 })
      } catch (e) { where = name; note('commande inactive', next.name || next.kind, String(e.message).split('\n')[0].slice(0, 120)); await closeTo(base); continue }
      await calm()
      if (await depth() > base) { const title = await page.locator('dialog[open]').last().getAttribute('aria-label') || next.name; if (level < 2) await explore(name + ' › ' + title, level + 1, 45); else await look(name + ' › ' + title); await closeTo(base) }
      else if (await depth() < base) return
      else await look(name + ' › ' + next.name)
    }
  }
  const press = name => page.getByRole('button', { name, exact: true }).first().click()

  await page.locator('#demo').waitFor({ timeout: 40000 })
  const id = await page.evaluate(async () => {
    const api = window.electronAPI, ok = r => { if (!r.ok) throw Error(JSON.stringify(r)); return r.data }
    const p = ok(await api.projectsCreate({ titre: 'Physique et mathématiques : cours complet de démonstration', type: 'Cours', objectif: 'Contrôler toutes les fenêtres', publicCible: '4e scientifique', langueSource: 'fr' }))
    ok(await api.projectsOpen(p.id))
    const scene = s => api.scenesCreate({ projetId: p.id, type: 'texte', dureeMs: 6000, narrationTexte: 'Observons cet exemple.', ...s }).then(ok)
    await scene({ titre: 'Un titre volontairement très long pour vérifier que rien ne déborde dans la liste des scènes', texteAffiche: 'log₂(32) = 5\nlog₃(81) = 4' })
    await scene({ type: 'formule', titre: 'Définition', texteAffiche: '\\log_a(b) = c \\iff a^c = b' })
    await scene({ type: 'diagramme', titre: 'Résultats', texteAffiche: 'Lundi: 72\nMardi: 85' })
    await scene({ type: 'image', titre: 'Image à choisir', texteAffiche: 'Légende' })
    await scene({ type: 'code', titre: 'Programme', texteAffiche: 'int x = 2;' })
    await scene({ titre: 'Droite', dureeMs: 15000, texteAffiche: 'SCPT-LAB/1 ' + JSON.stringify({ id: 10, a: 2, b: 1, seconds: 15, code: '', focus: true }) })
    await scene({ titre: 'Mitose', dureeMs: 20000, texteAffiche: 'SCPT-VISUEL/1 ' + JSON.stringify({ kind: 'cellule', source: 'Mitose : 2n = 4' }) })
    ok(await api.projectsClose(p.id)); return p.id
  })
  const only = process.env.ROBOT_ZONE
  for (const [w, h] of sizes) {
    size = w + 'x' + h
    await page.setViewportSize({ width: w, height: h })
    const home2 = async () => { await page.reload(); await page.locator('#demo').waitFor({ timeout: 30000 }); await page.keyboard.press('Escape'); await calm(500) }
    await home2()
    const names = (await commands()).filter(c => !AVOID.test(c.name)).map(c => c.name)
    await look('Accueil')
    for (const name of only ? [] : [...new Set(names)]) {
      if (!name) continue
      await home2()
      const c = (await commands()).find(x => x.name === name)
      if (!c) continue
      counts.commandes++
      await page.locator(`[data-robot="${c.i}"]`).click({ timeout: 2500 }).catch(e => { where = 'Accueil'; note('commande inactive', name, String(e.message).split('\n')[0].slice(0, 120)) })
      await calm(450)
      if (await depth()) await explore('Accueil › ' + name, 1, 40); else await look('Accueil › ' + name)
    }
    const editor = async () => {
      await home2(); await press('Mes projets'); await calm(300)
      const card = page.locator('.project-item', { hasText: 'cours complet de démonstration' }).first()
      await card.getByRole('button', { name: /^Ouvrir/u }).click()
      await page.locator('.scene-list').waitFor().catch(async e => { await page.screenshot({ path: path.join(report, 'interruption.png') }); throw e }); await calm(700)
    }
    await editor(); await look('Éditeur')
    for (const zone of ['.editor-left', '.editor-right', '.editor-center', '.editor-header']) {
      if (!await page.locator(zone).count()) continue
      for (const scene of zone === '.editor-right' ? [0, 1, 2, 3, 4, 5, 6] : [0]) {
        await editor()
        await page.locator('.scene-list > *').nth(scene).click().catch(() => undefined); await calm(500)
        await page.evaluate(z => { document.querySelectorAll('[data-robot-zone]').forEach(e => e.removeAttribute('data-robot-zone')); document.querySelector(z).setAttribute('data-robot-zone', '1') }, zone)
        await explore('Éditeur ' + zone.slice(8) + (zone === '.editor-right' ? ' scène ' + (scene + 1) : ''), 0, 40)
        await closeTo(0)
      }
    }
    for (const tab of ['narration', 'subtitles', 'media', 'declinaisons', 'rendering', 'final-export', 'reliability']) {
      await editor(); await page.locator('#tab-' + tab).click(); await calm(400)
      await page.evaluate(t => { const p = document.getElementById(document.getElementById('tab-' + t).getAttribute('aria-controls')) || document.querySelector('.editor-bottom'); p?.setAttribute('data-robot-zone', '1') }, tab)
      await explore('Outil ' + tab, 0, 40); await closeTo(0)
    }
    console.log(size, 'écrans', counts.ecrans, 'commandes', counts.commandes, 'défauts', findings.size)
  }
  await app.close().catch(() => undefined)
  fs.rmSync(home, { recursive: true, force: true, maxRetries: 5 })
  const list = [...findings.values()].sort((a, b) => a.type.localeCompare(b.type, 'fr'))
  fs.writeFileSync(path.join(report, 'rapport.json'), JSON.stringify({ projet: id, ...counts, defauts: list }, null, 1))
  console.log(`ROBOT : ${counts.ecrans} écrans, ${counts.commandes} commandes, ${list.length} défauts distincts`)
  for (const f of list) console.log(`- ${f.type} | ${f.element} | ${f.balise} | ${f.detail} | ${f.ecran} | ${f.tailles.join(' ')}`)
  if (list.length && process.env.ROBOT_STRICT === '1') process.exitCode = 1
}
process.on('unhandledRejection', () => undefined)
main().catch(e => { console.error('ROBOT INTERROMPU :', e.stack.slice(0, 900)); process.exit(2) })
