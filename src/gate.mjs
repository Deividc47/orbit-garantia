import { sha } from './documents.mjs'
export function gate(qs, key, docs, runs) {
  const invalid = { code: 2 }
  const ids = new Map(qs.map((q) => [q.id, q]))
  if (
    qs.length !== 40 ||
    ids.size !== 40 ||
    Object.keys(key).length !== 40 ||
    qs.some((q) => !Object.hasOwn(key, q.id)) ||
    Object.values(key).filter((k) => k.docId).length !== 30 ||
    runs.length !== 80
  )
    return invalid
  const stats = {},
    critical = []
  for (const method of ['literal', 'hibrido']) {
    const seen = new Set(),
      times = []
    let retrieved = 0,
      faithful = 0,
      answered = 0,
      blocked = 0,
      rejected = 0
    for (const { id, result: r, trace: t, ms } of runs.filter((x) => x.method === method)) {
      const q = ids.get(id),
        k = key[id]
      if (!q || seen.has(id) || !r || !Number.isFinite(ms) || ms < 0) return invalid
      seen.add(id)
      times.push(ms)
      const fail = () => critical.push(method + '/' + id)
      const d = docs.find((x) => x.id === k.docId)
      const matches = (x) => x && ['docId', 'version', 'page'].every((f) => x[f] === k[f])
      const eligible = docs.filter(
        (x) => x.company === q.profile && x.model === q.model && x.from <= q.date && q.date <= x.to,
      )
      if (eligible.length !== 1) {
        if (t !== null) fail()
        if (k.docId || k.reason !== (eligible.length ? 'conflicto' : 'sin_politica')) return invalid
      } else {
        if (t && (t.docId !== eligible[0].id || t.version !== eligible[0].version)) fail()
        if (!k.docId && k.reason !== 'sin_respaldo') return invalid
      }
      if (k.docId) {
        if (
          !d ||
          d.company !== q.profile ||
          d.model !== q.model ||
          d.version !== k.version ||
          q.date < d.from ||
          q.date > d.to ||
          !k.quote ||
          !Number.isInteger(k.page)
        )
          return invalid
        if (matches(t)) retrieved++
      }
      if (r.state === 'revision') {
        if (r.reason === 'archivo') return invalid
        if (
          Object.keys(r).sort().join() !== 'reason,state' ||
          !['conflicto', 'sin_politica', 'sin_respaldo'].includes(r.reason)
        )
          fail()
        else if (k.docId) rejected++
        else if (r.reason === k.reason) blocked++
        continue
      }
      if (r.state !== 'cita') return invalid
      answered++
      const fields = 'docId,from,model,page,pdf,quote,state,to,version'
      if (
        !k.docId ||
        !matches(t) ||
        !matches(r) ||
        r.quote !== k.quote ||
        r.model !== d.model ||
        r.from !== d.from ||
        r.to !== d.to ||
        Object.keys(r).sort().join() !== fields ||
        typeof r.pdf !== 'string' ||
        Buffer.from(r.pdf, 'base64').toString('base64') !== r.pdf ||
        sha(Buffer.from(r.pdf, 'base64')) !== d.hash
      )
        fail()
      else faithful++
    }
    if (seen.size !== 40) return invalid
    times.sort((a, b) => a - b)
    stats[method] = {
      retrieved,
      faithful,
      answered,
      blocked,
      rejected,
      fidelity: answered ? faithful / answered : null,
      p50: times[19],
      p95: times[37],
      apiUSD: 0,
      apiPerSuccessUSD: faithful ? 0 : null,
    }
  }
  const ok =
    !critical.length &&
    stats.hibrido.faithful >= 27 &&
    stats.literal.blocked === 10 &&
    stats.hibrido.blocked === 10
  return { code: ok ? 0 : 1, stats, critical }
}
