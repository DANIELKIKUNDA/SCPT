import { createServer } from 'node:http'
import { HttpAiAdapter } from '../dist/phase15/http-adapter.mjs'
import { discoverLocalModels } from '../dist/phase15/local-discovery.mjs'

for (const fixture of [{ provider: 'local', port: 8080, model: 'stub' }, { provider: 'ollama', port: 11434, model: 'stub:1b' }]) {
  let requests = 0
  const server = createServer((req, res) => {
    requests++
    if (req.headers.authorization || req.headers['x-goog-api-key']) { res.writeHead(400); res.end(); return }
    if (req.method === 'GET' && req.url === '/v1/models') {
      res.writeHead(200, { 'content-type': 'application/json' })
      res.end(JSON.stringify({ data: [{ id: fixture.model }] }))
      return
    }
    let body = ''
    req.on('data', chunk => body += chunk)
    req.on('end', () => {
      try {
        const value = JSON.parse(body)
        if (req.method !== 'POST' || req.url !== '/v1/chat/completions' || value.messages[1].content !== 'Question de contrôle' || value.model !== fixture.model || value.max_tokens !== 256) {
          res.writeHead(400); res.end(); return
        }
        res.writeHead(200, { 'content-type': 'application/json' })
        res.end(JSON.stringify({ choices: [{ message: { content: '{"answer":"Boucle locale opérationnelle"}' } }] }))
      } catch { res.writeHead(400); res.end() }
    })
  })
  await new Promise((resolve, reject) => {
    server.once('error', reject)
    server.listen(fixture.port, '127.0.0.1', resolve)
  })
  try {
    const models = await discoverLocalModels(fetch, fixture.provider)
    if (models.models[0] !== fixture.model) throw new Error('Découverte inattendue')
    const result = await new HttpAiAdapter(fixture.provider, () => 'key-must-not-leave').generate({ provider: fixture.provider, model: fixture.model, prompt: 'Question de contrôle' }, new AbortController().signal)
    if (result.answer !== 'Boucle locale opérationnelle' || requests !== 2) throw new Error('Résultat inattendu')
    console.log('PASS: ' + fixture.provider + ' HTTP localhost, 2 appels, serveur synthétique, aucune IA réelle')
  } finally { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)) }
}
