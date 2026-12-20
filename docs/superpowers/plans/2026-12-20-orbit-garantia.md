# Orbit Garantía · Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Permitir que posventa consulte la política aplicable a un modelo y una fecha de compra, lea la cláusula en su página de origen y sepa cuándo pedir revisión.

**Architecture:** Una instalación local de Orbit habilita Garantía para una sola empresa. El servidor elige una versión antes de leer el PDF y compara dos métodos de recuperación. El navegador muestra el fragmento y la página de un documento autorizado, con una salida de revisión cuando la evidencia es insuficiente.

**Tech Stack:** Node.js 22.14+, ES modules, PDF.js 6.5.438, Transformers.js 4.3.2, multilingual-e5-small ONNX q8 en CPU, HTML, CSS, Node Test Runner, Playwright 1.58.2 y Chromium.

---

[Diseño aprobado](../specs/2026-12-20-orbit-garantia-design.md) · [Transición de la suite Orbit](../../transicion-orbit.md) · [Anexo de ejecución](2026-12-20-orbit-garantia-anexo.md)

**Estado al 20 de diciembre de 2026.** Piloto local implementado en `codex/piloto-orbit-garantia`. Las cifras de las tareas indican objetivos y las horas son estimaciones. El [acta de aceptación](../../aceptacion.md) recoge la primera corrida, las correcciones y la reproducción desde un clon limpio. La referencia de producto es el proyecto 05 «Garantía con fuente» del informe del portafolio.

## Registro de ejecución

Se completaron las nueve tareas sin publicar ni modificar los demás proyectos. El anexo conserva el código de referencia inicial. La implementación añade controles para texto oculto y trazos en el PDF, preguntas sin respaldo y cambios de instalación mientras la pestaña está abierta. El formulario envía el identificador de arranque en un encabezado separado del cuerpo. Se comprobó el recorrido en Chromium y el bloqueo local con fallos deliberados. La prueba con personal de posventa y manuales autorizados queda para una fase posterior.

## Qué debe poder demostrar el vendedor

| Tiempo | Acción | Evidencia esperada en pantalla |
| --- | --- | --- |
| 0–20 s | Iniciar Norte con Garantía como único módulo. Preguntar «¿Qué comprobante debo presentar?» para AC-12, compra del 15 de enero de 2026 | N12V2, v2, página 2, «Presente la factura de compra y el número de serie.» |
| 20–40 s | Cambiar la fecha al 31 de diciembre de 2025 | N12V1, v1, página 4, «Presente el recibo original.» |
| 40–60 s | Volver a 2026. La política antigua contiene la pregunta exacta | La versión antigua queda descartada antes del cálculo de similitud |
| 60–75 s | Preguntar si se puede aprobar una devolución | Aparece revisión de posventa y desaparecen la cita y el PDF |
| 75–90 s | Mostrar Sur en un proceso independiente, tras detener Norte, con el mismo modelo y fecha de 2026 | S12V2, página 2, «Presente la factura y la ficha de entrega.» |

La consulta devuelve evidencia. No se genera texto libre, no se decide si aplica una garantía y no se envía nada. Se aplazan el modelo generativo, el OCR, las integraciones comerciales, el portal común y la administración de suscripciones. El lote tiene una maquetación controlada. PDF de terceros requieren otra validación.

## Presupuesto y puntos de decisión

**40 horas estimadas de trabajo de una persona** en cinco jornadas equivalentes. La preparación comercial, esperas, derechos sobre manuales reales y cambios en proyectos ya publicados se presupuestan por separado.

| Bloque | Tareas | Horas | Criterio para avanzar |
| --- | --- | ---: | --- |
| Selección del módulo y de la política | 1–2 | 7 | Ninguna consulta elige empresa o salta una fecha límite |
| Lote de prueba y extracción | 3–4 | 10 | Diez PDF reproducibles con procedencia y citas verificables |
| Búsqueda y acceso local | 5–6 | 10 | Comparación con E5, fuente autorizada y errores diferenciados |
| Mostrador | 7 | 4 | Cita y página sincronizadas en escritorio y móvil |
| Evaluación y entrega | 8–9 | 9 | 80 respuestas medidas y una copia independiente verificada |

