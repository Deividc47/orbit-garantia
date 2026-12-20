import test from 'node:test'
import assert from 'node:assert/strict'
import { retrieve } from '../src/retrieve.mjs'
const a = { page: 2, title: 'Documentos', quote: 'Presente la factura.' }
const b = { page: 3, title: 'Recepción', quote: 'Acuda al centro.' }
test('la selección exige soporte', async () => {
  const vector = async (s) => (s.includes('centro') ? [0, 1] : [1, 0])
  const ask = (q, rows = [a, b], method = 'hibrido') => retrieve(rows, q, method, vector)
  assert.equal((await ask('¿Cuál es el justificante válido?')).hit.page, 2)
  assert.equal((await ask('¿Qué factura?', [a, b], 'literal')).hit.page, 2)
  assert.equal((await ask('¿Qué factura?', [a, { ...a, page: 4 }])).reason, 'conflicto')
  assert.equal((await ask('¿Aprueban el cambio?')).reason, 'sin_respaldo')
  assert.equal((await ask('¿Qué factura y qué foto?')).reason, 'sin_respaldo')
  await assert.rejects(retrieve([a, b], 'factura', 'hibrido', async () => [NaN]))
})
test('el contexto debe corresponder a la cláusula completa', async () => {
  const pages = [a, b, { page: 4, title: 'Foto', quote: 'Foto de la etiqueta.' }]
  const unknown = [
    '¿Dónde compro filtros?',
    '¿Cuánto pago por la factura?',
    '¿Me autorizan a cambiarlo con el recibo?',
    '¿Admiten una imagen digital?',
    '¿Cuál es la dirección del centro?',
    '¿A qué hora cierra el centro?',
    '¿Hay que traer el recibo o es gratis?',
    '¿Hay cobertura con la factura?',
    '¿Dónde consigo una copia del recibo?',
    '¿Qué tipo de papel se usa en el filtro?',
    '¿Me aprueban con la factura?',
    '¿Cómo edito la foto?',
  ]
  for (const q of unknown) {
    for (const method of ['literal', 'hibrido']) {
      const r = await retrieve(pages, q, method, async () => [1, 0])
      assert.equal(r.state, 'revision', q)
      assert.equal(r.hit, undefined)
    }
  }
})
test('distingue llevar documentación de llevar el equipo', async () => {
  const doc = await retrieve([a, b], '¿Qué documentos llevo al taller?', 'hibrido', async () => [1, 0])
  assert.equal(doc.hit?.page, 2)
})
test('una coincidencia aislada no respalda consultas distintas de la cláusula', async () => {
  for (const q of [
    '¿La garantía de mi factura incluye daños por humedad?',
    '¿Se puede pagar el envío en el centro?',
    '¿De qué color es la etiqueta?',
    '¿En qué formato guardo la foto?',
    '¿Cuál es el código postal del centro?',
    '¿Me dan un descuento con la factura?',
    '¿Qué comprobante necesito y cuál es el diagnóstico?',
  ]) {
    for (const method of ['literal', 'hibrido'])
      assert.equal((await retrieve([a, b], q, method, async () => [1, 0])).state, 'revision', q)
  }
})
test('una cabecera no justifica una cláusula de otro tema', async () => {
  const r = await retrieve(
    [{ page: 2, title: 'Documentos', quote: 'Acuda al centro.' }],
    '¿Qué documentos?',
    'literal',
  )
  assert.equal(r.state, 'revision')
})

test('pedir un identificador o una dirección requiere un dato distinto del requisito documental', async () => {
  const pages = [a, b, { page: 4, title: 'Registro fotográfico', quote: 'Adjunte una foto de la etiqueta.' }]
  for (const method of ['literal', 'hibrido']) {
    for (const q of [
      '¿Dónde envío la foto?',
      '¿Dónde está la etiqueta?',
      '¿Cuál es el número de mi factura?',
      '¿Cómo hago una factura?',
      '¿Dónde guardo mi recibo?',
      '¿Cuál es mi número de serie?',
      '¿A qué lugar envío la foto?',
      '¿Qué garantía tengo con la factura?',
    ]) {
      const r = await retrieve(pages, q, method, async () => [1, 0])
      assert.equal(r.state, 'revision', q)
    }
  }
})
