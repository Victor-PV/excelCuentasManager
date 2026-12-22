# Decisiones

Registro breve de decisiones tomadas y su motivo, para no volver a debatirlas. La más reciente va arriba. Formato: fecha · decisión · motivo · alternativas descartadas.

## 2026-12-22 · Sugerencias de concepto, lista propia en cada dispositivo
- **Decisión**: lista en `localStorage`, apuntada al guardar (en la hoja o en la cola) y rellenada una sola vez con lo descargado del año actual (en enero, también el anterior), controlada por una marca. En enero no se rellena hasta tener los dos años o saber que el anterior no existe. Al rellenar, `veces` es el máximo y no la suma. Desplegable propio hacia arriba, con lo más usado junto al campo y las ✕ en una columna aparte del `listbox`.
- **Motivo**: escribir menos sin peticiones ni cambios en el script; la marca evita que vuelvan las sugerencias quitadas; una opción de un `listbox` no admite botones dentro.
- **Descartado**: rellenar "si la lista está vacía"; `<datalist>` (sin ✕ ni control de orden y posición); sincronizar entre dispositivos; sacar las sugerencias de las copias de cada año.

## 2026-12-22 · Modo oscuro con variables de color y atributo en `<html>`
- **Decisión**: todos los colores son variables por papel en `style.css`, con un valor claro y otro oscuro; `data-tema` en `<html>` elige. Lo pone un script en línea de `index.html` antes de pintar. Sin elección guardada se sigue el sistema. El botón está en la cabecera de Nuevo. La marca se separa en `--brand` (texto, se aclara en oscuro) y `--brand-fondo` (rellenos con texto blanco). El manifest no cambia.
- **Motivo**: un solo sitio para los colores; contraste AA de los textos en oscuro (el claro no cambia); sin destello blanco al abrir.
- **Descartado**: solo `prefers-color-scheme` (no permite elegir); repetir la paleta oscura en una media query; `light-dark()` (poco compatible); invertir colores con `filter`.
- **Sustituye** a "Solo tema claro" del 2026-12-17.

## 2026-12-22 · Flujo de agentes según el tamaño del cambio, con `reviewer`
- **Decisión**: cambios pequeños en el chat, medianos con `analyst` → `worker` → `reviewer`, y grandes o difusos con el flujo completo y aprobación del usuario tras los requisitos y el plan. Se añade `reviewer` (Sonnet, no modifica nada) y `requirements` pasa de Haiku a Sonnet. Las reglas están en [CLAUDE.md](../../CLAUDE.md).
- **Motivo**: el `worker` comprobaba su propio trabajo, y un contrato roto no hace fallar el build; un requisito mal entendido estropea los pasos siguientes; el flujo completo es demasiado para un cambio pequeño.
- **Descartado**: muchos agentes en paralelo (los cambios van en cadena y se pisarían los archivos).
- **Amplía** el flujo del 2026-12-17.

## 2026-12-22 · Pendientes es una tercera pestaña
- **Decisión**: pestaña fija "Pendientes" con insignia, que sustituye al diálogo de la cola; "Ver" de la franja lleva a ella. La navegación se calcula por el orden de `pantallas` (sin casos por pantalla). Reintentar uno es una tanda limitada a ese `id`; mientras hay una tanda, los botones de reintentar están deshabilitados. La cola guarda la `causa` del fallo (tres valores) como campo opcional sin validar.
- **Motivo**: un sitio siempre a mano para ver lo que no está en la hoja; deshabilitar es más simple que encolar peticiones; validar `causa` descartaría las colas antiguas.
- **Descartado**: mantener además el diálogo (dos sitios para lo mismo); casos especiales para tres pantallas; historial de enviados.

## 2026-12-22 · Cola sin conexión, sin controlar duplicados
- **Decisión**: cada movimiento confirmado se guarda en `localStorage` antes de enviarlo; lo que no se puede enviar se reintenta solo con la app abierta. **No se controlan duplicados**: un fallo de red, una respuesta no válida o cerrar la app durante "Enviando…" dejan el movimiento como pendiente aunque el script pudiera haberlo guardado. Sin cambios en el Apps Script ni en el payload. Un rechazo en un envío normal no entra en la cola y conserva el formulario; solo un rechazo al reintentar desde la cola queda como "No guardado". Los envíos van en fila, de uno en uno, con un corte a los 60 s. Los pendientes se ven aparte y no cuentan en ninguna cifra.
- **Motivo**: es una app personal; el usuario prefiere una fila repetida, que borra a mano, a perder un movimiento. Con un token mal puesto, se corrige y se vuelve a pulsar Guardar sin reescribir. El script no tiene `LockService`, así que dos `POST` a la vez podrían pisarse.
- **Descartado**: `id` por movimiento en el script (se deja para más adelante); estado "pendiente de confirmar"; guardar en la cola solo cuando el envío falla (se perdería al cerrar la app a mitad); buscar el movimiento en `records` antes de reintentar (dos cafés iguales parecerían uno); Background Sync (necesita un service worker propio); IndexedDB; contar los pendientes en los totales.

