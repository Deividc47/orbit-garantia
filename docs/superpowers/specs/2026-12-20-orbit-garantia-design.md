# Orbit Garantía · Diseño del piloto 05

20 de diciembre de 2026 · Orbit · Posventa de climatización en República Dominicana

## La decisión de producto

Un encargado de posventa necesita localizar qué documento exige la política correspondiente a una compra. Introduce el modelo, la fecha de compra y la pregunta. Orbit Garantía muestra un fragmento literal con la versión, la vigencia y la página del PDF, o explica por qué debe revisarlo un supervisor.

La primera entrega es un buscador de evidencia local. No determina cobertura, plazos legales ni procedencia de reclamos. Tampoco aprueba devoluciones, envía mensajes o modifica sistemas del cliente. La fecha de compra como criterio de selección es una convención de los datos ficticios que deberá validar cada negocio.

## Orbit como suite

El nombre comercial empieza siempre por Orbit. El identificador técnico de cada módulo permanece estable, aunque cambie el nombre del repositorio.

| Nombre comercial | Identificador | Tarea que el cliente puede elegir | Repositorio |
| --- | --- | --- | --- |
| Orbit Pliego | `pliego` | Comparar el cierre de dos pliegos | [Pliego al Día](https://github.com/Deividc47/pliego-diff-rd) |
| Orbit Repuesto | `repuesto` | Encontrar referencias de catálogo | [Repuesto Correcto](https://github.com/Deividc47/repuesto-correcto) |
| Orbit Garantía | `garantia` | Consultar la política de una compra | `orbit-garantia`, repositorio local independiente |

Un cliente podría elegir solo Garantía. Otro podría combinar Repuesto y Garantía. El personal configura la selección al instalar cada módulo. En el piloto se demuestra que Garantía funciona sola y que, si no está habilitada, su API y sus documentos son inaccesibles. Los otros productos siguen funcionando como hoy. La selección no concede acceso a sus servicios automáticamente.

**Secuencia de transición.** Primero acordar nombres y contrato de activación. Después, en cambios separados, incorporar «Orbit Pliego · antes Pliego al Día» y «Orbit Repuesto · antes Repuesto Correcto» en interfaz, README y metadatos de cada producto. Mantener las URL de GitHub y verificar enlaces, pruebas y protecciones antes y después. Con dos módulos adaptados, evaluar un selector común. Los nombres de Orbit API, Orbit Eval y Alcance Voz permanecen intactos. No se modifican los cinco proyectos en esta entrega.

Un portal central, cuentas compartidas, facturación, licencias en línea y despliegue multiempresa quedan fuera del piloto. La configuración local demuestra la selección comercial y el aislamiento lógico, sin prometer control de acceso de producción.

## Recorrido de ejemplo

Datos inventados. Empresa Norte, modelo `AC-12`. La versión 1 termina el 31 de diciembre de 2025 y la versión 2 empieza el 1 de enero de 2026.

| Situación | Qué debe ocurrir |
| --- | --- |
| Compra del 15 de enero de 2026. «¿Qué comprobante debo presentar?» | Mostrar la cita «Presente la factura de compra y el número de serie.», versión 2 y página 2 con el PDF visible |
| La versión 1 repite literalmente la pregunta y pide solo el recibo | Nunca entra al ordenamiento de una compra de 2026 |
| Falta la fecha, hay dos políticas aplicables o no hay respaldo | Pedir el dato o mostrar «Revisión de posventa» y el motivo. Dejar en blanco cita y PDF |
| La empresa Sur usa el mismo modelo con otra política | No cargar sus páginas en la sesión de Norte, aunque el navegador lo solicite |
| El cliente solo eligió Pliego | No montar las rutas de Garantía ni cargar documentos o vectores |

## Contrato y arquitectura

1. **Configuración de instalación.** Un proceso en `127.0.0.1` trabaja con un solo perfil validado al arrancar. Empresa e identificadores habilitados vienen del servidor. La petición admite exclusivamente modelo, fecha de compra ISO, pregunta y método. El cliente no selecciona empresa, archivo o vigencia mediante parámetros.
2. **Registro documental.** Diez PDF sintéticos con texto seleccionable y un registro revisado de propietario, modelo exacto, versión, inicio, fin inclusivo, identificador y hash de archivo. Las entradas no se publican como carpeta estática. Validar archivo, fecha civil, modelo y empresa antes de interpretar contenido. Solo una versión válida puede entrar en la búsqueda. Un solapamiento provoca revisión.
3. **Recuperación.** PDF.js conserva páginas físicas numeradas desde 1. Para este piloto cada cláusula está completa en una página, con encabezado y párrafo identificables. Comparar una búsqueda léxica reproducible con otra que combina léxico y E5 local. Ningún método recibe otras versiones. Si el documento está dañado, protegido, sin texto, tachado o tiene señales contradictorias, revisar. Tampoco producir cita si la evidencia es débil o hay empate ambiguo.
4. **Respuesta.** Una cita reproduce texto de una única página, normalizando solamente espacios y saltos de línea. La interfaz identifica documento, modelo, fecha, versión y página, muestra el PDF correspondiente y limpia resultados anteriores al cambiar de consulta. El visor obtiene únicamente el documento autorizado asociado al resultado. No se emite texto inventado ni se conservan preguntas en registros.
5. **Revisión.** Mostrar un motivo concreto y la indicación de consultar con posventa. No enviar nada. Si falta E5, permitir buscar explícitamente por palabras. Invalidar la evaluación híbrida cuando falte el modelo real.

**Alternativas.** Una búsqueda manual dentro del PDF sirve como referencia de tiempo. El buscador léxico ofrece una comparación automatizable. La búsqueda híbrida puede reconocer paráfrasis con la misma trazabilidad. La redacción generativa queda para una comparación posterior, solo si mejora el trabajo del vendedor frente a mostrar el fragmento. Se comunicará como recuperación con citas hasta contar con esa medición.

## Reutilización verificada

| Origen local | Reutilizar | Ajuste necesario |
| --- | --- | --- |
| Orbit API · `67e92c1` | `src/pdf-envelope.mjs` y el criterio de revisión humana de `src/evaluation-review.mjs` | Verificar estructura y separar errores de recuperación de errores de fidelidad |
| Alcance Voz · `f3ede9d` | Estados de duda y confirmación de `public/review.mjs` | Pedir precisión o revisión de posventa, sin decidir cobertura |
| Orbit Eval · `fbc97eb` | Validación de resultados por ID y salidas de `scripts/check.mjs` | Evaluar documento, versión, página y cita con una clave independiente |
| Pliego al Día · `474d111` | `public/reader.mjs`, visor, cancelación y muestras PDF | Extraer cláusulas por página y cancelar la vista previa anterior |
| Repuesto Correcto · `5bdba14` | `src/model.mjs` y `scripts/model.mjs`, búsqueda híbrida y pruebas de regresión | Filtrar vigencia en vez de medidas. Calibrar en preguntas de desarrollo. No trasladar el léxico de piezas ni su umbral |

Cada instalación debe funcionar sin repositorios vecinos. El validador de Orbit API y el incluido en Pliego al Día son idénticos. Basta una copia documentada.

## Aceptación y decisión

Congelar por separado las preguntas, la clave y las huellas de los PDF. Reservar 30 consultas con respuesta y 10 sin evidencia suficiente. Usar ejemplos distintos para ajustar vocabulario, pesos y umbrales. Las pruebas de instalación y de archivos defectuosos complementan las 40 consultas.

- **Recuperación.** Medir por método cuántas de las 30 positivas identifican el documento, versión y página esperados antes de mostrar el texto.
- **Fidelidad.** Comprobar que la cita está en la página presentada y respalda la pregunta según la clave. Exigir al híbrido al menos 27/30 respuestas correctas y completas. Un fragmento literal irrelevante cuenta como fallo.
- **Abstención.** Exigir 10/10 revisiones justificadas sin cita en cada método. Una caída del servidor no cuenta como abstención.
- **Bloqueo.** Cero cruces de empresa, políticas fuera de vigencia, citas inventadas, atribuciones falsas o decisiones de cobertura. Un fallo crítico invalida el control aunque se alcance la meta promedio.
- **Operación.** Medir latencias p50 y p95, preparación del modelo, falsos rechazos y costo de API. Verificar en Chromium escritorio y móvil lo que el vendedor realmente ve. Incluir una prueba que fuerce un documento antiguo con gran similitud.
- **Decisión de negocio.** Comparar tiempo y errores frente al PDF manual con consultas equivalentes. Si el híbrido empata con palabras, priorizar el sistema más simple. Antes de ampliar el piloto, repetir con manuales autorizados y comprobar que el equipo vuelve a usarlo en una segunda semana.

El informe del portafolio estima 33–44 horas para este piloto. La planificación separará el esfuerzo del producto y el trabajo posterior de transición de marca. Este documento no autoriza publicación ni cambios en los repositorios existentes.
