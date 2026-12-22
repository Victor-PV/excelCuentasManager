# Funcionalidades actuales

Verificado: 2026-12-22 · Código: [src/components/MainForm.vue](../../src/components/MainForm.vue), [src/components/RegistrosView.vue](../../src/components/RegistrosView.vue) y sus piezas (ver [architecture.md](architecture.md))

## Pantallas

Una barra fija en la parte inferior cambia entre las tres pantallas, en este orden: **Nuevo · Registros · Pendientes**. Lo escrito en el formulario se conserva al cambiar. La pestaña Pendientes lleva un número rojo con los movimientos sin guardar (pendientes y no guardados) cuando hay alguno ("99+" a partir de 100).

También se cambia deslizando en horizontal (dedo o arrastre con el ratón, en [useDeslizar.ts](../../src/composables/useDeslizar.ts)): hacia la izquierda va a la pantalla siguiente de la barra y hacia la derecha a la anterior, como si estuvieran una al lado de la otra.
- Tras 10 px se decide la dirección: si va más en vertical, es scroll y no hay gesto.
- Mientras se arrastra, la pantalla sigue al dedo; hacia un lado sin pantalla se mueve con resistencia (1/4).
- Al soltar cambia si se ha arrastrado al menos un 30 % del ancho o si ha sido un gesto rápido (≥ 50 px en < 300 ms); si no, vuelve a su sitio.
- El cambio, también desde la barra inferior, es una transición de 0,3 s: la que sale y la que entra se desplazan juntas, arrancando desde donde quedó el dedo. Sin animaciones si el sistema pide reducir movimiento.
- No empieza en campos de texto, en el diálogo de confirmar, en el desplegable del filtro ni en el de conceptos (marcados con `data-no-deslizar`) ni, con el dedo, a menos de 24 px del borde (ahí manda el gesto "atrás" del sistema). Con ratón, el clic que sigue a un arrastre se ignora.

- **Nuevo** (por defecto): el formulario para registrar un movimiento.
- **Registros**: consulta de los movimientos guardados (ver "Consultar movimientos").
- **Pendientes**: lo que no consta que esté en la hoja (ver "Pantalla Pendientes").

## Registrar un movimiento (Nuevo)

Pensada para usarse con una mano. De arriba abajo:

1. **Tipo**: Gasto (por defecto), Ingreso o Inversión, con un selector segmentado.
2. **Categoría**, solo si es un gasto. Por defecto, "Vida diaria" (o la primera de la lista si no existe). La lista y su orden vienen del backend; las filas van de abajo arriba, así que las primeras quedan junto al pulgar. Las categorías sin icono propio usan uno genérico:
   - Si caben todas sin que la pantalla haga scroll, se ven todas. Se mide (no hay un alto fijo): al cargar, al cambiar el tamaño de la ventana o el número de categorías, al abrir/cerrar Ajustes o el aviso, y al volver a la pantalla. Antes había un umbral fijo de 840 px y en algunos móviles (OnePlus 10 Pro como PWA, tras recargar) las filas empujaban el Concepto bajo la barra.
   - Si no caben, se ven 7 y "Más" muestra el resto; al elegir una, la lista se pliega y la elegida sigue a la vista.
   - El alto de la app sale de `window.innerHeight` (variable `--alto-ventana`, fijada en main.ts), no solo de `100dvh`.
3. **Fecha**: Hoy (por defecto), Ayer u Otra; "Otra" muestra un campo de fecha nativo.
4. **Concepto**, opcional. Si se deja vacío se guarda el nombre de la categoría (en Ingreso/Inversión, "Ingreso"/"Inversión"), que es también el placeholder del campo. Al escribir sugiere conceptos ya usados (ver "Sugerencias de concepto").
5. **Barra inferior fija**, al alcance del pulgar:
   - **Cantidad** en euros. Acepta coma o punto decimal y se redondea a 2 decimales. Tiene que ser mayor que 0.
   - **Botón "Guardar gasto / ingreso / inversión"**.

Al pulsar guardar se abre una ventana de **confirmación** con la cantidad, el concepto, la categoría (o el tipo) y la fecha. No se envía nada hasta pulsar "Enviar"; "Cerrar" vuelve al formulario sin perder lo escrito. Se pide también sin conexión.

