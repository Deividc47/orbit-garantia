import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync as read } from 'node:fs'
test('instalación y control documentados', () => {
  for (const f of ['README.md', 'README.en.md']) {
    const s = read(f, 'utf8')
    for (const cmd of ['npm ci', 'npm run model', 'npm start', 'npm run check']) assert.ok(s.includes(cmd))
  }
  const workflow = read('.github/workflows/check.yml', 'utf8')
  for (const cmd of ['npm test', 'npm run test:offline', 'npm run test:ui', 'npm run check'])
    assert.ok(workflow.includes(cmd))
})