**Dependencias.** El orden 1 a 9 es la ruta recomendada. Las tareas 3 y 4 preparan los PDF. La tarea 5 usa ejemplos de desarrollo distintos. La tarea 6 une los componentes. Congelar el motor antes de ejecutar el conjunto reservado de la tarea 8. Reunir evidencia incluso si el control se bloquea.

## Qué reutilizar y qué adaptar

| Referencia local de solo lectura | Origen | Destino del piloto |
| --- | --- | --- |
| Orbit API · `universal-api-tester@67e92c1` | `src/pdf-envelope.mjs`, `src/evaluation-review.mjs`, `src/evaluation-metrics.mjs` | Copiar el validador verificado. Adaptar el recuento de falsas aceptaciones y rechazos, p50 y p95. No copiar el juez de cotizaciones |
| Alcance Voz · `alcance-voz@f3ede9d` | `public/review.mjs` | Adaptar la comprobación del pedido completo y las rutas de revisión explícita. Sin reconocer voz ni modificar pedidos |
| Orbit Eval · `orbit-eval@fbc97eb` | `src/compare.mjs`, `scripts/check.mjs`, `tests/gate.test.mjs` | Validar IDs completos por método, entradas defectuosas y regresiones críticas |
| Orbit Pliego · `pliego-diff-rd@474d111` | `public/reader.mjs`, `public/app.mjs`, `scripts/samples.mjs`, `tests/reserved.mjs` | Generar PDF, conservar números de página, comprobar tachaduras, dibujar la fuente y cancelar consultas atrasadas |
| Orbit Repuesto · `repuesto-correcto@5bdba14` | `scripts/model.mjs`, `src/model.mjs`, `src/search.mjs`, `src/gate.mjs` | Copiar únicamente la preparación y el adaptador de E5. Adaptar el ordenamiento, la caché por empresa y el bloqueo de errores |

Los comandos de procedencia del anexo se ejecutan una sola vez en el espacio original. Tras el primer commit que contiene cada copia, una instalación limpia no requiere los repositorios vecinos. Conservar las licencias de las dependencias y revisar derechos antes de cualquier publicación.

## Mapa del repositorio

| Ruta | Responsabilidad |
| --- | --- |
| `src/profile.mjs`, `src/policy.mjs` | Validar el perfil de instalación y devolver cero o una versión elegible |
| `scripts/samples.mjs`, `data/index.json`, `data/*.pdf` | Generar diez manuales sintéticos y registrar propietario, modelo, vigencia, versión y huella |
| `scripts/reserve.mjs`, `eval/questions.json`, `eval/key.json`, `eval/manifest.sha256` | Mantener entradas, referencia y evidencia de integridad separadas |
| `src/pdf-envelope.mjs`, `src/documents.mjs` | Verificar documento, página y cláusula |
| `src/model.mjs`, `scripts/model.mjs`, `src/retrieve.mjs` | Preparar E5, calcular similitud y detectar dudas |
| `src/answer.mjs`, `server.mjs` | Entregar respuesta y fuente a la instalación adecuada. Conservar la traza solo en evaluación |
| `public/index.html`, `public/app.mjs`, `public/style.css` | Mostrar el perfil, limpiar la pantalla al editar y dibujar la página |
| `src/gate.mjs`, `scripts/check.mjs`, `tests/` | Medir ambos métodos, comprobar errores deliberados y recorrer el navegador |
| `README.md`, `README.en.md`, `docs/`, `.github/workflows/check.yml` | Documentación, aceptación y automatización futura |

## Contrato que comparten los componentes

