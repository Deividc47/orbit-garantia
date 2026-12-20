import { fileURLToPath } from 'node:url'
export const revision = '761b726dd34fb83930e26aab4e9ac3899aa1fa78'
export const modelId = 'Xenova/multilingual-e5-small'
export const directory = fileURLToPath(
  new URL('../.models/' + modelId + '/' + revision + '/', import.meta.url),
)
export async function load() {
  const { pipeline, env } = await import('@huggingface/transformers')
  // Transformers.js discovers the tokenizer from the model path before resolving a revision.
  env.allowRemoteModels = false
  return pipeline('feature-extraction', directory, { device: 'cpu', dtype: 'q8', local_files_only: true })
}
export function encoder(init = () => load()) {
  let pending
  const saved = new Map()
  return async (text) => {
    if (saved.has(text)) return saved.get(text)
    pending ??= init().catch((e) => {
      pending = undefined
      throw e
    })
    const run = await pending
    const out = await run(text, { pooling: 'mean', normalize: true })
    const vector = Array.from(out.data)
    if (
      vector.length !== 384 ||
      !vector.every(Number.isFinite) ||
      Math.abs(Math.hypot(...vector) - 1) > 0.001
    )
      throw Error('Vector E5 inválido')
    if (text.startsWith('passage: ')) {
      if (saved.size >= 100) saved.delete(saved.keys().next().value)
      saved.set(text, vector)
    }
    return vector
  }
}
export const embed = encoder()
