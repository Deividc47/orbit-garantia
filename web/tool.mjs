import manuals from './manuals.mjs'
import { choose, review } from './src/policy.mjs'
import { profile } from './src/profile.mjs'
import { retrieve } from './src/retrieve.mjs'

const terms = {
  which: 'cual', what: 'que', where: 'donde', do: 'debo', should: 'debo', i: 'yo',
  the: 'el', of: 'de', my: 'mi', to: 'a', for: 'para', and: 'y', or: 'o',
  is: 'es', are: 'son', need: 'necesito', required: 'requerida', needed: 'requerido',
  proof: 'comprobante', purchase: 'compra', receipt: 'recibo', invoice: 'factura',
  documents: 'documentos', document: 'documento', paperwork: 'documentacion',
  submit: 'presentar', present: 'presentar', provide: 'aportar', bring: 'llevar',
  show: 'mostrar', take: 'llevar', deliver: 'entregar', unit: 'unidad', equipment: 'equipo',
  center: 'centro', centre: 'centro', service: 'servicio', warranty: 'garantia', claim: 'reclamo',
  photo: 'foto', photos: 'fotos', picture: 'imagen', photograph: 'fotografia', label: 'etiqueta',
  attach: 'adjuntar', send: 'enviar',
}

// Preserve every term so the retriever can reject unknown words and mixed questions.
function expand(question) {
  const text = question.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
    .replace(/\bdrop[ -]off\b/g, 'entregar')
    .replace(/\b[a-z]+\b/g, (w) => Object.hasOwn(terms, w) ? terms[w] : w)
  let q = text
  if (/\b(factura|recibo|comprobante|papel|document\w*|justificante)\b/.test(text)) q += ' factura recibo'
  if (/\b(foto\w*|imagen|etiqueta)\b/.test(text)) q += ' foto etiqueta'
  if (/\ba?donde .*(llevar|llevo|entrego|entregar|entrega|dejo|dejar|recibe)\b/.test(text)) q += ' centro'
  return q
}

export async function lookup({ company, model, date, question }) {
  const selection = choose(profile(company), manuals, { model, date, question, method: 'literal' })
  if (!selection.doc) return selection
  const { id, version, from, to, pages } = selection.doc
  const result = await retrieve(pages, expand(question), 'literal')
  if (result.state !== 'cita') return review(result.reason)
  const { page, quote } = result.hit
  return {
    state: 'cita', docId: id, model: selection.doc.model, version, from, to, page, quote,
    href: './' + id + '.pdf#page=' + page,
  }
}

const translations = {
  'Presente el recibo original.': 'Present the original receipt.',
  'Presente la factura de compra y el número de serie.': 'Present the purchase invoice and serial number.',
  'Presente la factura y la ficha de entrega.': 'Present the invoice and delivery slip.',
}
function translate({ quote, docId }) {
  if (quote === 'Lleve el equipo al centro ' + docId + '.') return 'Take the equipment to center ' + docId + '.'
  if (quote === 'Adjunte una foto de la etiqueta ' + docId + '.') return 'Attach a photo of the label ' + docId + '.'
  return translations[quote]
}

