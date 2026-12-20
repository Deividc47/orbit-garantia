import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync as read } from 'node:fs'
import { createHash } from 'node:crypto'
test('integridad y separación', () => {
  const docs = JSON.parse(read('data/index.json')),
    q = JSON.parse(read('eval/questions.json'))
  const key = JSON.parse(read('eval/key.json'))
  assert.equal(docs.length, 10)
  assert.equal(new Set(docs.map((d) => d.id)).size, 10)
  assert.equal(q.length, 40)
  assert.equal(new Set(q.map((x) => x.id)).size, 40)
  assert.equal(new Set(q.map((x) => x.question)).size, 40)
  assert.deepEqual(q.map((x) => x.id).sort(), Object.keys(key).sort())
  assert.equal(Object.values(key).filter((k) => k.docId).length, 30)
  const files = [
    'data/index.json',
    'eval/questions.json',
    'eval/key.json',
    ...docs.map((d) => 'data/' + d.id + '.pdf'),
  ]
  const lines = files.map((f) => createHash('sha256').update(read(f)).digest('hex') + '  ' + f)
  assert.deepEqual(read('eval/manifest.sha256', 'utf8').trim().split(/\r?\n/), lines)
})

test('cada etiqueta corresponde a una sola política o a una causa de revisión', () => {
  const docs = JSON.parse(read('data/index.json')),
    inputs = JSON.parse(read('eval/questions.json'))
  const key = JSON.parse(read('eval/key.json'))
  for (const q of inputs) {
    const d = docs.filter(
      (x) => x.company === q.profile && x.model === q.model && q.date >= x.from && q.date <= x.to,
    )
    const k = key[q.id]
    if (k.docId) {
      assert.deepEqual(
        d.map((x) => x.id),
        [k.docId],
      )
      assert.equal(k.version, d[0].version)
      assert.ok(k.quote && [2, 3, 4].includes(k.page))
    } else
      assert.equal(k.reason, d.length === 0 ? 'sin_politica' : d.length > 1 ? 'conflicto' : 'sin_respaldo')
  }
})