Tras confirmar:
- Aparece arriba una tarjeta flotante que no bloquea el formulario. Se cierra con la X o deslizándola hacia cualquier lado (dedo o ratón): sigue al dedo y se desvanece; al soltar, si se ha arrastrado al menos 80 px o con un gesto rápido, sale volando hacia ese lado; si no, vuelve a su sitio. Como va fuera del marco de pantallas, deslizarla no cambia de pantalla.
  - **Éxito** (verde): cantidad en grande, concepto, categoría y fecha elegida para el movimiento (p. ej. "18 dic 2026"). Se cierra sola a los 6 s.
  - **Guardado en el móvil** (azul): si no hay red, la petición no llega o la respuesta no es válida. Mismos datos y "Se enviará al volver la conexión". Se cierra sola a los 6 s y el formulario se vacía como tras un guardado.
  - **Error** (rojo, mismo diseño): "No se ha podido guardar", el motivo y los datos que se intentaron guardar. Se queda hasta cerrarla o volver a enviar. Sale cuando el servidor lo rechaza: el formulario conserva lo escrito (se corrige, p. ej. el token, y se vuelve a guardar) y el movimiento **no** queda en la cola. El motivo es siempre legible: el que da el script o "El servidor no ha dicho por qué" (nunca "undefined").

Los importes se ven siempre con punto de miles y dos decimales ("1.450,00 €"), en Nuevo y en Registros.
- Si se ha guardado (en la hoja o en el móvil), se vacían la cantidad y el concepto; el tipo, la fecha y la categoría se mantienen para apuntar varios seguidos.
- Mientras se envía, el formulario queda deshabilitado.

## Sugerencias de concepto

- Desde 2 letras, el campo Concepto despliega hacia arriba hasta 5 conceptos ya usados del tipo elegido, por subcadena y sin distinguir mayúsculas, tildes ni espacios (la ñ es letra propia), con la coincidencia resaltada. Los más usados, y a igualdad los más recientes, quedan abajo, junto al campo.
- Elegir uno rellena el concepto y, en un gasto, su categoría (si sigue existiendo). No cambia cantidad ni fecha, ni envía nada.
- La ✕ de cada uno lo quita de la lista. Con teclado: flechas para moverse, Enter para elegir, Supr para quitar y Escape para cerrar.
- Se apunta un concepto cuando el movimiento queda en la hoja o en la cola; no si se rechaza ni si se dejó vacío.
- La primera vez que Registros descarga bien el año actual, se añaden sus conceptos (en enero, también los del año anterior). Solo una vez.
- La lista es de cada dispositivo, con un máximo de 500.

## Guardar sin conexión (cola)

- Cada movimiento confirmado se guarda primero en el móvil y después se envía. **Si se cierra la app durante "Enviando…"**, al abrirla sigue en la cola como pendiente y se reintenta: si el primer envío ya había llegado a la hoja, saldrá duplicado.
- Mientras haya movimientos sin guardar en la hoja, Nuevo y Registros muestran bajo la cabecera una franja azul ("Sin conexión · 2 pendientes", "2 pendientes de enviar", "1 no guardado") con "Ver". El que se está enviando en ese momento desde el formulario no cuenta.
- "Ver" lleva a la pestaña Pendientes.
- Los pendientes se envían solos, de uno en uno y en orden, al abrir la app, al volver a ella, al volver la red y después de un envío correcto. **Con la app cerrada no se envía nada.** Al enviarse, baja el contador sin más aviso.
- Si el servidor rechaza uno al enviarlo desde la cola (o su categoría ya no existe), queda como "No guardado", no se reintenta solo y no frena a los siguientes. Un fallo de red para la tanda.
- Se usa el token guardado en ese momento; sin token siguen pendientes. Fecha, concepto y cantidad son los confirmados.
- La cola sobrevive a cerrar la app. Si no se puede escribir en el móvil (sin espacio), se envía igualmente; si además el envío falla, sale la tarjeta roja y el formulario no se vacía.
- **No se controlan duplicados**: si el movimiento llegó a la hoja pero se perdió la respuesta, el reintento lo duplica y se borra a mano en la hoja.
- Límite: con la app abierta en dos pestañas, las dos pueden enviar el mismo movimiento.

## Pantalla Pendientes

