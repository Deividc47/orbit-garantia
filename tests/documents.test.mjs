import test from 'node:test'
import assert from 'node:assert/strict'
import { indexFor, extract, parsePage } from '../src/documents.mjs'
test('la fuente pertenece a su instalación', async () => {
  const docs = ['norte', 'sur'].flatMap(indexFor)
  assert.equal(docs.length, 10)
  for (const d of docs) {
    const result = await extract(d)
    assert.deepEqual(
      result.pages.map((p) => p.page),
      [2, 3, 4],
    )
    await assert.rejects(extract({ ...d, hash: '0'.repeat(64) }))
  }
  const doc = docs[0]
  assert.throws(() => parsePage(doc, 2, ['otra empresa', 'Título', 'Texto.']))
  assert.throws(() => parsePage(doc, 3, []))
  await assert.rejects(extract(doc, Buffer.alloc(10485761)))
})

import { sha, selectIndex } from '../src/documents.mjs'
// Documento mínimo de desarrollo. La huella se calcula después de añadir la alteración.
function sample(d, mutation = '') {
  const header = [d.id, d.company, d.model, d.version, d.from, d.to].join(' | ')
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [4 0 R 6 0 R 8 0 R 10 0 R] /Count 4 >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
  ]
  for (let n = 1; n <= 4; n++) {
    const stream = [
      'BT /F1 12 Tf 50 700 Td (' + header + ') Tj ET',
      'BT /F1 18 Tf 50 620 Td (' + (n === 1 ? 'Manual ficticio' : 'Documento') + ') Tj ET',
      'BT /F1 12 Tf 50 550 Td ' +
        (n === 2 && mutation === 'invisible' ? '3 Tr ' : '') +
        '(' +
        (n === 1 ? 'Modelo ' + d.model : 'Presente la factura.') +
        ') Tj ET',
      'BT /F1 10 Tf 50 440 Td (ORBIT / DOCUMENTO FICTICIO · ' + n + ' / 4) Tj ET',
      n === 2 && mutation === 'line' ? '49 554 m 168 554 l S' : '',
    ].join('\n')
    objects.push(
      '<< /Type /Page /Parent 2 0 R /Resources << /Font << /F1 3 0 R >> >> /MediaBox [0 0 612 792] /Contents ' +
        (2 * n + 3) +
        ' 0 R >>',
      '<< /Length ' + stream.length + ' >>\nstream\n' + stream + '\nendstream',
    )
  }
  let source = '%PDF-1.4\n',
    xref = 'xref\n0 ' + (objects.length + 1) + '\n0000000000 65535 f \n'
  for (const [i, obj] of objects.entries()) {
    xref += String(source.length).padStart(10, '0') + ' 00000 n \n'
    source += i + 1 + ' 0 obj\n' + obj + '\nendobj\n'
  }
  return Buffer.from(
    source +
      xref +
      'trailer\n<< /Size ' +
      (objects.length + 1) +
      ' /Root 1 0 R >>\nstartxref\n' +
      source.length +
      '\n%%EOF\n',
    'latin1',
  )
}
test('un tachado gráfico o una cláusula invisible invalidan la lectura', async () => {
  const d = indexFor('norte')[0]
  const load = (mutation) => {
    const data = sample(d, mutation)
    return extract({ ...d, hash: sha(data) }, data)
  }
  assert.equal((await load()).pages[0].quote, 'Presente la factura.')
  for (const edit of ['invisible', 'line']) await assert.rejects(load(edit), /gráfic/)
})
test('el registro se comprueba antes de escoger una empresa', () => {
  const d = indexFor('sur')[0]
  assert.throws(() => selectIndex('norte', [d, { ...d, company: 'norte' }]))
  assert.throws(() => selectIndex('norte', [{ ...d, company: 'norte' }]))
})
