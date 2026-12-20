import assert from 'node:assert/strict'
import { once } from 'node:events'
import { chromium } from 'playwright'
import { createApp } from '../server.mjs'
const browser = await chromium.launch()
try {
  for (const name of ['norte', 'sur']) {
    const server = createApp(name).listen(0, '127.0.0.1')
    await once(server, 'listening')
    try {
      const base = 'http://127.0.0.1:' + server.address().port
      for (const width of [1360, 390]) {
        const p = await browser.newPage({ viewport: { width, height: 900 } })
        p.setDefaultTimeout(15000)
        const external = []
        await p.route('**/*', (route) => {
          if (new URL(route.request().url()).origin === base) return route.continue()
          external.push(route.request().url())
          return route.abort()
        })
        await p.goto(base)
        assert.equal(await p.textContent('main p strong'), name)
        await p.waitForSelector('canvas')
        assert.match(await p.innerText('output'), name === 'norte' ? /N12V2.*página 2/ : /S12V2.*página 2/)
        assert.match(
          await p.innerText('blockquote'),
          name === 'norte' ? /número de serie/ : /ficha de entrega/,
        )
        if (name === 'norte' && process.env.CAPTURE)
          await p.screenshot({ path: 'runs/demo-' + width + '.png', fullPage: true })
        await p.click('[data-case=anterior]')
        await p.waitForSelector('canvas')
        assert.match(await p.innerText('output'), /12V1.*página 4/)
        assert.match(await p.innerText('blockquote'), /recibo original/)
        await p.click('[data-case=actual]')
        await p.waitForSelector('canvas')
        assert.match(await p.innerText('output'), /12V2.*página 2/)
        await p.click('[data-case=revision]')
        await p.waitForSelector('[data-state=revision]')
        assert.equal(await p.locator('canvas,blockquote').count(), 0)
        await p.selectOption('select', 'literal')
        await p.fill('#question', 'factura')
        await p.click('#submit')
        await p.waitForSelector('canvas')
        assert.match(await p.innerText('output'), name === 'norte' ? /N12V2.*página 2/ : /S12V2.*página 2/)
        assert.match(
          await p.innerText('blockquote'),
          name === 'norte' ? /número de serie/ : /ficha de entrega/,
        )
        assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
        await p.route(
          '**/api/consulta',
          async (route) => {
            await new Promise((r) => setTimeout(r, 150))
            await route.continue().catch(() => {})
          },
          { times: 1 },
        )
        const pending = p.waitForRequest('**/api/consulta')
        await p.click('#submit')
        await pending
        await p.fill('#model', name === 'sur' ? 'AC-18' : 'AC-120')
        await p.waitForTimeout(350)
        assert.equal(await p.locator('canvas').count(), 0)
        await p.click('#submit')
        await p.waitForSelector('[data-state="revision"]')
        assert.equal(await p.locator('blockquote').count(), 0)
        assert.match(await p.innerText('output'), name === 'sur' ? /más de una versión/ : /No encontramos/)
        for (const [status, reason] of [
          [409, /Recarga/],
          [503, /servicio/],
        ]) {
          await p.route('**/api/consulta', (route) => route.fulfill({ status, body: '{}' }), { times: 1 })
          await p.click('[data-case=actual]')
          await p.waitForSelector('output[data-state=error]')
          assert.match(await p.innerText('output'), reason)
          assert.equal(await p.locator('canvas,blockquote').count(), 0)
        }
        assert.deepEqual(external, [])
        console.log(name, width, 'px OK')
        await p.close()
      }
    } finally {
      server.close()
    }
  }
} finally {
  await browser.close()
}
