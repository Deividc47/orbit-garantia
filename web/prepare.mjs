import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { extract, selectIndex } from '../src/documents.mjs'

export async function prepare(out) {
  await mkdir(join(out, 'src'), { recursive: true })
  for (const file of ['policy.mjs', 'profile.mjs', 'retrieve.mjs']) {
    await copyFile(new URL('../src/' + file, import.meta.url), join(out, 'src', file))
  }
  const data = new URL('../data/', import.meta.url)
  const index = JSON.parse(await readFile(new URL('index.json', data)))
  const manuals = []
  for (const company of ['norte', 'sur']) {
    for (const doc of selectIndex(company, index)) {
      const file = doc.id + '.pdf'
      const { pages, bytes } = await extract(doc, await readFile(new URL(file, data)))
      manuals.push({ ...doc, pages })
      await writeFile(join(out, file), bytes)
    }
  }
  await writeFile(join(out, 'manuals.mjs'), 'export default ' + JSON.stringify(manuals))
}
