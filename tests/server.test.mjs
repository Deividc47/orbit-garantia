import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createApp } from '../server.mjs'
import { answer } from '../src/answer.mjs'
import { profile } from '../src/profile.mjs'
import { indexFor } from '../src/documents.mjs'
test('un cliente por proceso', async (t) => {
  const input = { model: 'AC-12', date: '2026-01-15', method: 'literal', question: 'factura' }
  for (const name of ['norte', 'sur', 'este']) {
    const s = createApp(name).listen(0, '127.0.0.1')
    await once(s, 'listening')
    t.after(() => s.close())
    const origin = 'http://127.0.0.1:' + s.address().port
    const instance = await getInstance(origin)
    const post = (x = {}, o = origin) =>
      fetch(origin + '/api/consulta', {
        method: 'POST',
        headers: { 'X-Orbit-Instance': instance, origin: o, 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...input, ...x }),
      })
    assert.equal((await fetch(origin + '/data/N12V2.pdf')).status, 404)
    if (name === 'este') {
      assert.equal((await post()).status, 404)
      continue
    }
    assert.equal((await post({ company: 'sur' })).status, 400)
    assert.equal((await post({}, 'https://example.org')).status, 403)
    const result = await (await post()).json()
    assert.equal(result.docId, name === 'norte' ? 'N12V2' : 'S12V2')
    const miss = await (await post({ model: 'AC-999' })).json()
    assert.deepEqual(miss, { state: 'revision', reason: 'sin_politica' })
  }
  const fail = async () => {
    throw Error('fallo')
  }
  const p = profile('norte'),
    docs = indexFor('norte')
  assert.equal((await answer(p, docs, input, { read: fail })).result.reason, 'archivo')
  await assert.rejects(answer(p, docs, { ...input, method: 'hibrido' }, { vector: fail }))
})

test('un fallo del modelo no se convierte en revisión ni afecta a palabras', async (t) => {
  const server = createApp('norte', () => async () => {
    throw Error('sin pesos')
  }).listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => server.close())
  const origin = 'http://127.0.0.1:' + server.address().port
  const instance = await getInstance(origin)
  const post = (method, question = 'factura') =>
    fetch(origin + '/api/consulta', {
      method: 'POST',
      headers: { 'X-Orbit-Instance': instance, origin, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: 'AC-12', date: '2026-01-15', method, question }),
    })
  assert.equal((await post('hibrido')).status, 503)
  assert.equal((await post('literal')).status, 200)
  assert.equal((await post('literal', 'a'.repeat(5000))).status, 413)
  assert.deepEqual(await (await post('literal', '')).json(), { state: 'aclarar', reason: 'datos' })
  for (const path of ['/eval/key.json', '/data/index.json', '/src/model.mjs', '/private/profile.json']) {
    assert.equal((await fetch(origin + path)).status, 404)
  }
  assert.doesNotThrow(() =>
    createApp('este', () => {
      throw Error('sin acceso')
    }),
  )
})

async function getInstance(origin) {
  const html = await (await fetch(origin)).text()
  return html.match(/data-instance="([^"]+)"/)?.[1] ?? ''
}
test('un cambio de instalación invalida el formulario previo incluso en el mismo puerto', async (t) => {
  const first = createApp('norte').listen(0, '127.0.0.1')
  await once(first, 'listening')
  const port = first.address().port,
    origin = 'http://127.0.0.1:' + port
  const old = await getInstance(origin)
  await new Promise((resolve) => first.close(resolve))
  const second = createApp('sur').listen(port, '127.0.0.1')
  await once(second, 'listening')
  t.after(() => second.close())
  const post = (instance) =>
    fetch(origin + '/api/consulta', {
      method: 'POST',
      headers: { origin, 'Content-Type': 'application/json', 'X-Orbit-Instance': instance },
      body: JSON.stringify({ model: 'AC-12', date: '2026-03-19', method: 'literal', question: 'factura' }),
    })
  for (const stale of [old, '']) {
    const result = await post(stale)
    assert.equal(result.status, 409)
    assert.deepEqual(await result.json(), {})
  }
  assert.equal((await (await post(await getInstance(origin))).json()).docId, 'S12V2')
})
