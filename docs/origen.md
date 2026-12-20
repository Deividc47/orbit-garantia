# Procedencia de Orbit Garantía

| Proyecto de Deivid Castillo | Componente reutilizado o adaptado |
| --- | --- |
| [Orbit API](https://github.com/Deividc47/orbit-api-tester) · `67e92c1` | [Validación de PDF](../src/pdf-envelope.mjs) y criterios de revisión |
| [Alcance Voz](https://github.com/Deividc47/alcance-voz) · `f3ede9d` | Tratamiento de datos incompletos e intervención humana |
| [Orbit Eval](https://github.com/Deividc47/orbit-eval) · `fbc97eb` | Validación de resultados por identificador y códigos de salida |
| [Pliego al Día](https://github.com/Deividc47/pliego-diff-rd) · `474d111` | Generación de documentos de ejemplo, extracción por página y cancelación del visor |
| [Repuesto Correcto](https://github.com/Deividc47/repuesto-correcto) · `5bdba14` | [Preparación de E5](../scripts/model.mjs) y [adaptador de inferencia](../src/model.mjs) |

El [modelo base multilingual-e5-small](https://huggingface.co/intfloat/multilingual-e5-small) se utiliza mediante la [distribución ONNX de Xenova](https://huggingface.co/Xenova/multilingual-e5-small/commit/761b726dd34fb83930e26aab4e9ac3899aa1fa78). La instalación verifica las huellas SHA-256 de cuatro archivos. Los pesos quedan fuera de Git. La inferencia usa la variante q8 en CPU.

Los [manuales de muestra](../scripts/samples.mjs) y las [preguntas de evaluación](../scripts/reserve.mjs) son ficticios. Los PDF ya están incluidos en el repositorio. Para reproducir la evaluación se usan las versiones fijadas en el [manifiesto](../eval/manifest.sha256).
