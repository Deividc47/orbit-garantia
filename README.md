# Orbit Garantía

[English](README.en.md) · [Resultados y límites](docs/aceptacion.md) · [Diseño del piloto](docs/superpowers/specs/2026-12-20-orbit-garantia-design.md)

**¿Qué comprobante debe presentar el cliente?** Para el mismo aire acondicionado, la política de 2025 exige un recibo y la de 2026 pide factura y número de serie. Orbit Garantía identifica el manual por empresa, modelo y fecha de compra. El vendedor puede leer la cláusula y contrastarla con la página original.

![Consulta del modelo AC-12 en Norte con la cláusula y la página 2 del manual de 2026](docs/demo.png)

## Probar en local

Desde la raíz del repositorio, con Git y Node.js 22.14 o superior, ejecuta estas órdenes. La instalación inicial necesita conexión para descargar dependencias, Chromium y el modelo E5 cuantizado. El buscador funciona después sin servicios externos.

```sh
npm ci
npx playwright install chromium
npm run model
npm start
```

Abre [la demo de Norte](http://127.0.0.1:4321). Se consulta automáticamente el ejemplo ficticio AC-12 del 15 de enero de 2026. Si falta el modelo, elige **Solo palabras** y prueba «¿Qué factura debo presentar?». El modo híbrido requiere E5.

| Prueba | Qué debe aparecer |
| --- | --- |
| Compra en 2026 | N12V2, página 2, «Presente la factura de compra y el número de serie.» |
| Compra en 2025 | N12V1, página 4, «Presente el recibo original.» |
| Devolución | Revisión de posventa. Desaparecen el fragmento y el PDF |
| Cambiar cualquier campo | Se invalida la respuesta anterior, aunque siga en curso |

Para probar otro perfil, detén el proceso con Ctrl+C. Ejecuta `node server.mjs sur` para ver la ficha de entrega de S12V2. Con AC-18 en Sur y fecha 2026-01-15 se solapan dos políticas y se pide revisión. Con `node server.mjs este`, Garantía está desactivada y devuelve HTTP 404.

## Cómo se obtiene la evidencia

1. **Filtrado.** El proceso local fija una empresa. El servidor acepta modelo exacto, fecha civil, pregunta y método. Si falta un dato pide aclaración. Si hay cero o varias versiones elegibles, detiene la búsqueda.
2. **Lectura.** Se comprueban el registro, la huella del PDF y su formato. PDF.js extrae título y cláusula de cada página física. Solo se normalizan espacios.
3. **Búsqueda.** Se admiten preguntas breves sobre comprobantes, lugar de recepción y fotografía. El modo literal mide términos compartidos. El híbrido expande vocabulario y combina esa medida con similitud de vectores locales de 384 dimensiones. Un empate o un respaldo débil requiere revisión.
4. **Presentación.** La respuesta incluye el PDF únicamente si hay una cita. La interfaz dibuja la página antes de presentar el texto. La decisión de cobertura queda en manos de posventa.

## Primera evaluación

Diez manuales ficticios, cinco combinaciones de empresa y modelo, dos versiones por combinación. Los dos métodos recorrieron las mismas 40 preguntas.

| Método | Citas correctas / posibles | Correctas / emitidas | Revisiones justificadas | Errores críticos |
| --- | ---: | ---: | ---: | ---: |
| Palabras | 16/30 | 16/16 | 10/10 | 0 |
| Híbrido | 29/30 | 29/29 | 10/10 | 0 |

La diferencia de 13 respuestas mide el efecto combinado del vocabulario ampliado y E5. Una pregunta válida sobre fotografía quedó sin respuesta. [Ver la medición, las latencias y el caso G18](docs/aceptacion.md).

```sh
npm test
npm run test:offline
npm run test:ui
npm run check
```

Las pruebas incluyen archivos alterados, aislamiento de perfiles, fallos del modelo, inferencia sin red y Chromium a 1360 y 390 px. El último comando guarda `runs/resultado.json`. Devuelve `0` si el híbrido alcanza 27/30, ambos métodos logran 10/10 revisiones y hay cero errores críticos. Devuelve `1` por regresión o meta incumplida y `2` por evidencia o entorno inválidos. Comprueba la salida antes de usar un informe anterior.

## Alcance del piloto

Una instalación por empresa en la interfaz de red local 127.0.0.1, con perfiles de demostración. La selección de módulos está en el servidor. No incluye autenticación, portal compartido ni aislamiento de producción. La aplicación admite únicamente la plantilla de PDF revisada y preguntas en español con vocabulario limitado. No genera respuestas, determina derechos, autoriza devoluciones ni registra consultas de vendedores.

[Vista móvil](docs/movil.png) · [Calibración](docs/calibracion.md) · [Procedencia](docs/origen.md) · [Módulos de Orbit](docs/transicion-orbit.md) · [Plan ejecutado](docs/superpowers/plans/2026-12-20-orbit-garantia.md)
