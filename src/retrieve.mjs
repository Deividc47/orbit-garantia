import { review } from './policy.mjs'
export const settings = { lex: 0.55, min: 0.45, gap: 0.035 }
const plain = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
const tokens = (s) => new Set((plain(s).match(/[a-z]+/g) ?? []).filter((w) => w.length >= 4))
const topics = [
  [
    /\b(factura|recibo|comprobante|papel|document\w*|justificante)\b/,
    'factura recibo comprobante documentacion',
  ],
  [
    /\b(centro|lugar|entrega|recepcion|destino|(?:a?donde .{0,48}(?:llevar|acud\w*|llev\w*|dej\w*|entreg\w*|recib\w*|present\w*|ir|voy)))\b/,
    'centro lugar entrega equipo',
  ],
  [/\b(foto\w*|imagen|etiqueta)\b/, 'foto etiqueta registro fotografico'],
]
function subject(s) {
  const text = plain(s)
  const matches = topics.filter(([re]) => re.test(text))
  return matches.length === 1 ? matches[0][1] : null
}
function cosine(a, b) {
  if (!a.length || a.length !== b.length || ![...a, ...b].every(Number.isFinite))
    throw Error('Vector inválido')
  const c = a.reduce((sum, x, i) => sum + x * b[i], 0) / (Math.hypot(...a) * Math.hypot(...b))
  if (!Number.isFinite(c)) throw Error('Vector nulo')
  return c
}
// Closed vocabulary for the three sections of this synthetic collection.
// Never let one matching noun silently swallow a second, unsupported request.
const vocabulary = new Set(
  (
    'a al de del por para en con se el la un una los las mi mis su sus al lo me le y o que cual cuales como donde adonde a donde ' +
    'yo debo tengo hay es son ser estar esta ir voy puede puedo hace hace falta favor por quisiera quiero saber indica indicar solicitan ' +
    'garantia reclamo caso servicio taller equipo aparato unidad aire acondicionado producto compra posventa valido valida original ' +
    'factura recibo comprobante papel papeles documentos documento documentacion justificante evidencia prueba numero serie ' +
    'centro lugar entrega recepcion destino oficina foto fotos fotografia fotografias imagen imagenes etiqueta registro fotografico fotografica ' +
    'necesito necesitan necesita requerido requieren requerida solicitan solicitada solicitado piden pide presentar presento aportar ' +
    'llevo llevar lleva dejar dejo entregar entrego recibir recibe acudo acudir atienden atiende adjuntar adjunto adjunta ' +
    'enviar envio remitir mostrar muestro traer traigo guardar guardo sirve demuestra demostrar acreditar tomar tomo fotografiar hago'
  ).split(' '),
)
function supportedQuestion(q, topic) {
  const s = plain(q)
  // The manuals list what to bring, the destination and the requested photograph.
  // They cannot supply personal data, directions for sending files or how-to instructions.
  if (/\b(numero|serie|mi garantia|que garantia|cual es la garantia)\b/.test(s)) return false
  if (/\b(a?donde|lugar|destino)\b/.test(s) && topic !== topics[1][1]) return false
  if (topic === topics[0][1] && /\b(como|hago|envio|enviar)\b/.test(s)) return false
  if (topic === topics[1][1] && /\b(recibo|factura|foto|etiqueta|imagen)\b/.test(s)) return false
  return !/[^a-z\s¿?.,¡!]/.test(s) && (s.match(/[a-z]+/g) ?? []).every((w) => vocabulary.has(w))
}
export async function retrieve(pages, q, method, embed) {
  const topic = subject(q),
    hybrid = method === 'hibrido'
  if (!topic || !supportedQuestion(q, topic)) return review('sin_respaldo')
  const wanted = tokens(hybrid ? q + ' ' + topic : q)
  const v = hybrid ? await embed('query: ' + q) : null
  const ranks = []
  for (const hit of pages) {
    const text = hit.title + ' ' + hit.quote,
      words = tokens(text)
    const overlap = [...wanted].filter((w) => words.has(w)).length
    const lex = (2 * overlap) / (wanted.size + words.size || 1)
    const score = hybrid
      ? settings.lex * lex + (1 - settings.lex) * cosine(v, await embed('passage: ' + text))
      : lex
    ranks.push({ hit, score })
  }
  ranks.sort((a, b) => b.score - a.score || a.hit.page - b.hit.page)
  const top = ranks[0],
    candidate = top?.hit.page ?? null
  const supported = ranks.filter(({ hit }) => {
    const heading = subject(hit.title)
    const body = subject(plain(hit.quote).replace(/\bficha de entrega\b/g, 'ficha'))
    return (!heading || heading === topic) && body === topic
  })
  if (supported.length > 1) return { ...review('conflicto'), candidate }
  if (!top || top.score < (hybrid ? settings.min : 0.001) || supported[0] !== top)
    return { ...review('sin_respaldo'), candidate }
  if (ranks[1] && top.score - ranks[1].score < settings.gap) return { ...review('conflicto'), candidate }
  return { ...top, candidate, state: 'cita' }
}
