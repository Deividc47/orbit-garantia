import assert from 'node:assert/strict'
globalThis.fetch = async () => {
  throw Error('Sin red')
}
const { embed } = await import('../src/model.mjs')
const { retrieve } = await import('../src/retrieve.mjs')
const v = await embed('query: número de pedido')
assert.equal(v.length, 384)
const pages = [
  { page: 2, title: 'Comprobante', quote: 'Muestre el recibo de caja.' },
  { page: 3, title: 'Recepción', quote: 'Visite el centro principal.' },
  { page: 4, title: 'Fotografía', quote: 'Muestre una imagen de la etiqueta.' },
]
for (const [q, p] of [
  ['¿Qué papel guardo?', 2],
  ['¿Dónde acudo?', 3],
  ['¿Cuál imagen sirve?', 4],
]) {
  const r = await retrieve(pages, q, 'hibrido', embed)
  assert.equal(r.hit?.page, p)
  console.log(v.length, p, r.score)
}
assert.equal((await retrieve(pages, '¿Cuál es el precio?', 'hibrido', embed)).state, 'revision')
