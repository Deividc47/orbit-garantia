import { readFileSync as read } from 'node:fs'
import { createHash } from 'node:crypto'
import { pdfEnvelope } from './pdf-envelope.mjs'
import { validDate } from './policy.mjs'
export const sha = (bytes) => createHash('sha256').update(bytes).digest('hex')
function matchesId(d) {
  return (
    ['norte', 'sur'].includes(d.company) &&
    /^AC-\d{2}$/.test(d.model) &&
    /^v[12]$/.test(d.version) &&
    d.id === (d.company === 'norte' ? 'N' : 'S') + d.model.slice(3) + d.version.toUpperCase()
  )
}
export function indexFor(company) {
  return selectIndex(company, JSON.parse(read('data/index.json')))
}
export function selectIndex(company, registry) {
  if (
    !Array.isArray(registry) ||
    new Set(registry.map((d) => d.id)).size !== registry.length ||
    !registry.every(matchesId)
  )
    throw Error('Registro inconsistente')
  const docs = registry.filter((d) => d.company === company)
  if (
    !docs.length ||
    docs.some(
      (d) =>
        !/^[NS]\d{2}V[12]$/.test(d.id) ||
        !/^AC-\d{2}$/.test(d.model) ||
        !/^v[12]$/.test(d.version) ||
        !validDate(d.from) ||
        !validDate(d.to) ||
        d.from > d.to ||
        !/^[a-f0-9]{64}$/.test(d.hash),
    )
  )
    throw Error('Registro inválido')
  return docs
}
export function parsePage(d, page, lines) {
  const expected = [d.id, d.company, d.model, d.version, d.from, d.to].join(' | ')
  if (
    lines.length !== 4 ||
    lines[3] !== 'ORBIT / DOCUMENTO FICTICIO · ' + page + ' / 4' ||
    lines[0] !== expected ||
    !lines[1] ||
    !lines[2]
  )
    throw Error('Página no verificable')
  return { page, title: lines[1], quote: lines[2] }
}
export async function extract(d, supplied) {
  if (!matchesId(d)) throw Error('Identificador inválido')
  const bytes = supplied ?? read('data/' + d.id + '.pdf')
  if (
    !bytes.length ||
    bytes.length > 10485760 ||
    sha(bytes) !== d.hash ||
    !pdfEnvelope(bytes, 'application/pdf', 200).ok
  )
    throw Error('PDF inválido')
  const { getDocument, OPS } = await import('pdfjs-dist/legacy/build/pdf.mjs')
  const task = getDocument({
    standardFontDataUrl: process.cwd() + '/node_modules/pdfjs-dist/standard_fonts/',
    data: Uint8Array.from(bytes),
    stopAtErrors: true,
    useWorkerFetch: false,
    useWasm: false,
    enableXfa: false,
    disableAutoFetch: true,
    maxImageSize: 16000000,
  })
  try {
    const pdf = await task.promise,
      pages = []
    if (pdf.numPages !== 4) throw Error('Número de páginas inesperado')
    for (let n = 1; n <= 4; n++) {
      const p = await pdf.getPage(n)
      if ((await p.getAnnotations()).some((a) => a.subtype === 'StrikeOut')) throw Error('Tachadura')
      // Restrict this pilot to the reviewed template: printed text over background fills.
      const { fnArray, argsArray } = await p.getOperatorList()
      let printed = false
      for (const [i, op] of fnArray.entries()) {
        if (op === OPS.showText || op === OPS.showSpacedText) printed = true
        if (
          (op === OPS.setTextRenderingMode && argsArray[i][0] !== 0) ||
          (op === OPS.constructPath && (printed || ![OPS.fill, OPS.endPath].includes(argsArray[i][0]))) ||
          [OPS.stroke, OPS.fillStroke, OPS.paintImageXObject, OPS.paintInlineImageXObject].includes(op)
        )
          throw Error('Contenido gráfico no admitido')
      }
      const rows = new Map()
      for (const t of (await p.getTextContent()).items) {
        if (!t.str?.trim()) continue
        const y = Math.round(t.transform[5])
        if (!rows.has(y)) rows.set(y, [])
        rows.get(y).push(t)
      }
      const lines = [...rows]
        .sort(([a], [b]) => b - a)
        .map(([, items]) =>
          items
            .sort((a, b) => a.transform[4] - b.transform[4])
            .map((t) => t.str)
            .join(' ')
            .replace(/\s+/g, ' ')
            .trim(),
        )
      const clause = parsePage(d, n, lines)
      if (n === 1 && (clause.title !== 'Manual ficticio' || clause.quote !== 'Modelo ' + d.model))
        throw Error('Portada inválida')
      if (n > 1) pages.push(clause)
      p.cleanup()
    }
    return { pages, bytes }
  } finally {
    await task.destroy()
  }
}
