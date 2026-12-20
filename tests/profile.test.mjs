import test from 'node:test'
import assert from 'node:assert/strict'
import { profile } from '../src/profile.mjs'
test('permiso explícito por empresa', () => {
  assert.equal(profile('norte').enabled, true)
  assert.equal(profile('sur').company, 'sur')
  assert.equal(profile('este').enabled, false)
  assert.equal(profile({ schema: 1, company: 'sur', modules: [] }).enabled, false)
  for (const x of [
    undefined,
    'otro',
    'constructor',
    { schema: 1, company: 'sur', modules: ['x'] },
    { schema: 1, company: 'sur', modules: ['garantia', 'garantia'] },
    { schema: 1, company: 'sur', modules: [], admin: true },
  ])
    assert.throws(() => profile(x))
})
