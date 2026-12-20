import { randomUUID } from 'node:crypto'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { profile } from './src/profile.mjs'
import { indexFor } from './src/documents.mjs'
import { choose } from './src/policy.mjs'
import { encoder } from './src/model.mjs'
import { answer } from './src/answer.mjs'
const files = new Map([
  ['/', 'public/index.html'],
  ['/app.mjs', 'public/app.mjs'],
  ['/style.css', 'public/style.css'],
])
for (const file of ['pdf.min.mjs', 'pdf.worker.min.mjs'])
  files.set('/' + file, 'node_modules/pdfjs-dist/legacy/build/' + file)
export function createApp(name, makeEncoder = encoder) {
  const p = profile(name)
  const instance = randomUUID()
  const docs = p.enabled ? indexFor(p.company) : []
  const vector = p.enabled ? makeEncoder() : null
  return createServer(async (req, res) => {
    const host = '127.0.0.1:' + req.socket.localPort
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'",
    )
    const send = (status, body = {}) =>
      res.writeHead(status, { 'Content-Type': 'application/json' }).end(JSON.stringify(body))
    if (!p.enabled) return send(404)
    if (req.headers.host !== host) return send(403)
    if (req.method === 'GET' && files.has(req.url)) {
      try {
        let bytes = await readFile(files.get(req.url))
        if (req.url === '/')
          bytes = bytes.toString().replace('PERFIL_ACTIVO', p.company).replace('INSTANCIA_ACTIVA', instance)
        const type = req.url === '/' ? 'text/html' : req.url.endsWith('.css') ? 'text/css' : 'text/javascript'
        return res.writeHead(200, { 'Content-Type': type + '; charset=utf-8' }).end(bytes)
      } catch {
        return send(404)
      }
    }
    if (req.method !== 'POST' || req.url !== '/api/consulta') return send(404)
    if (req.headers.origin !== 'http://' + host) return send(403)
    if (req.headers['content-type'] !== 'application/json') return send(415)
    if (req.headers['x-orbit-instance'] !== instance) return send(409)
    let input
    try {
      const chunks = []
      let size = 0
      for await (const chunk of req) {
        size += chunk.length
        if (size > 4096) return send(413)
        chunks.push(chunk)
      }
      input = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks)))
      choose(p, docs, input)
    } catch {
      return send(400)
    }
    try {
      return send(200, (await answer(p, docs, input, { vector })).result)
    } catch {
      return send(503)
    }
  })
}
if (import.meta.url === pathToFileURL(process.argv[1]).href)
  createApp(process.argv[2]).listen(4321, '127.0.0.1', () => console.log('http://127.0.0.1:4321'))