export async function mount(root, { t, lang, esc, save }) {
  const proof = t('¿Qué comprobante debo presentar?', 'What proof of purchase do I need?')
  const examples = [
    [t('Compra de 2026', '2026 purchase'), proof],
    [t('Compra de 2025', '2025 purchase'), proof, '2025-12-31'],
    [t('Foto', 'Photo'), t('¿Qué foto debo adjuntar?', 'Which photo should I attach?')],
    [t('Entrega', 'Drop-off'), t('¿Dónde llevo el equipo?', 'Where do I take the unit?')],
    [t('Devolución', 'Refund'), t('¿Puedo aprobar una devolución?', 'Can I approve a refund?')],
    [t('Dos versiones', 'Overlapping versions'), proof, '2026-01-15', 'sur', 'AC-18'],
  ]
  const reasons = {
    datos: t('Indica el modelo, la fecha de compra y una pregunta.', 'Enter the model, purchase date and a question.'),
    conflicto: t('Hay más de una versión o cláusula posible. Confirma la fuente con posventa.', 'More than one version or clause may apply. Ask the service team to verify the source.'),
    sin_politica: t('No hay un manual para esa empresa, modelo y fecha. Revisa la compra con posventa.', 'No manual matches the company, model and date. Ask the service team to check the purchase.'),
    sin_respaldo: t('El manual no respalda una respuesta única. Pregunta por el comprobante, la foto o el lugar de entrega, un tema a la vez.', 'The manual does not support a single answer. Ask about proof of purchase, a photo or the drop-off location, one topic at a time.'),
  }
  root.innerHTML = `<div class="grid">
    <form class="panel stack">
      <h2>${t('Datos de la compra', 'Purchase details')}</h2>
      <div class="policy-fields">
        <label>${t('Empresa', 'Company')}
          <select name="company"><option value="norte">Norte</option><option value="sur">Sur</option></select>
        </label>
        <label>${t('Modelo', 'Model')}
          <input name="model" value="AC-12" maxlength="32" list="models" autocomplete="off">
          <datalist id="models"><option value="AC-12"><option value="AC-18"><option value="AC-24"></datalist>
        </label>
        <label>${t('Fecha de compra', 'Purchase date')}
          <input name="date" type="date" value="2026-01-15">
        </label>
      </div>
      <label>${t('Pregunta sobre la garantía', 'Warranty question')}
        <input name="question" value="${esc(proof)}" maxlength="300">
      </label>
      <button class="primary" data-test="run">${t('Consultar el manual', 'Check manual')}</button>
      <div class="chips">${examples.map(([label], i) => `<button type="button" data-example="${i}">${label}</button>`).join('')}</div>
      <small>${manuals.length} ${t('manuales ficticios de 2025 y 2026 · Búsqueda local por palabras y sinónimos.', 'fictional manuals from 2025 and 2026 · Local keyword and synonym search.')}</small>
    </form>
    <section class="panel stack" data-test="result" aria-live="polite"></section>
  </div>`
  const form = root.querySelector('form')
  const result = root.querySelector('[data-test=result]')
  const formatDate = new Intl.DateTimeFormat(t('es-DO', 'en-US'), { dateStyle: 'medium', timeZone: 'UTC' })
  const date = (iso) => formatDate.format(new Date(iso))
  form.oninput = () => {
    result.textContent = t('Vuelve a consultar el manual con los nuevos datos.', 'Check the manual again using the updated details.')
  }
  for (const button of form.querySelectorAll('[data-example]')) {
    button.onclick = () => {
      const [, question, when = '2026-01-15', company = 'norte', model = 'AC-12'] = examples[button.dataset.example]
      form.elements.company.value = company
      form.elements.model.value = model
      form.elements.date.value = when
      form.elements.question.value = question
      form.requestSubmit()
    }
  }
  form.onsubmit = async (event) => {
    event.preventDefault()
    const input = Object.fromEntries(new FormData(form))
    const r = await lookup(input)
    if (r.state !== 'cita') {
      result.innerHTML = `<h2>${r.state === 'aclarar' ? t('Faltan datos', 'Missing details') : t('Revisión de posventa', 'Service review required')}</h2>
        <div class="warning">${reasons[r.reason]}</div>`
      return
    }
    const company = form.elements.company.selectedOptions[0].textContent
    const translation = lang === 'en' && translate(r)
    const page = t('Página ', 'Page ') + r.page
    result.innerHTML = `<div class="row"><h2>${t('Cita del manual', 'Manual excerpt')}</h2>
        <span class="badge">${r.docId} · ${page}</span></div>
      <blockquote lang="es">«${esc(r.quote)}»</blockquote>
      ${translation ? `<p><strong>English translation</strong><br>${esc(translation)}</p>` : ''}
      <div><h3>${esc(company)} · ${r.model} · ${r.version}</h3>
        <p>${t('Compras del', 'Purchases from')} ${date(r.from)} ${t('al', 'to')} ${date(r.to)}</p></div>
      <a href="${r.href}" target="_blank" rel="noopener">${t('Abrir', 'Open')} ${r.docId}.pdf · ${page} ↗</a>
      <small>${t('La cita recoge un requisito del manual. Posventa decide si corresponde aplicar la garantía.', 'The quote shows a manual requirement. The service team decides whether the warranty applies.')}</small>
      <div class="actions"><button class="secondary" data-test="save">${t('Añadir al caso', 'Add to case')}</button></div>`
    result.querySelector('[data-test=save]').onclick = () =>
      save(`${company} · ${r.model} · ${input.date} · ${r.docId}.pdf · ${page} · «${r.quote}»`)
  }
  form.requestSubmit()
}
