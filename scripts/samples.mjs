import { chromium } from 'playwright'
import { writeFileSync as write } from 'node:fs'
import { createHash } from 'node:crypto'
const pairs = [
  ['norte', 'AC-12'],
  ['norte', 'AC-18'],
  ['norte', 'AC-24'],
  ['sur', 'AC-12'],
  ['sur', 'AC-18'],
]
const browser = await chromium.launch()
const docs = []
try {
  const tab = await browser.newPage()
  for (const [i, [company, model]] of pairs.entries())
    for (const n of [1, 2]) {
      const id = (i < 3 ? 'N' : 'S') + model.slice(3) + 'V' + n
      const from = n === 1 ? '2025-01-01' : '2026-01-01'
      const to = n === 2 ? '2026-12-31' : i === 4 ? '2026-02-28' : '2025-12-31'
      const proof =
        n === 1
          ? 'Presente el recibo original.'
          : company === 'norte'
            ? 'Presente la factura de compra y el número de serie.'
            : 'Presente la factura y la ficha de entrega.'
      const delivery = 'Lleve el equipo al centro ' + id + '.'
      const photo = 'Adjunte una foto de la etiqueta ' + id + '.'
      const body = [
        [n === 1 ? '¿Qué comprobante debo presentar?' : 'Documentación solicitada', proof],
        ['Lugar de entrega', delivery],
        ['Registro fotográfico', photo],
      ]
      if (n === 1) body.reverse()
      const pages = [['Manual ficticio', 'Modelo ' + model], ...body]
      const header = [id, company, model, 'v' + n, from, to].join(' | ')
      const html = pages
        .map(
          ([title, text], idx) =>
            '<section><header>' +
            header +
            '</header><h2>' +
            title +
            '</h2><p>' +
            text +
            '</p><footer>ORBIT / DOCUMENTO FICTICIO · ' +
            (idx + 1) +
            ' / 4</footer></section>',
        )
        .join('')
      await tab.setContent(
        '<style>@page{size:720px 370px;margin:0}body{margin:0;color:#152a48}section{padding:40px 44px;box-sizing:border-box;height:368px;border-top:8px solid #254ac2;break-after:page;font:20px Arial;position:relative}section:last-child{break-after:auto}header{font:17px Arial;border-bottom:1px solid #ced9e7;padding-bottom:15px;color:#3c526e}h2{margin:40px 0 15px;font-size:29px}p{padding:16px 12px;background:#eff5ff;border-left:4px solid #3468d9}footer{position:absolute;bottom:30px;font:bold 14px Arial;color:#425b77;letter-spacing:1px}</style>' +
          html,
      )
      const pdf = await tab.pdf({ preferCSSPageSize: true, printBackground: true })
      write('data/' + id + '.pdf', pdf, { flag: 'wx' })
      docs.push({
        company,
        model,
        id,
        version: 'v' + n,
        from,
        to,
        hash: createHash('sha256').update(pdf).digest('hex'),
      })
    }
  write('data/index.json', JSON.stringify(docs, null, 2) + '\n', { flag: 'wx' })
} finally {
  await browser.close()
}
