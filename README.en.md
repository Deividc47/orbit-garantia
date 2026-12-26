# Orbit Garantía

## Web pilot 1.0

[Try in English](https://orbit-garantia-dc.vercel.app/?lang=en) · [Demo en español](https://orbit-garantia-dc.vercel.app/?lang=es) · [Open in the Orbi Suite service case](https://orbi-suite-dc.vercel.app/tools/orbit-garantia/?lang=en)

Switch between manual versions and open the PDF to check the page and source wording. Missing information prompts a clarification. Quotes retain their original language. Web search runs without an AI provider.

Use fictional data. Each domain keeps its own results in the browser. To combine all six summaries and download the case as JSON, open the tool inside Orbi Suite.

Build with Node.js 22.23.4, `npm ci` and `npm run build:web`. Deploy only `dist-web/`. Run `npm test` to verify the rules. The guide below covers the full local installation.

<img src="docs/web-1-en.png" alt="Orbit Garantía web pilot" width="340">

[![GitHub Actions](https://github.com/Deividc47/orbit-garantia/actions/workflows/check.yml/badge.svg?branch=main)](https://github.com/Deividc47/orbit-garantia/actions/workflows/check.yml)

[Español](README.md) · [Mobile view](docs/movil.png) · [Evaluation report in Spanish](docs/aceptacion.md) · [CI failure demo](#reproduce-the-checks)

**Local warranty policy search for HVAC service teams in the Dominican Republic.** A clerk enters a product model, purchase date and question in Spanish. Orbit displays the exact clause alongside its PDF page or requests human review.

The [2025 manual](data/N12V1.pdf#page=4) repeats the customer's question verbatim and asks for a receipt. For a January 2026 purchase, the [applicable policy](data/N12V2.pdf#page=2) requires an invoice and serial number. Orbit filters by company, model and purchase date before ranking passages. The older edition never enters the search.

![Exact excerpt and page 2 of the 2026 policy for the AC-12 unit](docs/demo.png)

## What changed with hybrid search?

Vocabulary expansion and local E5 embeddings returned **13 more correct quotes** than lexical search on the same [40 Spanish questions](eval/questions.json) and ten fictional manuals.

| Method | Correct quotes | Unnecessary deferrals | Required deferrals | Incorrect quotes |
| --- | ---: | ---: | ---: | ---: |
| Lexical | 16/30 | 14 | 10/10 | 0 |
| **Hybrid with E5** | **29/30** | **1** | **10/10** | **0** |

One valid photo question contained a word outside the controlled vocabulary. The [evaluation report](docs/aceptacion.md) describes that miss and the limits of this synthetic benchmark. Isolating the contribution of embeddings would require a third baseline with vocabulary expansion alone.

## Run the demo

Use Git, Node.js 22.14+ and npm. The initial setup downloads the dependencies and model. Inference runs locally on CPU without an API key.

```sh
git clone https://github.com/Deividc47/orbit-garantia.git
cd orbit-garantia
npm ci
npm run model
npm start
```

Open [the Norte demo](http://127.0.0.1:4321). The sample AC-12 purchase on 2026-01-15 loads N12V2, page 2. Choose **Compra en 2025** for N12V1, page 4. **Devolución** clears the evidence and requests human review. Without E5, select **Solo palabras** and try “¿Qué factura debo presentar?”.

Stop the server with Ctrl+C and reload the page after switching profiles. Run `node server.mjs sur` to see a different policy for the same purchase. Try AC-18 on 2026-01-15 for overlapping versions. Run `node server.mjs este` to verify HTTP 404 when the module is disabled.

## How the evidence is verified

1. The [policy selector](src/policy.mjs) requires one eligible manual for the server's company, exact model and inclusive date range.
2. The [PDF.js reader](src/documents.mjs) checks file integrity, headers and physical page numbers before extracting the clauses.
3. The [retriever](src/retrieve.mjs) combines lexical overlap with 384-dimensional multilingual E5 embeddings via [Transformers.js](src/model.mjs). Weak or ambiguous evidence triggers review.
4. The [browser](public/app.mjs) displays the quote only after rendering the source page. Editing a field invalidates pending results.

This pilot uses a controlled PDF layout and one company per process. It covers proof of purchase, drop-off locations and photographs. It provides neither production authentication nor automated coverage decisions.

## Reproduce the checks

In the [controlled regression](https://github.com/Deividc47/orbit-garantia/pull/1), a clause on page 2 was attributed to page 3. Hybrid search still scored **28/30**, above the 27/30 threshold. [GitHub Actions flagged G04](https://github.com/Deividc47/orbit-garantia/actions/runs/50685497892/job/156400549507) and branch protection blocked the merge. The test PR was closed without merging.

```sh
npm test
npm run check
npm run test:offline
npx playwright install chromium
npm run test:ui
```

[GitHub Actions](.github/workflows/check.yml) runs the Node tests, evidence checks, offline inference and Chromium at 1360 and 390 px. The [evaluator](src/gate.mjs) compares 80 responses against an independent key. It requires at least 27/30 correct hybrid quotes and all ten required deferrals for both methods. One wrong page, altered quote or cross-company result fails the check even above the threshold.

`npm run check` writes `runs/resultado.json` after a complete run. Exit codes are `0` for success, `1` for quality failure and `2` for an invalid run.
