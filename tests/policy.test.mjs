import test from 'node:test'
import assert from 'node:assert/strict'
import { choose, validDate } from '../src/policy.mjs'
import { profile } from '../src/profile.mjs'
test('intervalos cerrados, empresas y conflicto', () => {
  const a = { company: 'norte', model: 'AC-12', from: '2025-01-01', to: '2025-12-31', id: 'N1' }
  const b = { ...a, from: '2026-01-01', to: '2026-12-31', id: 'N2' }
  const rows = [a, b, { ...b, id: 'S2', company: 'sur' }]
  const q = { model: ' ac-12 ', date: '2026-01-01', question: '¿Qué debo presentar?', method: 'literal' }
  const get = (fields = {}, data = rows) => choose(profile('norte'), data, { ...q, ...fields })
  assert.equal(get().doc.id, 'N2')
  assert.equal(get({ date: '2025-12-31' }).doc.id, 'N1')
  assert.equal(get({}, [...rows, b]).reason, 'conflicto')
  assert.equal(get({ model: 'AC-012' }).reason, 'sin_politica')
  assert.equal(get({ date: '2026-02-29' }).state, 'aclarar')
  assert.ok(validDate('2024-02-29'))
  assert.throws(() => get({ company: 'sur' }))
  assert.throws(() => choose(profile('este'), rows, q))
})
