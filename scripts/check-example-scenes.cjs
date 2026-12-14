// The compact toolbar hides its secondary counter below 1100 px.
// The list always shows the count and contains one row per persisted scene.
async function checkExampleScenes(page, expected) {
  const list = page.getByRole('region', { name: 'Liste des scènes' })
  await list.getByText(`Scènes (${expected})`, { exact: true }).waitFor({ timeout: 30_000 })
  const actual = await list.locator('.scene-item').count()
  if (actual !== expected) throw new Error(`Liste incomplète : ${actual}/${expected} scènes`)
  if (await page.evaluate(() => window.innerWidth > 1100)) {
    await page.getByRole('banner').getByText(`${expected} scènes`, { exact: true }).waitFor()
  }
}

module.exports = { checkExampleScenes }
