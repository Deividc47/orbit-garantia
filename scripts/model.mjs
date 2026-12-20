import { mkdir, readFile, writeFile, rename } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { dirname, join } from 'node:path'
import { load, modelId, directory, revision } from '../src/model.mjs'
const files = {
  'config.json': 'cb99455288675345e1a4f411438d5d0adbba5fbd3a67ea4fb03c015433b996c1',
  'tokenizer.json': '0b44a9d7b51c3c62626640cda0e2c2f70fdacdc25bbbd68038369d14ebdf4c39',
  'tokenizer_config.json': 'a1d6bc8734a6f635dc158508bef000f8e2e5a759c7d92f984b2c86e5ff53425b',
  'onnx/model_quantized.onnx': 'f80102d3f2a1229f387d3c81909990d8945513e347b0eab049f7de3c6f98c193',
}
const digest = (data) => createHash('sha256').update(data).digest('hex')
for (const [name, hash] of Object.entries(files)) {
  const path = join(directory, name)
  const existing = await readFile(path).catch((e) => {
    if (e.code !== 'ENOENT') throw e
  })
  if (existing && digest(existing) === hash) continue
  console.log('Descargando', name)
  const res = await fetch('https://huggingface.co/' + modelId + '/resolve/' + revision + '/' + name)
  if (!res.ok) throw Error('Descarga fallida ' + res.status + ' ' + name)
  const data = Buffer.from(await res.arrayBuffer())
  if (digest(data) !== hash) throw Error('Archivo inesperado ' + name)
  await mkdir(dirname(path), { recursive: true })
  const temp = path + '.' + process.pid + '.part'
  await writeFile(temp, data)
  await rename(temp, path)
}
const model = await load()
try {
  const out = await model('query: prueba', { pooling: 'mean', normalize: true })
  if (out.data.length !== 384) throw Error('Modelo incorrecto')
  console.log('E5 preparado', revision)
} finally {
  await model.dispose()
}
