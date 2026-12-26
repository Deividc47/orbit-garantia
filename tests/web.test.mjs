import assert from 'node:assert/strict'
import { copyFile, mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test, { after } from 'node:test'
import { pathToFileURL } from 'node:url'
import { prepare } from '../web/prepare.mjs'

const out = await mkdtemp(join(tmpdir(), 'garantia-web-'))
after(() => rm(out, { recursive: true, force: true }))
await prepare(out)
await copyFile('web/tool.mjs', join(out, 'tool.mjs'))
const { lookup } = await import(pathToFileURL(join(out, 'tool.mjs')))
const proof = { company: 'norte', model: 'AC-12', date: '2026-01-15', question: 'What proof of purchase do I need?' }
const ask = (data) => lookup({ ...proof, ...data })

test('misma pregunta, distinta página y evidencia según fecha y empresa', async () => {
  for (const [data, docId, page, quote] of [
    [{ date: '2025-12-31' }, 'N12V1', 4, 'Presente el recibo original.'],
    [{ date: '2026-01-01' }, 'N12V2', 2, 'Presente la factura de compra y el número de serie.'],
    [{ company: 'sur' }, 'S12V2', 2, 'Presente la factura y la ficha de entrega.'],
    [{ question: 'Where do I take the unit?' }, 'N12V2', 3, 'Lleve el equipo al centro N12V2.'],
    [{ question: 'Where should I drop off the unit?' }, 'N12V2', 3, 'Lleve el equipo al centro N12V2.'],
    [{ date: '2025-01-01', question: '¿Qué imagen debo enviar?' }, 'N12V1', 2, 'Adjunte una foto de la etiqueta N12V1.'],
    [{ question: 'Which photo should I attach?' }, 'N12V2', 4, 'Adjunte una foto de la etiqueta N12V2.'],
  ]) {
    const r = await ask(data)
    assert.deepEqual([r.docId, r.page, r.quote], [docId, page, quote])
    assert.equal(r.href, './' + docId + '.pdf#page=' + page)
    assert.deepEqual(await readFile(join(out, docId + '.pdf')), await readFile('data/' + docId + '.pdf'))
  }
})

test('ningún PDF ni cita ante conflicto, ambigüedad, falta de datos o falta de respaldo', async () => {
  for (const [data, reason] of [
    [{ company: 'sur', model: 'AC-18' }, 'conflicto'],
    [{ date: '2026-02-29' }, 'datos'],
    [{ model: 'AC-120' }, 'sin_politica'],
    [{ question: 'What receipt and photo do I need?' }, 'sin_respaldo'],
    [{ question: 'Can I get a refund with my receipt?' }, 'sin_respaldo'],
    [{ question: '¿Dónde envío mi foto?' }, 'sin_respaldo'],
    [{ question: '¿La factura cubre los daños?' }, 'sin_respaldo'],
  ]) {
    const r = await ask(data)
    assert.equal(r.reason, reason, JSON.stringify(data))
    assert.equal(r.quote, undefined)
    assert.equal(r.href, undefined)
  }
})

test('cada cita web concuerda con la clave independiente de las 40 consultas', async () => {
  const key = JSON.parse(await readFile('eval/key.json'))
  for (const { id, profile, ...input } of JSON.parse(await readFile('eval/questions.json'))) {
    const r = await lookup({ company: profile, ...input })
    if (r.state === 'cita') {
      const { docId, version, page, quote } = r
      assert.deepEqual({ docId, version, page, quote }, key[id], id)
    } else if (!key[id].docId) assert.equal(r.reason, key[id].reason, id)
    if (id === 'G04') assert.equal(r.state, 'cita')
  }
})
