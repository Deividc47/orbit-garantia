import { readFileSync as read, mkdirSync, writeFileSync as write } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { indexFor, sha } from '../src/documents.mjs'
import { encoder, revision } from '../src/model.mjs'
import { profile } from '../src/profile.mjs'
import { answer } from '../src/answer.mjs'
import { settings } from '../src/retrieve.mjs'
import { gate } from '../src/gate.mjs'
async function run() {
  const docs = ['norte', 'sur'].flatMap(indexFor)
  const files = [
    'data/index.json',
    'eval/questions.json',
    'eval/key.json',
    ...docs.map((d) => 'data/' + d.id + '.pdf').sort(),
  ]
  const manifest = files.map((f) => sha(read(f)) + '  ' + f).join('\n')
  if (
    docs.length !== 10 ||
    new Set(docs.map((d) => d.id)).size !== 10 ||
    manifest !== read('eval/manifest.sha256', 'utf8').trim()
  )
    throw Error('Reserva inválida')
  const qs = JSON.parse(read('eval/questions.json'))
  const runs = [],
    initMs = {}
  for (const name of ['norte', 'sur']) {
    const p = profile(name),
      rows = indexFor(name),
      vector = encoder()
    const start = performance.now()
    await vector('query: calentamiento')
    initMs[name] = performance.now() - start
    for (const method of ['literal', 'hibrido']) {
      await answer(
        p,
        rows,
        { method, model: 'AC-12', date: '2026-04-01', question: '¿Qué factura llevo?' },
        { vector },
      )
      for (const { id, model, date, question } of qs.filter((x) => x.profile === name)) {
        const t = performance.now()
        const out = await answer(p, rows, { model, date, question, method }, { vector })
        runs.push({ method, id, ...out, ms: performance.now() - t })
      }
    }
  }
  const result = gate(qs, JSON.parse(read('eval/key.json')), docs, runs)
  if (result.code === 2) throw Error('Evaluación incompleta')
  const version = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim()
  mkdirSync('runs', { recursive: true })
  write(
    'runs/resultado.json',
    JSON.stringify(
      {
        version,
        revision,
        settings,
        initMs,
        manifest,
        node: process.version,
        platform: process.platform,
        arch: process.arch,
        ...result,
        runs,
      },
      (k, v) => (k === 'pdf' ? undefined : v),
      2,
    ),
  )
  console.table(result.stats)
  console.log('Errores críticos', result.critical)
  process.exitCode = result.code
}
run().catch((e) => {
  console.error('Evaluación inválida', e.message)
  process.exitCode = 2
})
