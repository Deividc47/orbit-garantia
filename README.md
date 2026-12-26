# Orbit Garantía

## Piloto web 1.0

[Probar en español](https://orbit-garantia-dc.vercel.app/?lang=es) · [English demo](https://orbit-garantia-dc.vercel.app/?lang=en) · [Usar en el expediente de Orbi Suite](https://orbi-suite-dc.vercel.app/tools/orbit-garantia/?lang=es)

Cambia entre versiones de un manual y abre el PDF para verificar la página y el texto original. Si faltan datos, la demo pide aclaración. Las citas conservan su idioma de origen. La búsqueda web no utiliza un proveedor de IA.

Usa datos ficticios. Cada dominio guarda sus propios resultados en el navegador. Para reunir los seis resúmenes y descargar el expediente JSON, abre la herramienta dentro de Orbi Suite.

Compila con Node.js 22.23.4, `npm ci` y `npm run build:web`. Publica únicamente `dist-web/`. Para comprobar las reglas, ejecuta `npm test`. La guía de abajo describe la instalación local completa.

![Piloto web de Orbit Garantía](docs/web-1-es.png)

[![GitHub Actions](https://github.com/Deividc47/orbit-garantia/actions/workflows/check.yml/badge.svg?branch=main)](https://github.com/Deividc47/orbit-garantia/actions/workflows/check.yml)

[English](README.en.md) · [Vista móvil](docs/movil.png) · [Evaluación](docs/aceptacion.md) · [Arquitectura](#cómo-se-verifica-una-cita) · [Prueba de bloqueo](#pruebas-y-control-de-cambios)

**Buscador local de políticas de garantía para equipos de posventa de climatización en República Dominicana.** El vendedor introduce el modelo, la fecha de compra y su pregunta. Orbit muestra el párrafo exacto junto a la página del manual o pide revisión si falta evidencia.

Un cliente pregunta «¿Qué comprobante debo presentar?». El [manual de 2025](data/N12V1.pdf#page=4) repite esa pregunta palabra por palabra, pero exige solo el recibo. Para una compra de enero de 2026, el [manual aplicable](data/N12V2.pdf#page=2) pide factura y número de serie. **Orbit selecciona la versión antes de comparar textos.** La coincidencia literal de la edición antigua queda fuera de la búsqueda.

![Orbit Garantía muestra el comprobante exigido para AC-12 y la página 2 de N12V2 en la misma pantalla](docs/demo.png)

## ¿Qué aporta la búsqueda híbrida?

En diez manuales ficticios, la combinación de vocabulario ampliado y vectores E5 encontró **13 respuestas correctas más** que la búsqueda por palabras. Ambos métodos recibieron las mismas [40 preguntas en español](eval/questions.json).

| Método | Citas correctas de 30 posibles | Revisiones innecesarias | Casos dudosos derivados | Citas erróneas |
| --- | ---: | ---: | ---: | ---: |
| Palabras | 16/30 | 14 | 10/10 | 0 |
| **Híbrido con E5** | **29/30** | **1** | **10/10** | **0** |

La pregunta «¿Debo adjuntar alguna fotografía?» quedó sin respuesta porque el vocabulario del piloto no reconoció «alguna». El [informe de evaluación](docs/aceptacion.md) detalla ese caso, las latencias y los límites de la prueba. Para aislar el aporte de E5 habría que medir también la expansión de vocabulario por sí sola.

## Probar la demo

Usa Git, Node.js 22.14 o superior y npm. La primera instalación necesita conexión. El modelo se descarga una vez y se ejecuta en CPU, sin claves de API.

```sh
git clone https://github.com/Deividc47/orbit-garantia.git
cd orbit-garantia
npm ci
npm run model
npm start
```

Abre [la demo de Norte](http://127.0.0.1:4321). Se carga un ejemplo de AC-12 con fecha 15 de enero de 2026. Para probarla sin descargar E5, omite `npm run model`, selecciona **Solo palabras** y escribe «¿Qué factura debo presentar?».

| Acción | Resultado esperado |
| --- | --- |
| Elegir «Compra en 2026» | N12V2, página 2. «Presente la factura de compra y el número de serie.» |
| Elegir «Compra en 2025» | N12V1, página 4. «Presente el recibo original.» |
| Elegir «Devolución» | Se retiran la cita y el PDF. El vendedor recibe una indicación de revisión |
| Editar un campo mientras llega la respuesta | Se descarta la consulta anterior |

<details>
<summary>Probar otros clientes de la suite Orbit</summary>

Detén el servidor con Ctrl+C antes de cambiar de perfil y recarga la pestaña después de reiniciarlo.

- `node server.mjs sur` activa Garantía para Sur. La misma compra exige la factura y la ficha de entrega. Con AC-18 y fecha 2026-01-15 se solapan dos políticas y se solicita revisión.
- `node server.mjs este` simula un cliente que solo eligió Orbit Pliego. Garantía permanece desactivada y devuelve HTTP 404.

Cada proceso sirve a una sola empresa en 127.0.0.1. Los perfiles ilustran la [selección de módulos](docs/transicion-orbit.md). Una instalación compartida requeriría autenticación y autorización por usuario.

</details>

## Cómo se verifica una cita

1. **Elegir el manual.** El [selector](src/policy.mjs) filtra por empresa, modelo exacto y fechas inclusivas. Si faltan datos, pide aclaración. Si no hay una única política, detiene la consulta.
2. **Leer la fuente.** El [lector PDF.js](src/documents.mjs) verifica la huella SHA-256, los encabezados y la página física. Extrae las cláusulas y normaliza únicamente los espacios.
3. **Comparar los párrafos.** El [buscador](src/retrieve.mjs) combina coincidencia léxica y similitud de vectores de 384 dimensiones. [Transformers.js y E5 cuantizado](src/model.mjs) ejecutan la inferencia local. Una coincidencia débil o ambigua pasa a revisión.
4. **Mostrar la evidencia.** El [servidor](server.mjs) entrega únicamente el documento seleccionado cuando hay una cita. La [interfaz](public/app.mjs) dibuja la página antes de revelar el fragmento y cancela las solicitudes obsoletas.

El piloto admite una plantilla controlada de PDF y preguntas breves sobre comprobantes, entrega del equipo y fotografías. Los manuales son ficticios. La herramienta no genera cláusulas ni decide la cobertura.

## Pruebas y control de cambios

En la [prueba de bloqueo](https://github.com/Deividc47/orbit-garantia/pull/1), una cláusula de la página 2 se atribuyó a la 3. El híbrido conservó **28/30 aciertos**, por encima del mínimo de 27. [GitHub Actions detectó el error en G04](https://github.com/Deividc47/orbit-garantia/actions/runs/50685497892/job/156400549507) y la protección de `main` impidió la fusión. La prueba se cerró sin integrar el cambio.

El [flujo de GitHub Actions](.github/workflows/check.yml) ejecuta las pruebas de Node, evalúa ambos métodos con E5 instalado y comprueba la interfaz en Chromium a 1360 y 390 px. Para reproducirlo después de preparar el modelo, ejecuta lo siguiente.

```sh
npm test
npm run check
npm run test:offline
npx playwright install chromium
npm run test:ui
```

El [evaluador](src/gate.mjs) contrasta las 80 respuestas con una [clave independiente](eval/key.json). Exige al menos 27/30 citas correctas en el híbrido y 10/10 revisiones justificadas por método. **Una sola cita alterada, página incorrecta o mezcla de empresas hace fallar el control**, aunque se cumplan los promedios.

`npm run check` devuelve `0` al aprobar, `1` al detectar una regresión o meta incumplida y `2` si la evidencia o el entorno son inválidos. Cada evaluación completa escribe `runs/resultado.json` sin los bytes de los PDF.

[Calibración](docs/calibracion.md) · [Procedencia y modelo](docs/origen.md) · [Diseño](docs/superpowers/specs/2026-12-20-orbit-garantia-design.md) · [Plan de implementación](docs/superpowers/plans/2026-12-20-orbit-garantia.md)