- **Instalación.** `{schema:1,company,modules}`. Perfil de servidor único. Norte tiene Garantía, Sur tiene Repuesto y Garantía, Este tiene Pliego. En esta fase solo Garantía interpreta el contrato. Una configuración real se mantiene fuera de Git.
- **Petición.** `POST /api/consulta` con `{model,date,question,method}`. El modelo se compara completo y la fecha civil ISO se evalúa en el intervalo inclusivo. `method` admite `literal` e `hibrido`. Cualquier campo adicional se rechaza.
- **Resultado.** `cita` contiene `docId,model,version,from,to,page,quote,pdf`. El PDF viaja en Base64 solo si hay cita. `revision` indica un motivo, `aclarar` pide corregir datos. Una interrupción del servicio no cuenta como revisión válida.
- **Privacidad.** El navegador no recibe otras versiones, perfiles, rutas, preguntas de evaluación ni claves. Un proceso por cliente y una caché por empresa. Las preguntas no se registran. No se permite seleccionar una ruta arbitraria.
- **Fidelidad.** La cita y los bytes deben corresponder al manual autorizado. La clave contiene el párrafo esperado, redactado fuera del motor. Las comparaciones se hacen después de normalizar espacios del PDF, sin producir resúmenes.

## Ejecución con pruebas primero

Trabajar desde la raíz de `orbit-garantia`. Cada tarea enlaza con su prueba y su implementación de referencia. Ejecutar la prueba roja, confirmar la causa, aplicar el mínimo cambio y repetirla. Si la herramienta falla por instalación o permisos, resolver esa causa por separado. Repetir `npm test` al terminar cada bloque. Guardar los commits únicamente en local.

### 1. Habilitar Garantía por instalación · 3 h

**Crear** `package.json`, `package-lock.json`, `.gitignore`, `src/profile.mjs`.

