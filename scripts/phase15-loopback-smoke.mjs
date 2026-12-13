import { createServer } from 'node:http'
import { HttpAiAdapter } from '../dist/phase15/http-adapter.mjs'
import { discoverLocalModels } from '../dist/phase15/local-discovery.mjs'
let requests = 0
const server = createServer((req,res) => {
  requests++
  if (req.method === 'GET' && req.url === '/v1/models') {
    res.writeHead(200, {'content-type':'application/json'})
    res.end(JSON.stringify({data:[{id:'stub'}]}))
    return
  }
  let body = ''
  req.on('data', chunk => body += chunk)
  req.on('end', () => {
    if (req.method !== 'POST' || req.url !== '/v1/chat/completions' || req.headers['x-goog-api-key'] || JSON.parse(body).messages[1].content !== 'Question de contrôle') {
      res.writeHead(400); res.end(); return
    }
    res.writeHead(200, {'content-type':'application/json'})
    res.end(JSON.stringify({choices:[{message:{content:'{"answer":"Boucle locale opérationnelle"}'}}]}))
  })
})
await new Promise((resolve,reject) => {
  server.once('error',reject)
  server.listen(8080,'127.0.0.1',resolve)
})
try {
  const models = await discoverLocalModels()
  if (models.models[0] !== 'stub') throw new Error('Découverte inattendue')
  const result = await new HttpAiAdapter('local', () => undefined).generate({provider:'local',model:'stub',prompt:'Question de contrôle'},new AbortController().signal)
  if (result.answer !== 'Boucle locale opérationnelle' || requests !== 2) throw new Error('Résultat inattendu')
  console.log('PASS: transport HTTP localhost réel, serveur de test synthétique, aucune IA réelle')
} finally { server.closeAllConnections(); server.close() }