- Cabecera "Pendientes" con "Reintentar todo" (si hay algo), que envía rechazados y pendientes en el orden de la cola, también sin conexión aparente.
- Debajo, una línea de estado: "Enviando…", "Sin conexión · se enviarán solos al volver la red", "No se ha podido enviar: motivo" o "Se enviarán solos". Sin token, al reintentar avisa "Falta el token: guárdalo en Ajustes.".
- **No guardados · N** (rechazados): icono, concepto, categoría y fecha, importe, motivo en rojo, "Reintentar" (solo ese) y "Descartar". Si vuelve a rechazarse se actualiza el motivo; si falla por red pasa a pendiente.
- **Pendientes de enviar · N**: igual, con el porqué en ámbar ("sin conexión", "sin respuesta (lento)" o "respuesta no válida") y solo "Descartar".
- Descartar se confirma en la propia fila. El que se está enviando pone "Enviando…" y no se puede descartar; mientras hay un envío de la cola en marcha no se puede pedir otro. El que se está enviando desde el formulario no aparece.
- Vacía: icono verde, "Todo está guardado en la hoja".

## Consultar movimientos (Registros)

Solo lectura. De arriba abajo:

1. **Título** con botones de buscar (ver "Búsqueda") y actualizar. El **selector de mes** (‹ Mes Año ›) va abajo, fijo justo encima de la barra de pantallas, para usarlo con el pulgar. Al entrar se sitúa en el mes actual; las flechas cambian de año sin límite. En la vista Año el selector muestra solo el año y las flechas cambian de año (se conserva el mes). Si se está en otro mes, aparece un botón flotante "Mes actual" abajo a la derecha, sobre el selector, que vuelve al mes de hoy (y pide ese año si había cambiado). En la vista Año el botón se llama "Año actual" y solo aparece si el año mostrado no es el de hoy; hace lo mismo.
2. **Tres tarjetas** del mes (en Movimientos y Desglose): Gastos, Ingresos e Invertido. Al tocar una, se ve su lista filtrada. Bajo cada importe, la comparación con el mes anterior (ver "Comparación con el mes anterior").
   - Debajo, **una línea de balance** (no se toca), visible en Movimientos y Desglose: "Balance +380,00 €" (ingresos − gastos − inversión) y "Ahorras el 38 %" ((ingresos − gastos) / ingresos: la inversión cuenta como ahorro). Sin ingresos: "sin ingresos este mes". Cifras en verde, o en rojo si son negativas. El filtro no la cambia.
3. **Selector** Movimientos / Desglose / Año.
4. **Movimientos**: lista por días, lo más reciente arriba, con el total de gastos de cada día y un grupo "Sin día" al final. Encima, un filtro de selección múltiple (Todos, Ingresos, Inversión y categorías de gasto del mes) con el número de movimientos y, solo si el filtro es de un único tipo, su suma. El filtro se mantiene al cambiar de mes y no se recuerda al reabrir la app.
   - Los pendientes y rechazados del año y mes mostrados salen encima de la lista, en "Sin guardar en la hoja", con la marca "Pendiente" o "No guardado". **No cuentan** en tarjetas, balance, comparativas, desglose, vista Año ni búsqueda, y el filtro no los oculta. Si la cola guarda algo con Registros a la vista, se vuelve a pedir el año.
5. **Desglose**: gastos por categoría, de mayor a menor, con importe, porcentaje, barra y un chip con la variación frente al mes anterior. Tocar una categoría la deja como único filtro en Movimientos.
6. **Año**: ver "Vista Año".

Un `tipoGasto` que no esté en el catálogo se muestra tal cual, con icono genérico, y cuenta como gasto.

Datos: se pide el año entero; cambiar de mes dentro del año no hace peticiones (salvo al mostrar enero, ver abajo). Se vuelve a pedir en cada entrada a la pantalla, al cambiar de año y al pulsar actualizar. Hay una copia por año en el navegador que se ve al momento y sin conexión; si la descarga falla aparece la franja ámbar con "Reintentar". Sin token no se pide nada y se ofrece ir a Ajustes.

### Comparación con el mes anterior

- En las tarjetas, p. ej. "▼ 13 % vs nov"; en cada fila del desglose, un chip "▼ 13 %". En gastos subir es rojo y bajar verde; en ingresos al revés; inversión en gris. Sin cambio: "= 0 %".
- **Mes en curso**: se compara del día 1 a hoy en los dos meses. **Meses cerrados**: mes completo. **Meses futuros**: no se compara. Los movimientos sin día cuentan siempre, en los dos meses.
- Si el mes anterior no tiene ningún movimiento, la tarjeta dice "sin datos de noviembre". Si tiene movimientos pero esa tarjeta sumaba 0 (p. ej. no se invirtió), dice "nuevo vs nov" si ahora hay algo, y nada si también es 0. En el desglose, una categoría sin gasto el mes anterior dice "nuevo"; si el mes anterior no tiene ningún gasto, no hay chips.
- **Enero** compara con diciembre del año anterior: lo descargado en la sesión; si no, la copia guardada, que además se refresca; si no hay nada, se pide ese año entero en segundo plano (como mucho una vez por año en cada entrada a la pantalla). Si falla o la pestaña no existe, "sin datos de diciembre 2025" y sin aviso.

