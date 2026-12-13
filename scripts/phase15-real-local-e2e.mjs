// Run exclusively with an isolated Ollama instance prepared by the CI workflow.
// No external API keys, private prompts, or model files on the user's machine.
import { installVerifiedOllamaModel } from '../dist/phase15/ollama-install.mjs'
import { discoverLocalModels } from '../dist/phase15/local-discovery.mjs'
import { HttpAiAdapter } from '../dist/phase15/http-adapter.mjs'
import { listLoadedOllamaModels, releaseOllamaModel } from '../dist/phase15/ollama-lifecycle.mjs'
import assert from 'node:assert/strict'
const model = 'qwen2.5:0.5b'
const digest = process.env.SCPT_OLLAMA_MANIFEST_SHA256
if (!/^[a-f0-9]{64}$/.test(digest ?? '')) throw new Error('Empreinte source non fournie')
const installed = await installVerifiedOllamaModel({model,digest},new AbortController().signal)
assert.equal(installed.digest,digest)
assert.ok((await discoverLocalModels(fetch,'ollama')).models.includes(model),'modèle absent')
const start = performance.now()
try {
  const response = await new HttpAiAdapter('ollama', () => undefined).generate({
    provider:'ollama', model, profile:'eco', prompt:'Donne une seule phrase simple définissant la vitesse. Retourne uniquement un JSON avec answer.'
  },new AbortController().signal)
  assert.equal(typeof response.answer,'string')
  assert.ok(response.answer.trim())
  console.log('PASS inférence réelle Ollama : JSON valide, durée '+Math.round(performance.now()-start)+' ms (pas une validation scientifique ou de qualité pédagogique)')
  if (response.usage) console.log('Usage déclaré par le moteur : '+JSON.stringify(response.usage))
} finally {
  const loaded = await listLoadedOllamaModels()
  if (loaded.some(item=>item.name===model)) {
    await releaseOllamaModel(model)
    console.log('PASS déchargement vérifié')
  } else console.log('Le modèle est déjà déchargé ; déchargement explicite non exécuté')
}
