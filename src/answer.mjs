import { choose, review } from './policy.mjs'
import { extract } from './documents.mjs'
import { retrieve } from './retrieve.mjs'
import { encoder } from './model.mjs'
export async function answer(profile, docs, input, { read = extract, vector = encoder() } = {}) {
  const selection = choose(profile, docs, input)
  if (!selection.doc) return { result: selection, trace: null }
  const d = selection.doc
  let source
  try {
    source = await read(d)
  } catch {
    return { result: review('archivo'), trace: null }
  }
  const out = await retrieve(source.pages, input.question, input.method, vector)
  const trace = { docId: d.id, version: d.version, page: out.candidate ?? null }
  if (out.state !== 'cita') return { trace, result: review(out.reason) }
  return {
    trace,
    result: {
      state: 'cita',
      docId: d.id,
      model: d.model,
      version: d.version,
      from: d.from,
      to: d.to,
      // Prueba de regresión deliberada. El texto de la página 2 se atribuye a la 3.
      page: input.method === 'hibrido' && d.id === 'N12V2' && out.hit.page === 2 ? 3 : out.hit.page,
      quote: out.hit.quote,
      pdf: source.bytes.toString('base64'),
    },
  }
}