### Vista Año

- En lugar de las tarjetas del mes y la línea de balance: **Gastado** en el año, **Media al mes** (de los meses con algún movimiento, hasta el actual), **Ahorrado** (ingresos − gastos; la inversión cuenta como ahorro) y **Mes más caro**.
- Gráfico con el gasto de ENE a DIC, a escala del mes con más gasto. Importes abreviados ("312", "1,5k"). El mes en curso va en el color de marca.
- Mes sin ningún movimiento: "—" y sin barra. Mes con movimientos pero sin gastos: "0 €". Meses futuros: vacíos, no se pueden tocar y no cuentan en las cifras.
- Tocar un mes abre sus Movimientos con el filtro en "Todos".
- No hace peticiones propias: usa el año ya cargado, también sin conexión.

### Búsqueda

- La lupa de la cabecera abre el campo con el foco puesto; la cabecera pasa a ser el campo y una ✕, que se quedan arriba al hacer scroll. Los resultados sustituyen a tarjetas, balance, selector de vista, filtro, lista y gráfico. El aviso ámbar se sigue viendo.
- Busca en todo el año mostrado, en el concepto y en el nombre visible de la categoría (y "Ingresos"/"Inversión"), por subcadena y sin distinguir mayúsculas, tildes, diéresis ni espacios repetidos. La ñ es una letra propia ("ano" no encuentra "año"). No busca importes ni fechas. Desde 2 caracteres. No hace peticiones al escribir y funciona sin conexión con la copia del año.
- Ignora el filtro de categorías, sin borrarlo.
- "N resultados en <año>" y su suma si todos son del mismo tipo. Agrupados por mes, del más reciente al más antiguo, cada uno con su suma (mismo criterio); los movimientos sin día, al final de su mes. Lo encontrado en el concepto va resaltado.
- El selector de abajo muestra solo el año y sus flechas cambian el año en el que se busca; "Año actual" como en la vista Año.
- Tocar un resultado cierra la búsqueda y abre Movimientos en su mes con el filtro en "Todos". La ✕ borra el texto y vuelve a la vista, mes, año y filtro de antes.
- Al salir de Registros y volver, sigue abierta con su texto, pero sobre el año actual (y la ✕ deja el mes actual). No se recuerda al cerrar la app.

## Catálogo de tipos y categorías

- Al abrir la app (si hay token) y al guardar el token, se pide el catálogo al Apps Script.
- Mientras llega, o si falla, se usa la última copia buena guardada en el navegador; si no hay ninguna, una lista de reserva incluida en el código. No hay indicador de carga. Si la descarga falla (sin conexión, `{ ok: false }` del servidor, por ejemplo con token incorrecto, o respuesta con otro formato), aparece una franja ámbar bajo la cabecera con el motivo y un botón "Reintentar"; desaparece en cuanto una descarga sale bien. Sin token no se intenta descargar ni se avisa.
- Si la categoría elegida deja de existir, se selecciona la primera. Si el movimiento pendiente de confirmar usa un valor que ya no existe, la confirmación se cierra sin enviar.

## Token de acceso

- El botón de ajustes de la cabecera abre "Ajustes", donde se pega y guarda el token.
- El campo del token está oculto (tipo contraseña); el ojo de la derecha lo muestra u oculta. No se recuerda: al reabrir Ajustes vuelve a estar oculto.
- Si no hay token guardado, Ajustes se abre automáticamente y no se puede enviar.
- El token se guarda en el navegador (`localStorage`) y se envía con cada movimiento y al pedir el catálogo.

## Modo oscuro

- En la cabecera de Nuevo, a la izquierda de Ajustes, un botón cambia entre claro y oscuro: enseña una luna en claro y un sol en oscuro. Vale para toda la app.
- La primera vez se sigue el tema del sistema, también si cambia con la app abierta. En cuanto se pulsa el botón, la elección se recuerda en el móvil y el sistema deja de influir. Si no se puede guardar, vale hasta cerrar la app.
- El tema se aplica antes de pintar, sin destello blanco.

## Lo que la app NO hace (hoy)

- No edita ni borra movimientos: eso se hace en la hoja de cálculo.
- No funciona del todo sin conexión: el catálogo y los movimientos ya consultados se ven gracias a las copias guardadas y lo apuntado se queda en una cola, pero no se envía nada con la app cerrada.