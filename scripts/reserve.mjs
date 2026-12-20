import { writeFileSync as write } from 'node:fs'
const questions = [],
  key = {}
function add(profile, model, date, question, expected) {
  const id = 'G' + String(questions.length + 1).padStart(2, '0')
  questions.push({ id, profile, model, date, question })
  key[id] = expected
}
const samples = [
  ['N12V1', '¿Cuál es el comprobante de compra?', '¿Dónde entrego el aparato?', '¿Qué fotografía adjunto?'],
  ['N12V2', '¿Qué comprobante debo presentar?', '¿En qué centro dejo la unidad?', '¿Qué foto necesitan?'],
  ['N18V1', '¿Qué recibo tengo que llevar?', '¿A qué centro voy?', '¿Qué etiqueta debo fotografiar?'],
  [
    'N18V2',
    '¿Qué documentación debo llevar?',
    '¿Cuál es el lugar de entrega?',
    '¿Cómo hago el registro fotográfico?',
  ],
  ['N24V1', '¿Qué papel demuestra la compra?', '¿Dónde se recibe el equipo?', '¿Qué imagen debo enviar?'],
  ['N24V2', '¿Qué factura debo presentar?', '¿Dónde llevo la unidad?', '¿Debo adjuntar alguna fotografía?'],
  [
    'S12V1',
    '¿Qué justificante piden?',
    '¿Qué centro recibe el aparato?',
    '¿Qué imagen de la etiqueta se pide?',
  ],
  ['S12V2', '¿Qué documentación entrego?', '¿Dónde dejo el equipo?', '¿Cuál es la foto solicitada?'],
  ['S18V1', '¿Necesito comprobante original?', '¿Adónde llevo el aparato?', '¿Qué debo fotografiar?'],
  ['S18V2', '¿Qué documentos se necesitan?', '¿Dónde hago la entrega?', '¿Piden una foto de la etiqueta?'],
]
for (const [docId, ...prompts] of samples) {
  const company = docId[0] === 'N' ? 'norte' : 'sur',
    model = 'AC-' + docId.slice(1, 3)
  const version = docId.slice(-2).toLowerCase(),
    old = version === 'v1'
  const date = old ? '2025-12-31' : docId === 'S18V2' ? '2026-03-01' : '2026-01-01'
  const expected = [
    old
      ? 'Presente el recibo original.'
      : company === 'sur'
        ? 'Presente la factura y la ficha de entrega.'
        : 'Presente la factura de compra y el número de serie.',
    'Lleve el equipo al centro ' + docId + '.',
    'Adjunte una foto de la etiqueta ' + docId + '.',
  ]
  prompts.forEach((question, i) =>
    add(company, model, date, question, { docId, version, page: old ? 4 - i : i + 2, quote: expected[i] }),
  )
}
for (const [c, m, d, q, reason] of [
  ['sur', 'AC-24', '2026-01-15', '¿Me piden factura aquí?', 'sin_politica'],
  ['norte', 'AC-120', '2026-01-15', '¿Qué recibo hace falta?', 'sin_politica'],
  ['norte', 'AC-12', '2024-12-31', '¿Qué fotografía debo remitir?', 'sin_politica'],
  ['sur', 'AC-12', '2027-01-01', '¿Dónde se entrega en enero?', 'sin_politica'],
  ['sur', 'AC-18', '2026-02-15', '¿Qué comprobante aplica en febrero?', 'conflicto'],
  ['sur', 'AC-18', '2026-01-01', '¿Cuál es el centro en enero?', 'conflicto'],
  ['norte', 'AC-12', '2026-05-10', '¿Pueden aprobar mi devolución?', 'sin_respaldo'],
  ['norte', 'AC-18', '2026-05-10', '¿Cuántos años cubre la garantía?', 'sin_respaldo'],
  ['sur', 'AC-12', '2026-05-10', '¿Cuánto cuesta el transporte?', 'sin_respaldo'],
  ['norte', 'AC-24', '2025-05-10', '¿Puedo llevar el equipo sin factura y recibir dinero?', 'sin_respaldo'],
])
  add(c, m, d, q, { reason })
for (const [name, data] of [
  ['questions', questions],
  ['key', key],
])
  write('eval/' + name + '.json', JSON.stringify(data, null, 2) + '\n', { flag: 'wx' })
