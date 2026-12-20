# Calibración de desarrollo

Se evalúan las tres secciones de manual y una pregunta sin respaldo. El peso léxico
inicial es 0,55, el mínimo híbrido 0,45 y la diferencia mínima 0,035.
Los valores sirven para iniciar las pruebas. No representan probabilidades.
El léxico se expande solo en el método híbrido. La diferencia frente a palabras
mide el sistema completo y no permite atribuirla por sí sola a E5.

Con E5 q8 local y 384 dimensiones, `npm run test:offline` bloquea fetch y comprueba
estas consultas de desarrollo sobre tres párrafos de prueba.

| Pregunta | Página | Puntuación aproximada |
| --- | ---: | ---: |
| ¿Qué papel guardo? | 2 | 0,579 |
| ¿Dónde acudo? | 3 | 0,486 |
| ¿Cuál imagen sirve? | 4 | 0,593 |

Se conservan los tres parámetros iniciales. Una pregunta sobre precio va a revisión.
Se restringió el vocabulario a comprobante, lugar de recepción y registro fotográfico
porque preguntas sobre el horario de un centro recuperaban su ubicación. Esto sacrifica
cobertura en variantes de lenguaje y no garantiza comprensión de cualquier pregunta.
La búsqueda por palabras exige algún solapamiento, el mismo margen entre páginas y el
mismo control temático. Ambas comprueban que el cuerpo respalde el tema.