## 2026-12-22 · Búsqueda en el año, aparte del filtro
- **Decisión**: modo búsqueda desde una lupa en la cabecera, que sustituye todo lo de debajo. Busca en el año mostrado e **ignora el filtro de categorías** (no lo aplica ni lo borra). Comparación sin mayúsculas ni diacríticos (NFD), **salvo la ñ, que se conserva como letra propia**. Desde 2 caracteres. La ✕ vuelve al mes y año desde los que se abrió.
- **Motivo**: el propio texto permite buscar por categoría, y un filtro que no se ve confundiría; no ocupa sitio mientras no se usa; escribir sin tildes en el móvil es lo habitual, pero en español la ñ es otra letra ("ano" no es "año").
- **Descartado**: intersección con el filtro (RF4.7); campo fijo encima de la lista; tratar la ñ como n; `v-html` para resaltar (inyección); `v-model` en el campo (con el teclado de Android no actualiza hasta terminar la palabra); un año propio para la búsqueda (duplicaría la descarga).

## 2026-12-22 · Vista anual con gráfico propio
- **Decisión**: tercera vista "Año" en Registros. Las cifras del año ocupan el sitio de las tarjetas del mes, con su mismo tamaño. Gráfico de 12 columnas con botones y CSS, solo gasto, a escala del mes con más gasto. Los meses futuros no cuentan en ninguna cifra; un mes sin movimientos se distingue de uno con 0 €. Importes abreviados y sin "€" en las barras. Las flechas cambian de año conservando el mes. Al tocar una barra, el filtro vuelve a "Todos". En la vista Año el botón flotante es "Año actual" y solo depende del año. El gráfico no lleva `data-no-deslizar`.
- **Motivo**: a 360 px cada mes tiene unos 26 px; que el selector de vista no se mueva al cambiar de vista; quien viene del año quiere ver el mes entero y un filtro antiguo, invisible desde el gráfico, confunde; un toque no cambia de pantalla y así se puede seguir deslizando sobre el gráfico.
- **Descartado**: librería de gráficos; SVG; barras horizontales (no caben en 667 px de alto); ingresos como segunda serie; conservar el filtro al tocar una barra.

## 2026-12-22 · Importes con punto de miles siempre, con formato propio
- **Decisión**: los importes se formatean en [formato.ts](../../src/formato.ts) ("1.450,00 €"), no con `Intl.NumberFormat('es-ES')`.
- **Motivo**: en español, `Intl` solo separa los miles a partir de 5 cifras ("1450,00 €"), y en una lista de importes se lee peor. `useGrouping: 'always'` lo arreglaría, pero no está en los tipos ES2020 del proyecto ni en navegadores algo antiguos.
- **Descartado**: forzar los tipos con un cast; usar el locale `de-DE` (mismo aspecto, pero confuso de leer en el código).

## 2026-12-22 · Errores del envío siempre legibles
- **Decisión**: la tarjeta de error lee el motivo de `error`, `messsage` (errata del script) o `message`, le quita el "Error: " inicial y, si no hay ninguno, dice "El servidor no ha dicho por qué". Los fallos de red y de JSON tienen su propio texto en español.
- **Motivo**: con el error interno del script se mostraba "undefined", y con un fallo de red, el texto del navegador en inglés ("Failed to fetch").

## 2026-12-22 · Balance, % de ahorro y comparación con el mes anterior
- **Decisión**: una línea de texto bajo las tarjetas con el balance y el % de ahorro, contando la inversión como ahorro. Comparación en tarjetas y desglose; el mes en curso se compara hasta el mismo día, los cerrados enteros y los futuros no se comparan. Los movimientos sin día cuentan siempre. Enero pide el año anterior entero si hace falta.
- **Motivo**: comparar un mes a medias con uno entero daría bajadas sin sentido; los movimientos sin día ya forman parte del total del mes; pedir el año entero deja su copia completa.
- **Descartado**: bloque destacado, cuarta tarjeta, meter el % en la tarjeta de Ingresos o una barra en Desglose; excluir los movimientos sin día; pedir solo diciembre.

## 2026-12-22 · Código repartido en componentes, composables y estilos compartidos
- **Decisión**: cada bloque de pantalla es un componente, el estado vive en composables y los estilos comunes en `src/estilos/`, cargados con `<style scoped src>`. Sin router ni store.
- **Motivo**: que se pueda modificar la app sin haberla escrito, sin cambiar su comportamiento ni su aspecto.
- **Descartado**: estilos compartidos globales (cambian la especificidad); un componente contenedor para el deslizamiento (añade nodos al DOM); Pinia (dependencia nueva).

## 2026-12-22 · Pantalla de Registros: año entero en el cliente
- **Decisión**: resumen del mes en tres tarjetas, selector Movimientos / Desglose y filtro de selección múltiple en un desplegable, con diseño aprobado por el usuario sobre maquetas. Se pide el año entero con `records` y el mes se filtra en el cliente, con una copia por año. Se vuelve a pedir en cada entrada a la pantalla. La suma junto al filtro solo se muestra si es de un único tipo.
- **Motivo**: consultar desde el móvil sin abrir la hoja, sin una petición por cada cambio de mes y viendo lo editado a mano en la hoja sin pulsar nada. Sumar gastos, ingresos e inversiones daría una cifra sin sentido.
- **Descartado**: pedir cada mes por separado; pedir solo la primera vez y marcar la copia como vieja al guardar (no refleja los cambios hechos en la hoja).
- **Sustituye** al "se deja vacía" del 2026-12-19. El boceto descartado entonces no se ha retomado sin preguntar: este diseño lo aprobó el usuario.

