# Orbit Garantía · Evaluación sintética

Motor d99d09429dc8e317fcad389e9b80b84ce6bf00b6 · E5 761b726dd34fb83930e26aab4e9ac3899aa1fa78 · v22.23.4 darwin arm64
Preparación por empresa en ms {"norte":678.049625,"sur":527.905833}
Ajustes {"lex":0.55,"min":0.45,"gap":0.035}

| Método | Página /30 | Citas correctas /30 | Correctas / emitidas | Revisiones /10 | Falsas revisiones | p50 ms | p95 ms |
|---|---:|---:|---:|---:|---:|---:|---:|
| literal | 22 | 16 | 16/16 | 10 | 14 | 8.47 | 13.16 |
| hibrido | 29 | 29 | 29/29 | 10 | 1 | 14.56 | 33.95 |

Salida 0 · Errores críticos 0
Costo de API USD 0. Sin estimación del cómputo local.
Sin aciertos no se calcula costo unitario. Corpus sintético sin validación comercial.
Comparar tiempos con posventa.

## Qué significa la primera medición

El umbral de 27 citas completas se superó en dos casos. Las 29 citas emitidas por el híbrido coincidieron con la fuente esperada. Una revisión innecesaria redujo la cobertura a 29/30. El control compara documento, versión, página, modelo, fechas, cita y huella del archivo. «Página» mide la primera candidata antes de abstenerse, de ahí que palabras localice 22 páginas y entregue 16 respuestas.

El caso G18 preguntó «¿Debo adjuntar alguna fotografía?». El vocabulario no admite «alguna» y detuvo la búsqueda antes de clasificar páginas. [N24V2, página 4](../data/N24V2.pdf#page=4) sí contiene la respuesta. Se conserva el fallo para estimar el coste de las abstenciones. Las otras diez revisiones de cada método coincidieron con su motivo y carecían de texto y PDF.

La comparación mide dos sistemas completos. El híbrido combina expansión de términos y vectores. Un tercer método con la misma expansión y sin E5 permitiría separar esos efectos. La pregunta de G04 coincide con la demostración prevista en el diseño, con otra fecha. Hay plantillas y preguntas afines, así que este conjunto de regresión no permite estimar la precisión con clientes nuevos.

Los tiempos miden la consulta dentro de Node tras calentar el motor. Incluyen leer y verificar el PDF, excluyen el navegador y la intervención humana. La mediana y el p95 son las posiciones 20 y 38 entre 40 observaciones por método. Los costes por respuesta correcta en API externa son de USD 0 en ambos modos.

## Cómo reproducirlo

- La primera corrida se guardó en `runs/primera.json` en el equipo original. `npm run check` escribe `runs/resultado.json` en cada ejecución íntegra. Estos informes locales excluyen los bytes PDF y se omiten de Git.
- El [manifiesto](../eval/manifest.sha256) tiene SHA-256 `d44267c8467b7655aaa19975a0a08e6b16a77af28b6834e8be9f06dd5112be15`. Verifica las trece entradas con `shasum -a 256 -c eval/manifest.sha256`. Los generadores de muestras se usaron una vez. Regenerar los archivos puede cambiar sus huellas.
- La [edición anterior](../data/N12V1.pdf#page=4) repite literalmente la pregunta. En 2026 la selección exige [la página 2 de Norte](../data/N12V2.pdf#page=2) o [la página 2 de Sur](../data/S12V2.pdf#page=2) según la instalación. Se verificó también el 404 de Este.
- En la repetición de regresión `72b18f7` se exigió que una pestaña anterior recargue la instalación, se derivaron a revisión solicitudes de direcciones o identificadores sin respaldo y se bloqueó cualquier traza de búsqueda en políticas solapadas. Resultado de nuevo 29/30 y 16/30, con diez revisiones justificadas en cada modo y cero errores críticos. Se conservaron preguntas, clave, pesos y umbrales.

## Decisión

El piloto supera el control sintético y permite una demostración supervisada. Antes de usarlo en un mostrador hacen falta manuales autorizados, una regla de vigencia confirmada por la empresa y preguntas nuevas etiquetadas por dos personas. Alternar consultas manuales y asistidas de dificultad equivalente, comparar el tiempo hasta la página correcta y registrar errores, revisiones y abandonos. Verificar uso en una segunda semana antes de ampliar marcas o incorporar redacción generativa.

## Reproducción independiente

En `08950a9` se instaló un clon local limpio con `npm ci`, se descargaron los cuatro archivos verificados de E5 y se preparó Chromium. Pasaron las 19 pruebas de Node, la prueba sin conexión y los recorridos de Norte y Sur a 1360 y 390 px en el original y la copia. El control terminó con código 0 en ambos. Al excluir latencias, las 80 filas de la primera medición, el proyecto y el clon coincidieron en ID, método, estado, traza y respuesta guardada. Cada ejecución validó los PDF antes de omitir sus bytes del informe. También coincidieron el manifiesto, la revisión de E5 y los ajustes.

Al reiniciar el servidor, una pestaña antigua debe recargarse. El servidor compara el encabezado `X-Orbit-Instance` con el identificador del arranque insertado en el HTML. Si no coincide, devuelve 409 sin evidencia. Es una protección contra confusión de perfiles en el equipo local. Para una instalación compartida harían falta cuentas y autorización por usuario.

El [flujo de GitHub Actions](../.github/workflows/check.yml) repite los controles en Ubuntu. Las latencias de este informe corresponden al equipo local con macOS y Node 22.23.4.

## Comprobación en GitHub Actions

La [ejecución inicial en main](https://github.com/Deividc47/orbit-garantia/actions/runs/50685391374) pasó las 19 pruebas, las 80 respuestas, la inferencia sin red y los cuatro recorridos de Chromium. El híbrido logró 29/30 y palabras obtuvo 16/30. Ambos métodos derivaron los 10 casos dudosos y el evaluador registró cero errores críticos.

En la [solicitud de prueba](https://github.com/Deividc47/orbit-garantia/pull/1/files) se cambió únicamente la página devuelta para una cita híbrida del manual N12V2. La respuesta conservó el fragmento correcto, pero indicó la página 3 en lugar de la 2. La clave, los umbrales, los documentos y el flujo permanecieron intactos.

El [registro del control obligatorio](https://github.com/Deividc47/orbit-garantia/actions/runs/50685497892/job/156400549507) identifica `hibrido/G04` y muestra la salida 1. El híbrido consiguió 28/30 respuestas correctas. Cada método mantuvo 10/10 revisiones justificadas. Antes de cerrar la solicitud, GitHub informó `isDraft=false`, `mergeable=MERGEABLE` y `mergeStateStatus=BLOCKED`. El cambio se podía aplicar sin conflictos de Git, pero falló el requisito de fuentes. La solicitud se cerró sin fusionar.
