import * as pdfjs from '/pdf.min.mjs'
pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs'
const form = document.querySelector('form'),
  out = document.querySelector('output')
const section = document.querySelector('section')
const reasons = {
  datos: 'Completa modelo, fecha y pregunta.',
  conflicto: 'Hay más de una versión o cláusula posible. Confirma la fuente antes de responder.',
  sin_politica: 'No encontramos un manual para ese modelo y fecha. Confirma ambos datos con posventa.',
  archivo: 'No se pudo verificar el documento.',
  sin_respaldo:
    'Falta evidencia para responder. Consulta a posventa o pregunta por el comprobante, el centro de recepción o la foto.',
}
let controller
function clear() {
  controller?.abort()
  section.replaceChildren()
  out.textContent = 'Consulta el manual para ver la página correspondiente.'
  delete out.dataset.state
}
form.oninput = clear
form.onsubmit = async (e) => {
  e.preventDefault()
  clear()
  controller = new AbortController()
  const { signal } = controller
  let task
  try {
    out.textContent = 'Consultando…'
    const res = await fetch('/api/consulta', {
      method: 'POST',
      signal,
      headers: { 'X-Orbit-Instance': document.body.dataset.instance, 'Content-Type': 'application/json' },
      body: JSON.stringify(Object.fromEntries(new FormData(form))),
    })
    if (signal.aborted) return
    if (res.status === 409) {
      out.textContent = 'La instalación cambió. Recarga esta página y verifica la empresa antes de consultar.'
      out.dataset.state = 'error'
      return
    }
    if (!res.ok) throw Error('Servicio no disponible')
    const r = await res.json()
    if (signal.aborted) return
    if (r.state !== 'cita') {
      out.textContent =
        (r.state === 'revision' ? 'Revisión de posventa · ' : 'Aclarar · ') + reasons[r.reason]
      out.dataset.state = r.state
      return
    }
    task = pdfjs.getDocument({ data: Uint8Array.from(atob(r.pdf), (c) => c.charCodeAt(0)), useWasm: false })
    const doc = await task.promise,
      page = await doc.getPage(r.page)
    const viewport = page.getViewport({ scale: 2 })
    const canvas = document.createElement('canvas'),
      quote = document.createElement('blockquote')
    canvas.width = viewport.width
    canvas.height = viewport.height
    canvas.setAttribute('aria-label', r.docId + ' página ' + r.page)
    await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise
    if (signal.aborted) return
    quote.textContent = r.quote
    out.textContent = ['Cita literal', r.docId, r.version, 'página ' + r.page].join(' · ')
    const meta = document.createElement('p'),
      figure = document.createElement('figure'),
      caption = document.createElement('figcaption')
    const date = (s) => s.split('-').reverse().join('/')
    meta.className = 'meta'
    meta.textContent = r.model + ' · Vigencia del ' + date(r.from) + ' al ' + date(r.to)
    const count = document.createElement('span')
    count.textContent = 'Página ' + r.page + ' de ' + doc.numPages
    caption.append(r.docId + '.pdf', count)
    figure.append(caption, canvas)
    section.replaceChildren(quote, meta, figure)
    out.dataset.state = 'cita'
  } catch {
    if (!signal.aborted) {
      section.replaceChildren()
      out.textContent = 'No se pudo completar la consulta. Revisa el servicio o elige Palabras si falta E5.'
      out.dataset.state = 'error'
    }
  } finally {
    await task?.destroy()
  }
}
for (const button of document.querySelectorAll('[data-case]')) {
  button.onclick = () => {
    const example = button.dataset.case
    form.elements.model.value = 'AC-12'
    form.elements.date.value = example === 'anterior' ? '2025-12-31' : '2026-01-15'
    form.elements.question.value =
      example === 'revision' ? '¿Puedo aprobar una devolución?' : form.elements.question.defaultValue
    form.requestSubmit()
  }
}
form.requestSubmit()
