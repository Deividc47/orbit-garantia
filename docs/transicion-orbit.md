# Orbit · Transición a una suite por módulos

20 de diciembre de 2026 · Decisión de marca aprobada · [Diseño de Orbit Garantía](superpowers/specs/2026-12-20-orbit-garantia-design.md) · [Plan del piloto](superpowers/plans/2026-12-20-orbit-garantia.md)

## Qué elige el cliente

Orbit es el nombre de la suite. Cada módulo resuelve una tarea y se presenta con **Orbit + sustantivo en singular**. El descriptor explica el resultado concreto. La persona que lo contrata puede comenzar con una sola tarea.

| Nombre para ventas y producto | Pregunta del comprador | Qué se entrega | ID estable |
| --- | --- | --- | --- |
| **Orbit Pliego** | ¿Cambió la fecha de entrega de ofertas? | Comparación y citas de dos versiones | `pliego` |
| **Orbit Repuesto** | ¿Qué referencia corresponde a esta descripción? | Hasta tres candidatos del catálogo con sus medidas | `repuesto` |
| **Orbit Garantía** | ¿Dónde está escrita la política para esta compra? | Fragmento, versión y página, o revisión por posventa | `garantia` |

La primera propuesta comercial para un distribuidor de climatización sería probar **Orbit Repuesto + Orbit Garantía**. El mostrador consulta el catálogo y posventa localiza políticas. Si ese distribuidor participa en licitaciones, puede añadir Orbit Pliego. Su utilidad se valida por separado. Una referencia de repuesto no identifica por sí sola un modelo con garantía.

| Perfil ilustrativo | Módulos elegidos | Qué debe poder hacer en el piloto 05 |
| --- | --- | --- |
| Posventa Norte | Garantía | Consultar solo manuales de Norte, sin instalar otros módulos |
| Distribuidor Sur | Repuesto y Garantía | Abrir Garantía con manuales de Sur. Repuesto mantiene su instalación independiente |
| Proveedor Este | Pliego | La aplicación de Garantía permanece deshabilitada y no carga documentos |

Las combinaciones son ejemplos comerciales. Ninguna presupone que exista ya una suscripción, un portal o una conexión entre módulos.

## Contrato de instalación v1

El responsable de instalación traduce la elección del cliente a un perfil local. Una selección nueva reemplaza la lista anterior, se valida al reiniciar y se prueba con una consulta autorizada y otra denegada. El cliente no puede pasar otra empresa en el formulario.

```json
{"schema":1,"company":"sur","modules":["repuesto","garantia"]}
```

- `company` es una clave estable de instalación, independiente del nombre comercial y de las rutas físicas. La demo usa perfiles ficticios. Cada proceso recibe uno solo.
- `modules` es una lista sin repetidos, con IDs conocidos. Una lista vacía no habilita nada. Perfil ausente, esquema desconocido, empresa inexistente o ID inválido impiden iniciar la aplicación. La demo empaquetada puede elegir explícitamente el perfil Norte al ejecutar `npm start`.
- Cada módulo decide en el servidor si está habilitado antes de montar sus rutas, cargar datos y preparar modelos. Ocultar un botón no protege las rutas. Una selección de dos módulos no da acceso automático a los documentos del otro.
- La instalación individual es el límite de la demo. Un administrador del equipo puede cambiar los archivos. Antes de compartir una instalación real entre empresas habrá que diseñar identidad, permisos, almacenamiento separado y auditoría.
- No se almacenan datos comerciales, nombres de personas, claves ni rutas privadas en los perfiles versionados. Las configuraciones reales se mantienen fuera de Git.
- La integración posterior puede intercambiar `modelo` después de confirmación humana. El SKU de un capacitor y el modelo del equipo seguirán siendo campos distintos. No se copiarán preguntas, fechas, archivos ni decisiones automáticamente.

## Transición y compatibilidad

| Producto de origen | Nombre visible durante la transición | Ubicación que se conserva |
| --- | --- | --- |
| Pliego al Día | Orbit Pliego · antes Pliego al Día | [Deividc47/pliego-diff-rd](https://github.com/Deividc47/pliego-diff-rd) |
| Repuesto Correcto | Orbit Repuesto · antes Repuesto Correcto | [Deividc47/repuesto-correcto](https://github.com/Deividc47/repuesto-correcto) |
| Garantía con fuente, idea 05 | Orbit Garantía | `orbit-garantia` local, sin publicación en esta etapa |

**Orbit API** y **Orbit Eval** mantienen su papel como herramientas para desarrolladores y calidad. **Alcance Voz** conserva su marca y su flujo de revisión. El cliente de Garantía no necesita comprar ni ejecutar estas herramientas. No se asigna otra marca a proyectos ajenos a esta decisión.

### Orden de adopción

| Fase | Cambio acotado | Evidencia para cerrar | Cómo volver atrás |
| --- | --- | --- | --- |
| 0 · Esta entrega | Documentar marca, IDs, perfiles e inventario | Los cinco repositorios de origen quedan sin modificaciones | Revisar el documento local |
| 1 · Piloto 05 | Incorporar el contrato solo en Orbit Garantía y probar los tres perfiles | Norte funciona sola, Sur no ve Norte y Este no puede consultar | Restaurar el perfil anterior y reiniciar |
| 2 · Orbit Repuesto | Un cambio de presentación y otro de activación en su repositorio actual | README bilingüe, título, capturas, perfil y pruebas de 150 respuestas | Revertir el cambio afectado sin alterar el CSV ni sus claves |
| 3 · Orbit Pliego | Repetir la adopción en el producto de licitaciones | Mantener citas, lectura de PDF, casos de cierre y controles existentes | Restaurar interfaz o adaptador del perfil |
| 4 · Selector común | Solo cuando dos módulos funcionen con el contrato y haya demanda conjunta | Un cliente con un módulo y otro con dos ven y abren solo lo habilitado | Conservar las entradas independientes |

**Fases 2 a 4 fuera del presupuesto del piloto.** Presentar primero el nombre nuevo y mantener el nombre histórico como referencia de búsqueda durante una versión. Revisar en el siguiente ciclo si sigue siendo útil. No renombrar los repositorios, paquetes, rutas, comandos, datos históricos, flujos ni identificadores de controles de GitHub por un cambio visual.

### Lista para cada migración posterior

- [ ] Registrar URL, rama predeterminada, comandos de arranque, enlaces de portafolio y nombre exacto de cada control obligatorio.
- [ ] Actualizar título, encabezados, favicon si corresponde, etiquetas accesibles, README en ambos idiomas, capturas y descripción comercial. Conservar nombres históricos en evidencias fechadas.
- [ ] Comprobar que los enlaces antiguos y las insignias siguen funcionando. Mantener el nombre técnico del control protegido mientras exista una regla que lo exija.
- [ ] Probar en una copia limpia el módulo aislado, la combinación de módulos y la retirada de acceso. Verificar las rutas directamente, no solo el menú.
- [ ] Hacer pasar el conjunto anterior de pruebas y provocar una regresión controlada en una rama temporal. Verificar que se bloquea y que la restauración vuelve a pasar.
- [ ] Medir tiempo de tarea y errores por módulo. Evitar condicionar la compra de uno a la instalación de los demás.

## Límite del primer piloto

El primer producto con la marca nueva será Orbit Garantía. La entrega presente deja el plan y la transición en el repositorio local. Los pasos anteriores describen trabajo futuro. Las URL anteriores siguen siendo las referencias públicas de los productos existentes.
