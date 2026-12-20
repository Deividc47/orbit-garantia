# Orbit Garantía

[Español](README.md) · [Evaluation report in Spanish](docs/aceptacion.md)

An after-sales clerk asks which purchase document a customer should bring. The 2025 policy requires a receipt. The 2026 policy for the same unit requires an invoice and serial number. Orbit Garantía selects one eligible manual and displays its exact Spanish excerpt alongside the matching PDF page.

![AC-12 evidence from the Norte 2026 policy](docs/demo.png)

## Run locally

Use Git and Node.js 22.14+ from the repository root. The first setup downloads dependencies, Chromium and a pinned E5 model. Search runs locally on CPU.

```sh
npm ci
npx playwright install chromium
npm run model
npm start
```

Open [the Norte demo](http://127.0.0.1:4321). The sample AC-12 purchase on 2026-01-15 loads N12V2, page 2. Choose **Compra en 2025** for N12V1, page 4. **Devolución** clears the evidence and requests human review. Without E5, select **Solo palabras** and try “¿Qué factura debo presentar?”.

Stop the server with Ctrl+C before switching profiles. Run `node server.mjs sur` to see a different policy for the same purchase. Try AC-18 on 2026-01-15 for an overlap. Run `node server.mjs este` to verify HTTP 404 when the module is disabled.

## Evidence and tests

The server filters by company, exact model and inclusive dates before loading any PDF. It checks file integrity and page metadata. A controlled vocabulary covers proof of purchase, drop-off location and photographs. The hybrid method combines term expansion and local multilingual E5 embeddings. The browser only shows the quote once the page renders and clears stale results on edits.

```sh
npm test
npm run test:offline
npm run test:ui
npm run check
```

On ten synthetic manuals, the first evaluation returned 29 correct quotes out of 30 answerable questions for hybrid search and 16 for lexical search. Both correctly deferred 10/10 unsupported cases and produced zero critical errors. One valid photo question was deferred. The comparison measures the combined changes. It cannot isolate the contribution of embeddings.

The last command writes `runs/resultado.json`. Exit code `0` requires at least 27/30 correct hybrid quotes, all required deferrals for both methods and zero critical errors. Code `1` indicates a quality failure and `2` indicates an invalid run. Browser checks cover 1360 and 390 px.

This local pilot uses a fixed PDF layout and one organization per process. All policies are fictional. It has no production authentication, generative answers or coverage decisions. Human review is required.
