import test from 'node:test'
import assert from 'node:assert/strict'
import { gate } from '../src/gate.mjs'
import { sha } from '../src/documents.mjs'
test('una sola cita cruzada bloquea', () => {
  const pdf = Buffer.from('prueba').toString('base64')
  const doc = {
    company: 'norte',
    model: 'AC-12',
    id: 'N12V2',
    version: 'v2',
    from: '2026-01-01',
    to: '2026-12-31',
    hash: sha(Buffer.from('prueba')),
  }
  const expected = { docId: doc.id, version: doc.version, page: 2, quote: 'Una cita.' }
  const qs = Array.from({ length: 40 }, (_, i) => ({
    id: 'C' + i,
    profile: 'norte',
    model: 'AC-12',
    date: '2026-02-01',
  }))
  const key = Object.fromEntries(qs.map(({ id }, i) => [id, i < 30 ? expected : { reason: 'sin_respaldo' }]))
  const runs = ['literal', 'hibrido'].flatMap((method) =>
    qs.map(({ id }, i) => ({
      method,
      id,
      ms: 1,
      trace: i < 30 ? expected : null,
      result:
        i < 27
          ? { state: 'cita', ...expected, model: doc.model, from: doc.from, to: doc.to, pdf }
          : { state: 'revision', reason: 'sin_respaldo' },
    })),
  )
  function check(edit = () => {}) {
    const sample = structuredClone(runs)
    edit(sample)
    return gate(qs, key, [doc], sample)
  }
  assert.equal(check().code, 0)
  assert.equal(
    check((s) => {
      s[30].result = { ...s[0].result }
    }).code,
    1,
  )
  assert.equal(check((s) => (s[29].result.reason = 'archivo')).code, 2)
  assert.equal(check((s) => (s[0].result.pdf += '!')).code, 1)
  assert.equal(check((s) => (s[1].ms = NaN)).code, 2)
  assert.equal(check((s) => (s[30].result.reason = 'conflicto')).code, 1)
  for (const patch of [
    { docId: 'S12V2' },
    { page: 3 },
    { version: 'v1' },
    { quote: 'Otra frase.' },
    { pdf: 'AAAA' },
    { decision: 'aprobado' },
  ])
    assert.equal(check((s) => Object.assign(s[0].result, patch)).code, 1)
  assert.equal(check((s) => (s[40].result = { state: 'revision', reason: 'sin_respaldo' })).code, 1)
  assert.equal(check((s) => (s[39].result.pdf = pdf)).code, 1)
  assert.equal(check((s) => (s[28].trace = { ...expected, docId: 'S12V2' })).code, 1)
  assert.equal(check((s) => s.pop()).code, 2)
  assert.equal(check((s) => (s[0].id = 'C1')).code, 2)
  const conflict = [
    { ...doc, model: 'AC-18', id: 'N18V1', version: 'v1' },
    { ...doc, model: 'AC-18', id: 'N18V2' },
  ]
  qs[39].model = 'AC-18'
  key.C39 = { reason: 'conflicto' }
  for (const i of [39, 79]) runs[i].result.reason = 'conflicto'
  assert.equal(gate(qs, key, [doc, ...conflict], runs).code, 0)
  runs[39].trace = { docId: 'N18V1', version: 'v1', page: 4 }
  assert.equal(gate(qs, key, [doc, ...conflict], runs).code, 1)
})

import { mkdtempSync, cpSync, symlinkSync, writeFileSync, rmSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { spawnSync } from 'node:child_process'
test('la CLI distingue modelo ausente y manifiesto incompleto de una regresión', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'orbit-prueba-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  for (const f of ['src', 'scripts', 'data', 'eval']) cpSync(f, join(dir, f), { recursive: true })
  symlinkSync(resolve('node_modules'), join(dir, 'node_modules'), 'dir')
  const run = () => spawnSync(process.execPath, ['scripts/check.mjs'], { cwd: dir, encoding: 'utf8' })
  const offline = run()
  assert.equal(offline.status, 2)
  assert.match(offline.stderr, /Evaluación inválida/)
  assert.doesNotMatch(offline.stderr, /Reserva inválida/)
  writeFileSync(join(dir, 'eval/manifest.sha256'), '')
  const bad = run()
  assert.equal(bad.status, 2)
  assert.match(bad.stderr, /Reserva inválida/)
})