## 2026-12-22 · Catálogo desde el backend, con copia y reserva
- **Decisión**: las categorías y los `value` de ingreso e inversión se leen con `GET first_load`. Se guarda la última respuesta válida en `localStorage` y el código conserva una lista de reserva. El selector Gasto/Ingreso/Inversión y los iconos siguen siendo del cliente.
- **Motivo**: un único catálogo, el del script, sin perder el uso del formulario sin cobertura.
- **Descartado**: solo la lista fija en el cliente (se desincroniza); caché con el service worker (guardaría también respuestas de error); tomar del back las etiquetas del selector (cambiaría su texto).

## 2026-12-19 · Dos pantallas con selector inferior
- **Decisión**: selector deslizante abajo con "Nuevo" y "Registros". Registros se deja vacía.
- **Motivo**: se quieren consultar los movimientos desde la app, pero el diseño de la lista y el endpoint se decidirán después.
- **Descartado**: un primer boceto de Registros (totales del mes, filtros y lista por días), que no convenció. No retomarlo sin preguntar.

## 2026-12-18 · Confirmación antes de enviar
- **Decisión**: un `<dialog>` nativo resume el movimiento y pide confirmarlo. Sus botones quedan por encima del de guardar, y hay 28 px entre la cantidad y guardar.
- **Motivo**: era fácil pulsar guardar sin querer, y la app no puede borrar lo ya enviado. Si los botones coincidieran, un doble toque confirmaría solo.

## 2026-12-18 · Controles principales abajo, al alcance del pulgar
- **Decisión**: cantidad y guardar van en una barra inferior fija; categorías, fecha y concepto, encima, en ese orden; tipo y ajustes, arriba, porque casi todo son gastos y apenas se cambian. Las categorías crecen para aprovechar el hueco y se ven todas si caben sin scroll (se mide; antes era un umbral fijo de 840 px que falló en un OnePlus 10 Pro); sus filas van de abajo arriba, con las más usadas junto al pulgar. Los botones y campos principales miden al menos 44 px de alto. El aviso de resultado flota arriba.
- **Motivo**: la app se usa en el móvil con una mano, y la cantidad quedaba demasiado alta.
- **Sustituye** a "cantidad grande arriba" del rediseño del 2026-12-17.

## 2026-12-18 · Iconos de línea en SVG propio
- **Decisión**: iconos minimalistas de línea, en el color de la app (`--brand`), definidos en `src/icons.ts` y pintados con `AppIcon.vue`.
- **Motivo**: los emoji desentonaban con el diseño. Con SVG propio no se añaden dependencias.
- **Sustituye** a la decisión del 2026-12-17 de usar emoji.

## 2026-12-17 · Flujo de agentes requirements → analyst → worker + esta base de conocimiento
- **Motivo**: probar en un proyecto pequeño un flujo que se quiere aplicar a un proyecto grande del trabajo, con modelos baratos para conversar y ejecutar, y un modelo medio para analizar.
- **Cómo**: agentes en `.claude/agents/`, con traspaso de trabajo por `.claude/requirements/` y `.claude/plans/`; esta carpeta `.claude/knowledge/` como memoria compartida.

## 2026-12-17 · Rediseño del formulario principal
- **Decisión**: selector segmentado Gasto/Ingreso/Inversión; cantidad grande arriba; fecha con chips Hoy/Ayer/Otra; rejilla de categorías (7 visibles + "Más").
- **Motivo**: apuntar un gasto en unos 3 toques desde el móvil.
- **Descartado**: tres desplegables de año/mes/día (lentos y con 100 años de rango) y un desplegable único de categorías.

## 2026-12-17 · Iconos de categoría con emoji (sustituida el 2026-12-18)
- **Motivo**: no añadir dependencias, porque la app no tiene librería de iconos.
- **Descartado**: Tabler/Material Icons (requieren otra dependencia o una fuente web).

## 2026-12-17 · Token en panel de Ajustes (⚙️)
- **Motivo**: el antiguo botón ↺ junto a "Enviar" borraba el token y era fácil pulsarlo sin querer; `prompt()` es mala UX.
- **Se mantiene** la clave de `localStorage` para no perder los tokens ya guardados.

## 2026-12-17 · Solo tema claro (sustituida el 2026-12-22)
- **Motivo**: el CSS anterior mezclaba modo oscuro global con una tarjeta blanca fija y quedaba roto en modo oscuro. Se fuerza `color-scheme: light`.

## 2026-12-17 · Fuente del sistema
- **Motivo**: se declaraba 'Mulish' pero nunca se cargaba. Se usa la fuente del sistema para no depender de Google Fonts.
