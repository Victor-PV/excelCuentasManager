# Gastos frecuentes en Nuevo

## Objetivo
Registrar un gasto habitual sin escribir: abrir la app, tocar el gasto frecuente, Guardar y Enviar, sin teclado. Es para el propio usuario, en el móvil y con una mano. Hoy un gasto cuesta unos 5 toques y dos textos.

Layout de prueba: `.claude/requirements/gastos-frecuentes-layout.html` (datos inventados, orientativo; mandan estos requisitos).

## Requisitos funcionales

### Sección "Frecuentes" en Nuevo
- RF1: En Nuevo, solo con tipo Gasto, aparece una sección "Frecuentes" dentro de la barra inferior fija, encima de la cantidad. Así se ve siempre sin desplazarse, también en pantallas bajas.
- RF2: La sección es una sola fila de botones con desplazamiento horizontal.
- RF3: Cada botón muestra el icono de la categoría, el concepto (recortado con puntos suspensivos si no cabe) y el importe debajo.
- RF4: Tocar un botón rellena concepto, categoría e importe, sustituyendo lo que hubiera. La fecha elegida no cambia.
- RF5: Tocar un botón no abre el teclado, no envía y no abre la confirmación. Todo queda editable después.
- RF6: El botón queda marcado mientras el concepto y la categoría del formulario coincidan con los suyos (con la misma normalización de RF9). Cambiar solo el importe no lo desmarca.
- RF7: Sin frecuentes (sin token, sin copia de datos o sin repetidos) la sección no aparece y no deja hueco.
- RF8: Si la lista cambia mientras se rellena el formulario, no altera lo escrito. No hay indicador de carga.

### Cálculo de frecuentes
- RF9: Dos movimientos son el mismo frecuente si tienen el mismo `tipoGasto` y el mismo concepto ignorando mayúsculas, tildes y espacios sobrantes. Se muestra el texto del más reciente. Los conceptos vacíos no cuentan.
- RF10: Solo cuentan los gastos cuyo `tipoGasto` está en el catálogo actual. No entran ingresos ni inversión.
- RF11: Criterio: el frecuente aparece con al menos 3 movimientos en el mes actual y los dos anteriores. Máximo 8 botones.
- RF12: Orden: por número de movimientos, de mayor a menor. A igualdad, el más reciente primero.
- RF13: Importe: el del movimiento más reciente del frecuente. "Más reciente" = mayor fecha. Un movimiento con `dia` null cuenta como el último de su mes. A igualdad de fecha, se toma el último en el orden de la copia, de forma que el resultado sea estable mientras la copia no cambie.
- RF14: Los movimientos con importe no mayor que 0 se descartan del todo: no cuentan para la frecuencia ni para el importe.
- RF15: Cambio de año: en enero y febrero la ventana incluye meses del año anterior. Si la copia de ese año no está disponible, se calcula con lo que haya.

### Datos y refresco
- RF16: Los frecuentes se calculan con las copias locales por año que ya existen (`api-cuentas-registros-<año>`), al momento y sin conexión.
- RF17: Refresco en segundo plano del año actual al abrir la app con token y tras guardar un movimiento con éxito. En enero y febrero, también el año anterior si no hay copia.
- RF18: El refresco falla en silencio: sin aviso ni bloqueo de la pantalla.

### Envío
- RF19: La confirmación antes de enviar se mantiene (decisión del 2026-12-18). Deshacer es otra tarea.
- RF20: Al enviar se usa el `tipoGasto` del catálogo, y el concepto es el texto del frecuente. La app le quita los espacios de los extremos, como hasta ahora.
- RF21: Mientras se envía, los botones de frecuentes quedan deshabilitados como el resto del formulario.
- RF22: Tras guardar con éxito se comporta como hoy: se vacían cantidad y concepto; tipo, fecha y categoría se mantienen.

### Accesibilidad y gestos
- RF23: Cada botón tiene como nombre accesible "concepto, importe, categoría" y expone su estado marcado.
- RF24: La fila tiene la marca `data-no-deslizar`: deslizarla no cambia de pantalla.

## Requisitos no funcionales / restricciones
- RNF1: No cambia el payload del POST, ni los valores de `tipoGasto` ni de `mes`, ni la clave del token, ni el Apps Script (ver [contracts.md](../knowledge/contracts.md)).
- RNF2: No se crea ninguna clave nueva en `localStorage`. Se reutiliza la de las copias por año y su validación ya existente.
- RNF3: No hay dependencias nuevas. Tema claro, con las variables de `src/style.css`.
- RNF4: Botones de frecuentes de al menos 44 px de alto.
- RNF5: La sección hace la barra inferior unos 80 px más alta. En pantallas bajas (667 px) el resto del formulario se desplaza por detrás; al enfocar Concepto, la barra no puede taparlo, tampoco con el teclado abierto.
- RNF6: Los refrescos añaden peticiones `GET endpoint=records` fuera de Registros. Usan el mismo contrato (sin `mes`, sin cabeceras) y el token viaja en la URL, como ya se acepta (RNF10 de la pantalla de Registros).
- RNF7: Ninguna de estas peticiones escribe nada en la hoja.

## Fuera de alcance
- Quitar la confirmación o añadir deshacer.
- Cola offline o envío diferido.
- Fijar, ocultar u ordenar frecuentes a mano.
- Frecuentes de ingresos o inversión.
- Autocompletar al escribir el concepto.
- Detección del gasto al pagar.
- Envío automático.

## Preguntas abiertas
Las marcadas con [P] llevan la propuesta por defecto, que es la que se recoge arriba. El usuario aún no la ha validado.

