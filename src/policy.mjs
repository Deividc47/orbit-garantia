export function validDate(s) {
  if (typeof s !== 'string' || !/^[1-9]\d{3}-\d\d-\d\d$/.test(s)) return false
  const d = new Date(s + 'T00:00:00Z')
  return Number.isFinite(+d) && d.toISOString().slice(0, 10) === s
}
export const review = (reason) => ({ state: 'revision', reason })
export function choose(profile, rows, input) {
  if (!profile.enabled) throw Error('Módulo deshabilitado')
  if (
    !input ||
    Object.keys(input).some((k) => !['model', 'date', 'question', 'method'].includes(k)) ||
    !['literal', 'hibrido'].includes(input.method)
  )
    throw Error('Petición inválida')
  const { date, question, model } = input
  if (
    !validDate(date) ||
    typeof model !== 'string' ||
    !/^[a-z0-9-]{2,32}$/i.test(model.trim()) ||
    typeof question !== 'string' ||
    !question.trim() ||
    question.length > 300
  )
    return { state: 'aclarar', reason: 'datos' }
  const docs = rows.filter(
    (d) =>
      d.company === profile.company &&
      d.model === model.trim().toUpperCase() &&
      d.from <= date &&
      date <= d.to,
  )
  if (docs.length !== 1) return review(docs.length ? 'conflicto' : 'sin_politica')
  return { state: 'seleccion', doc: docs[0] }
}