**Prueba** `tests/profile.test.mjs` · [Código y prueba de la tarea 1](2026-12-20-orbit-garantia-anexo.md#tarea-1)

- [x] Confirmar `node -v` (22.14+), `git status --short` vacío y crear `git switch -c codex/piloto-orbit-garantia`. Crear las carpetas con `mkdir -p src public scripts tests data eval docs .github/workflows`.
- [x] Guardar la prueba en `tests/profile.test.mjs`.
- [x] Ejecutar `node --test tests/profile.test.mjs`. Debe fallar porque falta profile.mjs.
- [x] Guardar el contrato v1 del anexo. Validar las propiedades exactas y copiar los datos del perfil antes de utilizarlos.
- [x] Guardar dependencias y exclusiones. Ejecutar `npm install --package-lock-only && npm ci` y después `npx playwright install chromium`. Esperar salida 0.
- [x] Comprobar Norte, Sur, Este y un ID desconocido. La aplicación real recibirá su perfil al arrancar. El usuario no elige empresa en el formulario.
- [x] Repetir `node --test tests/profile.test.mjs`. Confirmar salida 0 y comprobar que una selección sin Garantía no concede acceso y un perfil inválido se rechaza.
- [x] Revisar los archivos y crear el commit local.

```sh
git add tests/profile.test.mjs package.json package-lock.json .gitignore src/profile.mjs
git diff --cached --check && git commit -m "feat: limita Garantía al perfil de instalación"
```

### 2. Resolver modelo, fecha y política sin usar similitud · 4 h

**Crear** `src/policy.mjs`.

**Prueba** `tests/policy.test.mjs` · [Código y prueba de la tarea 2](2026-12-20-orbit-garantia-anexo.md#tarea-2)

- [x] Guardar la prueba en `tests/policy.test.mjs`.
- [x] Ejecutar `node --test tests/policy.test.mjs`. Debe fallar porque falta policy.mjs.
- [x] Implementar la fecha ISO sin depender de la zona horaria. Rechazar fechas inexistentes y conservar ambos días frontera.
- [x] Rechazar claves extra y valores de método desconocidos. Conservar guion y ceros del modelo. Distinguir campos ausentes de una versión inexistente.
- [x] Filtrar por empresa antes de comparar el modelo. Si quedan dos manuales, detener la consulta antes de leer sus bytes.
- [x] Repetir `node --test tests/policy.test.mjs`. Confirmar salida 0 y comprobar que un solo documento elegible por empresa, modelo y fecha civil, con rechazo de solapamientos.
- [x] Revisar los archivos y crear el commit local.

```sh
git add tests/policy.test.mjs src/policy.mjs
git diff --cached --check && git commit -m "feat: selecciona una sola versión por fecha de compra"
```

### 3. Preparar diez PDF y congelar las 40 consultas · 5 h

**Crear** `scripts/samples.mjs`, `scripts/reserve.mjs`, `data`, `eval`.

**Prueba** `tests/data.test.mjs` · [Código y prueba de la tarea 3](2026-12-20-orbit-garantia-anexo.md#tarea-3)

- [x] Guardar la prueba en `tests/data.test.mjs`.
- [x] Ejecutar `node --test tests/data.test.mjs`. Debe fallar porque faltan data/index.json y la reserva.
- [x] Definir los cinco pares empresa/modelo y las vigencias a ambos lados de enero. El último par tiene un solapamiento intencional en febrero.
- [x] Ejecutar `npm run samples` una vez. Revisar a mano la portada y las tres cláusulas de cada PDF. Cambiar el orden de páginas entre ediciones obliga a comprobar la fuente.
- [x] Generar `node scripts/reserve.mjs` en un paso separado. Inspeccionar las 30 etiquetas y las razones de las diez negativas contra cada página física. Si algo no concuerda, corregirlo antes del sellado.
- [x] Ejecutar el sellado del anexo. Guardar las huellas en Git. Desde esa revisión usar exclusivamente ejemplos de desarrollo para calibrar. No regenerar PDF en CI.
- [x] Repetir `node --test tests/data.test.mjs`. Confirmar salida 0 y comprobar que 10 documentos y 40 IDs distintos, con integridad comprobada.
- [x] Revisar los archivos y crear el commit local.

```sh
git add tests/data.test.mjs scripts/samples.mjs scripts/reserve.mjs data eval
git diff --cached --check && git commit -m "test: congela manuales sintéticos y clave por página"
```

### 4. Extraer cláusulas y comprobar el origen de cada página · 5 h

**Crear** `src/pdf-envelope.mjs`, `src/documents.mjs`.

**Prueba** `tests/documents.test.mjs` · [Código y prueba de la tarea 4](2026-12-20-orbit-garantia-anexo.md#tarea-4)

- [x] Guardar la prueba en `tests/documents.test.mjs`.
- [x] Ejecutar `node --test tests/documents.test.mjs`. Debe fallar porque falta documents.mjs.
- [x] Traer el validador de Orbit API y verificar la huella. Adaptar la lectura de Pliego al Día a Node. No usar el nombre de archivo recibido del navegador.
- [x] Validar registro y comprobar el hash antes de leer el PDF. Detectar cabeceras incompatibles, páginas vacías, tachaduras y formatos sin cláusula única.
- [x] Probar los diez manuales, dos páginas manipuladas y los límites de tamaño. Si PDF.js divide una línea, reconstruirla por coordenadas. La cita solo permite normalizar espacios.
- [x] Repetir `node --test tests/documents.test.mjs`. Confirmar salida 0 y comprobar que se conservan página física, título, cita y bytes del manual validado, y se rechazan alteraciones.
- [x] Revisar los archivos y crear el commit local.

```sh
git add tests/documents.test.mjs src/pdf-envelope.mjs src/documents.mjs
git diff --cached --check && git commit -m "feat: vincula cada cláusula con la versión y la página del PDF"
```

### 5. Comparar palabras con E5 y abstenerse ante dudas · 5 h

**Crear** `src/model.mjs`, `scripts/model.mjs`, `src/retrieve.mjs`, `tests/offline.mjs`, `docs/calibracion.md`.

**Prueba** `tests/retrieve.test.mjs` · [Código y prueba de la tarea 5](2026-12-20-orbit-garantia-anexo.md#tarea-5)

- [x] Guardar la prueba en `tests/retrieve.test.mjs`.
- [x] Ejecutar `node --test tests/retrieve.test.mjs`. Debe fallar porque falta retrieve.mjs.
- [x] Copiar solamente el adaptador de vectores y la preparación de Repuesto Correcto. Verificar las dos huellas del anexo. Mantener las versiones de modelo y dependencia.
- [x] Implementar el clasificador conservador de temas aceptados y la comparación entre páginas. Los títulos y los párrafos proceden del PDF. Evitar códigos de pregunta o asociaciones directas de tema con número de página.
- [x] Ejecutar `npm run test:offline` sin pesos en una copia limpia. Debe fallar sin intentar descargar. Ejecutar `npm run model && npm run test:offline` y confirmar 384 dimensiones sin red en el segundo comando.
- [x] Fijar pesos y umbral usando solo desarrollo. Registrar en `docs/calibracion.md` las puntuaciones y las razones de los cambios. Si falla el control de calidad en la reserva, conservar la corrida.
- [x] Repetir `node --test tests/retrieve.test.mjs`. Confirmar salida 0 y comprobar que una paráfrasis puede recuperar una página, un empate provoca revisión y E5 se mantiene fuera del modo literal.
- [x] Revisar los archivos y crear el commit local.

```sh
git add tests/retrieve.test.mjs src/model.mjs scripts/model.mjs src/retrieve.mjs tests/offline.mjs docs/calibracion.md
git diff --cached --check && git commit -m "feat: recupera evidencia literal con palabras o E5 local"
```

### 6. Vincular la cita al PDF autorizado y proteger las rutas · 5 h

**Crear** `src/answer.mjs`, `server.mjs`.

**Prueba** `tests/server.test.mjs` · [Código y prueba de la tarea 6](2026-12-20-orbit-garantia-anexo.md#tarea-6)

- [x] Guardar la prueba en `tests/server.test.mjs`.
- [x] Ejecutar `node --test tests/server.test.mjs`. Debe fallar porque falta server.mjs.
- [x] Adaptar el servidor de Pliego al Día. Autorizar por perfil antes de leer el registro, los PDF o E5. Mantener el proceso ligado al bucle local.
- [x] Devolver los bytes del manual autorizado en la propia respuesta de éxito para el visor. No publicar una ruta general de archivos. Responder 400 ante entradas inválidas, 403 ante origen incorrecto, 404 ante módulo ausente y 503 ante servicio no disponible.
- [x] Comprobar dos compras de la misma fecha y modelo en empresas distintas. Simular un archivo inválido y un modelo ausente. Un error de infraestructura no puede sumar una abstención.
- [x] Repetir `node --test tests/server.test.mjs`. Confirmar salida 0 y comprobar que rechaza parámetros externos y accesos directos. No hay archivo ni cita en una revisión.
- [x] Revisar los archivos y crear el commit local.

```sh
git add tests/server.test.mjs src/answer.mjs server.mjs
git diff --cached --check && git commit -m "feat: expone únicamente la fuente seleccionada en el servidor local"
```

### 7. Mostrar el documento junto a la respuesta y limpiar consultas antiguas · 4 h

**Crear** `public/index.html`, `public/style.css`, `public/app.mjs`.

**Prueba** `tests/browser.mjs` · [Código y prueba de la tarea 7](2026-12-20-orbit-garantia-anexo.md#tarea-7)

- [x] Guardar la prueba en `tests/browser.mjs`.
- [x] Ejecutar `npm run test:ui`. Debe fallar porque la interfaz aún no contiene el formulario.
- [x] Mostrar empresa activa, modelo, fecha de compra, pregunta y modo. Describir la diferencia entre «Aclarar», «Revisión de posventa» y un error de servicio.
- [x] Dibujar la página de PDF.js y publicar el fragmento solo después de verificar que el renderizado corresponde a la consulta actual. Cancelar al editar cualquier campo.
- [x] Ejecutar el recorrido en 1360 y 390 px. Simular una demora, comprobar que una respuesta cancelada no reaparece y que no se necesita navegar a terceros.
- [x] Repetir `npm run test:ui`. Confirmar salida 0 y comprobar que la página 2 aparece para Norte, desaparece al cambiar datos y el conflicto de Sur no deja citas.
- [x] Revisar los archivos y crear el commit local.

```sh
git add tests/browser.mjs public/index.html public/style.css public/app.mjs
git diff --cached --check && git commit -m "feat: presenta la página del manual y las dudas de posventa"
```

### 8. Evaluar 80 respuestas y demostrar el bloqueo · 6 h

**Crear** `src/gate.mjs`, `scripts/check.mjs`.

**Prueba** `tests/gate.test.mjs` · [Código y prueba de la tarea 8](2026-12-20-orbit-garantia-anexo.md#tarea-8)

- [x] Guardar la prueba en `tests/gate.test.mjs`.
- [x] Ejecutar `node --test tests/gate.test.mjs`. Debe fallar porque falta gate.mjs.
- [x] Escribir el evaluador sin importar el motor de búsqueda. Usar la clave independiente y cotejar la empresa, los metadatos y el hash del PDF entregado.
- [x] Verificar huellas antes de consultar. Cargar un codificador por empresa y procesar las mismas preguntas en cada modo. Excluir el calentamiento y registrar el tiempo de preparación.
- [x] Ejecutar `npm test && npm run test:offline && npm run test:ui` con el modelo preparado y el navegador instalado. Congelar el código del buscador sin consultar resultados reservados.
- [x] Confirmar que una cita falsa, una fila de otra empresa y una página adulterada provocan salida 1 incluso con muchos aciertos. ID ausente, modelo ausente y manifiesto incompleto producen 2. No cambiar la clave para superar la prueba.
- [x] Repetir `node --test tests/gate.test.mjs`. Confirmar salida 0 y comprobar que el borde 27/30 pasa, una página alterada bloquea y una corrida incompleta no se evalúa.
- [x] Revisar los archivos y crear el commit local.

```sh
git add tests/gate.test.mjs src/gate.mjs scripts/check.mjs
git diff --cached --check && git commit -m "test: separa recuperación, fidelidad y aislamiento por cliente"
```

- [x] Después del commit, ejecutar `npm run check` con el modelo real. Esperar 80 respuestas y el informe `runs/resultado.json`. Si la salida es 0 o 1, conservar esa primera corrida con `cp -n runs/resultado.json runs/primera.json`. Si es 2, investigar la causa sin cambiar la clave.

### 9. Reproducir la demo y registrar la decisión comercial · 3 h

**Crear** `README.md`, `README.en.md`, `docs/aceptacion.md`, `docs/origen.md`, `.github/workflows/check.yml`.

**Prueba** `tests/release.test.mjs` · [Código y prueba de la tarea 9](2026-12-20-orbit-garantia-anexo.md#tarea-9)

- [x] Guardar la prueba en `tests/release.test.mjs`.
- [x] Ejecutar `node --test tests/release.test.mjs`. Debe fallar porque faltan las guías y el flujo de verificación.
- [x] Crear las guías y el flujo local del anexo. Anotar la procedencia y los límites. No publicar ni cambiar la configuración de otros repositorios.
- [x] Arrancar `npm start` y abrir `http://127.0.0.1:4321`. Ejecutar el recorrido de 90 segundos. Detener con Ctrl+C y repetir con `node server.mjs sur` y `node server.mjs este`. Este debe devolver 404.
- [x] Ejecutar `npm test && npm run test:offline && npm run test:ui && npm run check`. Distinguir salida 1 de un error de ejecución con salida 2. Preparar el acta únicamente con una corrida íntegra, aunque quede bloqueada.
- [x] Generar el acta con el comando del anexo. Conservar el primer resultado. Adjuntar al acta enlaces relativos a los PDF, límites, configuración, errores y decisión. Una repetición con ajustes se registra aparte.
- [x] Repetir `node --test tests/release.test.mjs`. Confirmar salida 0 y comprobar que las dos guías contienen comandos reproducibles y CI incluye el control de evidencia.
- [x] Revisar los archivos y crear el commit local.

```sh
git add tests/release.test.mjs README.md README.en.md docs/aceptacion.md docs/origen.md .github/workflows/check.yml
git diff --cached --check && git commit -m "docs: registra el piloto de Orbit Garantía y sus resultados reproducibles"
```

- [x] Después del commit, repetir la instalación desde una copia limpia siguiendo el anexo. Comparar IDs, estados, páginas y citas de ambas ejecuciones. Una diferencia en las latencias es esperable.

## Cómo interpretar la evaluación

La reserva contiene **30 preguntas con respuesta y 10 que requieren revisión**, ejecutadas con ambos métodos. Cinco combinaciones empresa/modelo tienen dos versiones cada una. Las negativas cubren empresa equivocada, modelo parecido, fechas sin vigencia, solapamientos y consultas fuera de alcance. Aparte se prueban perfiles deshabilitados, peticiones manipuladas, documentos ilegibles y fallos del modelo.

| Indicador | Cálculo o umbral |
| --- | --- |
| Recuperación de página | Documento, versión y página correctos antes de decidir si emitir cita, sobre 30 |
| Respaldo completo | Página correcta y cita esperada con metadatos y PDF correspondientes. Híbrido ≥ 27/30 |
| Fidelidad de las citas | Citas correctas entre las emitidas. Mostrar también las cantidades. Sin citas, no calcular proporción |
| Abstención | Diez revisiones con motivo correcto, sin PDF y sin fragmento, para cada método |
| Falsas revisiones | Preguntas respondibles que se derivaron a revisión, sobre 30 |
| Errores críticos | Cero cruces de empresa, citas sin respaldo, versiones incorrectas o decisiones de cobertura. Basta uno para bloquear |
| Rendimiento | Ordenar 40 tiempos por método. Tomar posiciones 20 y 38 para mediana y p95. Separar carga de E5. Coste de API local USD 0, sin estimación de consumo del equipo |

El control devuelve `0` si cumple, `1` por una regresión o meta incumplida y `2` por evidencia inválida. El escenario de 27 citas correctas y tres revisiones pasa solo si los diez negativos y el resto de los controles pasan. Una cita equivocada en una positiva puede bloquear aun con 29 aciertos.

**Qué se puede concluir.** La línea base usa coincidencia de términos y el híbrido incorpora expansión de vocabulario y E5. Se está comparando el sistema completo. Para atribuir una mejora a los vectores, repetir en otra iteración con un tercer método de expansión sin E5. La búsqueda manual dentro de un PDF es una referencia humana adicional. Un tiempo de respuesta de Node no mide el tiempo que tarda el vendedor.

## Prueba de mostrador posterior

1. Conseguir autorización para usar manuales de una marca y acordar qué fecha determina la política. Dos personas de posventa revisan las etiquetas sin ver el resultado del programa.
2. Preparar dos grupos de consultas nuevas de dificultad comparable. Alternar el orden de búsqueda manual y asistida para reducir el efecto de aprendizaje.
3. Registrar segundos desde la pregunta hasta mostrar la página correcta, errores de versión, revisiones injustificadas y abandonos. Calcular la mediana por persona y comparar solo tareas equivalentes. No convertir una respuesta rápida errónea en un ahorro.
4. Priorizar el método más simple si iguala al híbrido. Verificar el uso en una segunda semana antes de ampliar marcas. Un borrador generativo se evaluaría contra el fragmento exacto con una revisión independiente de cada afirmación.

### Cierre del piloto local

- [x] Confirmar el aislamiento con los tres perfiles y el recorrido de 90 segundos en móvil y escritorio.
- [x] Comprobar `git status --short` y `git ls-files .models runs private node_modules` vacíos. Registrar el commit evaluado y las huellas.
- [x] Documentar cualquier fallo de la primera corrida, incluso si luego se corrige. Los datos ya consultados sirven para regresión. Para generalización hay que reservar preguntas nuevas.
- [x] Mantener el repositorio independiente, sin publicar. Ningún paso de este plan necesita renombrar, mover o desplegar Orbit Pliego u Orbit Repuesto.