1. [P] Confirmación antes de enviar: se mantiene (RF19). Propuesta: sí.
2. [P] Gestión manual de frecuentes (fijar, ocultar, ordenar): no. Se calculan solos. Propuesta: no.
3. [P] Criterio de 3 movimientos en 3 meses, máximo 8, orden por número y después por el más reciente. Propuesta: tal como está en RF11 y RF12.
4. [P] Importe: el del movimiento más reciente, no el más repetido. Propuesta: el más reciente.
5. [P] Refresco: al abrir la app con token, tras guardar con éxito, y en enero y febrero el año anterior si no hay copia. Propuesta: sí.
6. [P] Espacio: la barra inferior crece unos 80 px. En pantallas bajas (667 px) hay que desplazarse para ver Concepto; en las de 812 px cabe todo. Las categorías disponen de menos hueco para crecer (decisión del 2026-12-18). Propuesta: aceptarlo. Con la fila fuera de la barra, en 667 px quedaba oculta y había que desplazarse para usarla.

## Viabilidad
**Viable con matices.**

Motivo:
- No hay nada nuevo en el back: los datos ya están en las copias por año (`records`), y el patrón de copia y de validación ya existe.
- Lo único nuevo es el cálculo sobre esas copias y la sección en Nuevo.

Riesgos:
- **Sin copia no hay frecuentes**: si el usuario no ha entrado nunca en Registros en el año actual, la sección no sale. El refresco de RF17 lo mitiga, pero hay que probarlo.
- **Espacio en la pantalla** (pregunta 6): en móviles bajos queda menos formulario a la vista, sobre todo con el teclado abierto. Hay que probarlo en un móvil real.
- **Refactor en curso**: a 2026-12-22 hay cambios sin confirmar del refactor de legibilidad (`refactor-legibilidad.md`) que reorganizan el formulario. Conviene terminarlo antes de planificar esta tarea.
- **Reglas de cálculo**: ventana de tres meses, enero y febrero, normalización de conceptos, `dia` null y empates. Son fáciles de equivocar, así que conviene cubrirlos con pruebas.
- **Peticiones extra** fuera de Registros (RNF6): cambian el comportamiento que documenta `features.md`, que hoy dice que Registros vuelve a pedir al entrar.
- **Orden dentro del día** no garantizado por el servidor (RNF11 de Registros): el importe de un frecuente puede cambiar si hay dos movimientos el mismo día, hasta que la copia se actualiza.

## Zona afectada (orientativo)
- Formulario de Nuevo (`src/components/MainForm.vue` y las piezas en que lo divida el refactor en curso): sección de frecuentes y rellenado.
- `src/registros.ts`: lectura y copia por año, que se reutilizan para el cálculo y el refresco.
- `src/catalogo.ts`: catálogo de `tipoGasto` y categorías, para filtrar los gastos y pintar icono y nombre.
- Un módulo nuevo de cálculo de frecuentes, probablemente con sus pruebas.
- `src/App.vue`: sin cambios previstos; hay que comprobar que la fila respeta `data-no-deslizar`.
- `src/style.css`: variables de color y tamaño.
- `.claude/knowledge/`: `features.md` (Nuevo y datos), `decisions.md` (nueva entrada), `README.md` (fecha). `contracts.md` solo si cambia el uso de las copias.

## Criterios de aceptación
- CA1: `npm run build` termina sin errores de tipos ni de compilación.
- CA2: Sin token, sin copia o sin repetidos, la sección Frecuentes no aparece y no deja hueco.
- CA3: Tocar un frecuente rellena concepto, categoría e importe; la fecha no cambia; no se abre el teclado, no se envía y no se abre la confirmación.
- CA4: Tras tocarlo, el botón aparece marcado. Cambiar solo el importe lo mantiene marcado; cambiar el concepto o la categoría lo desmarca.
- CA5: Un concepto con 2 movimientos en los 3 meses no aparece; con 3 sí. Como máximo se muestran 8, ordenados como en RF12.
- CA6: "Mercadona", "mercadona " y "MERCADONA" cuentan como uno. Se muestra el texto del más reciente.
- CA7: Un movimiento con `tipoGasto` que no está en el catálogo, o un ingreso o inversión, no genera frecuente.
- CA8: El importe es el del movimiento más reciente. Un movimiento con importe 0 no cuenta para nada (RF14).
- CA9: En enero, con copia del año anterior, se cuentan los meses de los dos años. Sin esa copia, se calcula con lo que hay y sin error.
- CA10: Con copias guardadas y sin red, la sección aparece y funciona.
- CA11: Tras guardar con éxito, la copia del año se actualiza en segundo plano y la lista se recalcula.
- CA12: Si el refresco falla, no aparece ningún aviso y el formulario sigue usable.
- CA13: El envío es el mismo payload de hoy. El concepto es el texto del frecuente y el `tipoGasto` es el del catálogo. Ningún valor de `tipoGasto`, `mes` ni la clave del token cambia.
- CA14: Mientras se envía, los botones de frecuentes están deshabilitados.
- CA15: Deslizar la fila de frecuentes no cambia de pantalla. La barra inferior y Registros siguen igual.
- CA16: Con 667 px de alto, Frecuentes, cantidad y Guardar se ven sin desplazarse, y al enfocar Concepto se ve entero. Con 812 px y Ajustes cerrado, se ve todo sin desplazarse.
- CA17: Cada botón tiene como nombre accesible "concepto, importe, categoría" y expone su estado marcado.
- CA18: Ningún botón de la sección mide menos de 44 px de alto.
- CA19: En `.claude/knowledge/` quedan actualizados `features.md` (sección Frecuentes y refresco), `decisions.md` (nueva entrada con lo aprobado) y `README.md` (fecha de verificación). El cambio de knowledge va en el mismo cambio que el código.
- CA20: No hay cambios en el Apps Script, ni en el `endpoint` existente, ni en las claves de `localStorage`.
