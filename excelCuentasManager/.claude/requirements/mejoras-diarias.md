# Mejoras diarias (lote de 7)

## Objetivo
Siete mejoras de uso personal para la app de gastos: teclado numérico, balance y % de ahorro del mes, comparación con el mes anterior, búsqueda en el año, accesos directos de la PWA, envío sin conexión y vista anual con gráfico. Se analizan aquí; no se implementan.

Relación con otros documentos: [gastos-frecuentes.md](gastos-frecuentes.md) ya define cálculos sobre las copias por año y una sección en Nuevo. Esta tarea no repite ese alcance. Las mejoras 1 y 6 tocan el formulario de Nuevo, así que conviene cerrar antes lo de frecuentes (o coordinarlo, ver "Dependencias").

## Resumen

| # | Mejora | Esfuerzo | Toca Apps Script / contracts.md | Veredicto |
|---|---|---|---|---|
| 1 | Teclado numérico en la cantidad | Bajo (probablemente nada) | No | Viable; falta verificar en el móvil |
| 2 | Balance del mes y % de ahorro | Bajo | No | Viable; hay que decidir la fórmula |
| 3 | Comparar con el mes anterior | Medio | No (salvo si se pide el año anterior, que ya existe) | Viable con matices (enero, mes en curso) |
| 4 | Buscar por texto en el año | Medio | No | Viable |
| 5 | Accesos directos de la PWA | Bajo-medio | No | Viable con matices (solo Android/Chrome) |
| 6 | Guardar sin conexión (cola) | Alto | **Sí** (id por movimiento para evitar duplicados) | Viable con matices fuertes; decisión del usuario |
| 7 | Vista anual con gráfico | Medio | No | Viable; gráfico con SVG propio |

---

## 1. Teclado numérico al escribir la cantidad

### Objetivo
Que al tocar el campo de cantidad salga el teclado numérico del móvil, con la coma o el punto decimal, para no cambiar al teclado de letras.

### Hallazgo
El campo ya tiene `inputmode="decimal"` ([BarraCantidad.vue](../../src/components/nuevo/BarraCantidad.vue), línea 19). En Android eso muestra el teclado numérico con separador decimal. **No hay trabajo de código si se confirma en el móvil.**

### Requisitos funcionales
- RF1.1: Al enfocar el campo de cantidad en el móvil (OnePlus 10 Pro, Android, PWA instalada y navegador) aparece el teclado numérico con tecla de decimal.
- RF1.2: Se aceptan coma y punto, como hoy (ver [features.md](../knowledge/features.md), "Registrar un movimiento").

### Criterios de aceptación
- CA1.1: En el OnePlus 10 Pro, en la PWA instalada, sale el teclado numérico con la tecla de decimal (coma en el teclado en español).
- CA1.2: Con ese teclado se puede escribir "12,50" y "12.50" y se guarda 12.5 en el payload (sin cambios).
- CA1.3: Si el teclado NO sale numérico en el móvil, la causa sería otra (p. ej. el teclado del sistema con predicción de texto); se abre un caso nuevo, no esta tarea.

### Impacto
- Solo verificación. Si hiciera falta algo: [BarraCantidad.vue](../../src/components/nuevo/BarraCantidad.vue). Sin cambios en el contrato.

### Esfuerzo
Bajo (prueba en el móvil, cinco minutos).

### Riesgos
- Algunos teclados (Gboard con ciertos ajustes) muestran el numérico sin la tecla de decimal con `inputmode="decimal"`. Si pasa, el remedio es `inputmode="numeric"` con la coma/punto como texto, pero eso quita la tecla de decimal en algunos teclados. No se recomienda cambiarlo sin verlo antes.

### Preguntas abiertas
- Ninguna que bloquee. Solo confirmar el resultado en el móvil.

---

## 2. Balance del mes (ingresos − gastos − inversión) y % de ahorro

### Objetivo
Ver de un vistazo si el mes ha cerrado en positivo y qué parte de los ingresos queda como ahorro, en la pantalla Registros junto a las tres tarjetas.

### Requisitos funcionales
- RF2.1: Balance = ingresos − gastos − inversión del mes mostrado. Se muestra con signo; negativo en rojo.
- RF2.2: % de ahorro. Propuesta por defecto: **(ingresos − gastos) / ingresos**, es decir, la inversión cuenta como ahorro (lo que no se gasta). Ejemplo: ingresos 2.000 €, gastos 1.200 €, inversión 300 €. Balance = 500 €. % de ahorro = 800 / 2.000 = **40 %**. Si la inversión no contara, sería 500 / 2.000 = 25 %.
- RF2.3: Sin ingresos en el mes (ingresos = 0): no se calcula el %. Se muestra "sin ingresos este mes" (o un guion). Nunca se muestra un porcentaje ni un error por división entre cero.
- RF2.4: Si los gastos superan los ingresos, el % es negativo; se muestra tal cual, en rojo. (La inversión no resta del %, porque cuenta como ahorro; sí resta del balance.)
- RF2.5: El bloque se recalcula al cambiar de mes y al filtrar (el filtro no altera el balance: es un total del mes, como las tarjetas).
- RF2.6: Un `tipoGasto` desconocido cuenta como gasto (regla ya existente).
- RF2.7: **Diseño decidido (usuario, 2026-12-22): opción A, una sola línea de texto bajo las tres tarjetas**, visible en Movimientos y en Desglose: a la izquierda "Balance +1.133,31 €" y a la derecha "Ahorras el 85 %". Texto pequeño (≈ 11,5 px) en gris, con las cifras en verde (o en rojo si son negativas). Sin fondo, sin borde y sin barra: debe ocupar una línea (≈ 18 px de alto). Se descartaron un bloque destacado (demasiado grande), una cuarta tarjeta, meterlo en la tarjeta de Ingresos y una barra en Desglose.

### Criterios de aceptación
- CA2.1: Con ingresos 2.000, gastos 1.200 e inversión 300, el balance es 500 y el % de ahorro 40 %.
- CA2.2: Con ingresos 0 no aparece ningún porcentaje ni `Infinity`/`NaN`.
- CA2.3: Con gastos 2.500 e ingresos 2.000 el % sale negativo y en rojo.
- CA2.4: Al cambiar de mes, el balance cambia; al tocar una tarjeta o cambiar el filtro, no cambia.
- CA2.5: Cero movimientos en el mes: balance 0 y "sin ingresos este mes".

### Impacto
- [useResumenMes.ts](../../src/composables/useResumenMes.ts) ya calcula `totalDe(clase)` por clase: la fórmula es una suma de esos totales.
- [TarjetasResumen.vue](../../src/components/registros/TarjetasResumen.vue) o un bloque nuevo junto a él.
- [RegistrosView.vue](../../src/components/RegistrosView.vue) para colocarlo.
- Sin cambios en el Apps Script ni en contracts.md.

### Esfuerzo
Bajo.

### Riesgos
- Ocupa altura en Registros, que ya tiene título, tarjetas, selector y filtro. Hay que comprobarlo en 667 px de alto.
- La cifra "ahorro" puede engañar si el mes tiene una inversión grande: el % depende de la decisión de la pregunta 2.a.

### Preguntas abiertas
1. ~~[P] **¿La inversión cuenta como ahorro en el %?**~~ **Decidido (usuario, 2026-12-22): sí.** % de ahorro = (ingresos − gastos) / ingresos.
2. [P] **¿Qué se muestra sin ingresos?** Propuesta: el balance en su valor y el texto "sin ingresos este mes" en lugar del %.
3. ~~[P] **¿El balance se ve siempre o solo al tocar algo?**~~ Decidido: siempre, en una línea bajo las tarjetas (RF2.7).

---

## 3. Comparar con el mes anterior ("+12 % vs noviembre")

### Objetivo
Saber si este mes se gasta más o menos que el anterior, en las tres tarjetas y en cada categoría del desglose.

### Requisitos funcionales
- RF3.1: En cada tarjeta (Gastos, Ingresos, Invertido) aparece la variación frente al mes anterior: "+12 % vs noviembre" (nombre del mes, en minúscula).
- RF3.2: En el desglose por categoría, cada fila muestra su variación frente al mismo mes anterior. Si la categoría no existía el mes anterior, se muestra "nueva" o nada (pregunta 3.c).
- RF3.3: Fórmula: (mes − mes anterior) / mes anterior. Redondeo a entero.
- RF3.4: Colores: en **gastos**, subir es malo (rojo) y bajar es bueno (verde). En **ingresos**, subir es bueno (verde) y bajar malo (rojo). En **inversión**, neutro (sin color) — propuesta.
- RF3.5: **Enero** compara con **diciembre del año anterior**. Requiere la copia de ese año (ver 3.b).
- RF3.6: Si el mes anterior no tiene datos (sin copia del año, o total 0), no se muestra porcentaje. Se muestra el texto "sin datos de <mes>" o nada (pregunta 3.a).

### Criterios de aceptación
- CA3.1: Gastos noviembre 1.000 €, diciembre 1.120 € → "+12 % vs noviembre" en rojo.
- CA3.2: Ingresos noviembre 2.000 €, diciembre 1.800 € → "−10 % vs noviembre" en rojo.
- CA3.3: Enero 2027 con copia de 2026 → compara con diciembre 2026 (no con enero 2026).
- CA3.4: Mes anterior con total 0 o sin copia → no aparece %, no hay error ni división entre cero.
- CA3.5: La variación del desglose coincide con la de la tarjeta cuando se suman todas las categorías.

### Impacto
- [useResumenMes.ts](../../src/composables/useResumenMes.ts): el mes anterior sale del mismo array de movimientos del año, salvo enero.
- Enero: [useRegistros.ts](../../src/composables/useRegistros.ts) solo tiene el año mostrado. Hace falta leer la copia `api-cuentas-registros-<año-1>` (ya existe en localStorage si se ha abierto Registros ese año) y, si no está, una petición `records` del año anterior. Esa petición es nueva fuera de Registros (ver RNF6 de gastos-frecuentes.md). No cambia el contrato.
- [TarjetasResumen.vue](../../src/components/registros/TarjetasResumen.vue) y [DesgloseGastos.vue](../../src/components/registros/DesgloseGastos.vue) para pintar.

### Esfuerzo
Medio (sobre todo por el caso de enero).

### Riesgos
- **Enero llega pronto**: hoy es 22 de diciembre de 2026. La primera vez que se usará con enero es en unas pocas semanas, así que la regla de enero no puede quedarse para más adelante.
- **Mes en curso incompleto**: comparar diciembre a mitad de mes con noviembre completo da un "−60 %" que no significa nada. Es el riesgo principal de esta mejora (ver pregunta 3.d).
- Un mes anterior sin copia en el navegador puede dar un dato incompleto o ninguno, sin que el usuario lo note.

### Preguntas abiertas
1. **Enero** — decidido (2026-12-22, el usuario preguntó cómo funcionaría y se aceptó esta regla):
   - Al mostrar enero se busca diciembre del año anterior, por este orden: lo descargado en la sesión, la copia `api-cuentas-registros-<año-1>` y, si no hay ninguna, una petición `records` del año anterior **completo** (no solo `mes=DIC`, para que la copia de ese año quede entera y navegar hacia atrás sea instantáneo; el servidor lee la pestaña entera igualmente).
   - Esa petición va en segundo plano y no bloquea la pantalla: mientras llega, las comparaciones de enero no se muestran; al llegar, aparecen.
   - Si hay copia vieja del año anterior se compara con ella y además se pide de nuevo, como en el año mostrado.
   - Si falla (sin conexión) o el servidor responde que no existe la pestaña de ese año (p. ej. el primer año de uso), no se muestra comparación ni aviso ámbar: solo un texto discreto "sin datos de diciembre <año-1>".
   - Se pide como mucho una vez por entrada a la pantalla.
   - La regla del mes en curso (comparar hasta el mismo día) se aplica igual: del 1 al 15 de enero contra del 1 al 15 de diciembre.
2. [P] **Colores de inversión**: neutro. Propuesta: sí.
3. [P] **Sin datos del mes anterior**:
   - a. Propuesta: no mostrar porcentaje; solo "sin datos de noviembre".
   - b. Gastos anteriores a 0 pero actuales > 0: propuesta "nuevo" en lugar de %.
   - c. Categoría nueva en el desglose: propuesta "nueva".
4. [P] **Mes en curso incompleto**: ¿comparar el mes entero con el anterior entero, o solo hasta el mismo día? Propuesta: **hasta el mismo día** (p. ej., 1–22 de diciembre contra 1–22 de noviembre) cuando el mes mostrado es el actual; mes completo para meses cerrados. Es una decisión del usuario.

---

## 4. Buscar por texto en los movimientos del año

### Objetivo
Encontrar movimientos por texto (p. ej., "mercadona", "gimnasio") en todo el año, no solo en el mes mostrado.

### Requisitos funcionales
- RF4.1: Un campo de búsqueda en Registros, visible en la vista Movimientos. Busca en todo el año mostrado (no en el mes).
- RF4.2: Busca en el **concepto** y en el **nombre visible de la categoría** (`label`), no en el valor interno (`COMIDAS FUERA`, `Resumen ingresos`).
- RF4.3: Ignora mayúsculas y tildes ("cafe" encuentra "Café"). Espacios sobrantes no cuentan.
- RF4.4: Coincidencia por subcadena ("merca" encuentra "Mercadona").
- RF4.5: Los resultados se agrupan por mes (de más reciente a más antiguo), y dentro de cada mes, por día como en la lista actual.
- RF4.6: Con la búsqueda activa se muestra el número de resultados y, solo si todos son del mismo tipo (todos gastos, o todos ingresos), su suma. Mismo criterio que hoy para el filtro.
- RF4.7: La búsqueda convive con el filtro de categorías: se aplican las dos (intersección). Con búsqueda activa el selector de mes no limita los resultados (busca en el año), pero se indica.
- RF4.8: Borrar el texto vuelve a la lista normal del mes mostrado.
- RF4.9: Sin resultados: mensaje "Ningún movimiento de <año> contiene «<texto>»".

### Criterios de aceptación
- CA4.1: Con el año 2026 y "mercadona" escrito, aparecen movimientos de enero a diciembre, agrupados por mes.
- CA4.2: "CAFE" encuentra "café" y "Cafetería".
- CA4.3: Buscar "comidas fuera" (el nombre visible) encuentra movimientos de esa categoría; buscar "COMIDAS FUERA" (el valor interno) no es necesario que funcione, pero tampoco debe romper nada.
- CA4.4: Con filtro "Ocio" y búsqueda "cine", solo aparecen movimientos de Ocio que contienen "cine".
- CA4.5: Sin conexión, con la copia del año, la búsqueda funciona.
- CA4.6: No hay peticiones de red al escribir.

### Impacto
- [ListaMovimientos.vue](../../src/components/registros/ListaMovimientos.vue): hoy agrupa por día del mes; la vista de búsqueda agrupa por mes y día.
- [useResumenMes.ts](../../src/composables/useResumenMes.ts) o un composable nuevo de búsqueda: el filtrado parte de `movimientos` del año (ya en memoria), no de `delMes`.
- [PanelFiltro.vue](../../src/components/registros/PanelFiltro.vue) / [FiltroTipos.vue](../../src/components/registros/FiltroTipos.vue): ver cómo convive.
- Normalización: quitar tildes con la forma descompuesta de Unicode. Sin dependencias.
- Sin cambios en el Apps Script.

### Esfuerzo
Medio (el agrupado por mes y el modo "año" de la lista).

### Riesgos
- Nuevo modo de la vista: hay que decidir qué pasa con el selector de mes, el botón "Mes actual" y el deslizamiento (ver `data-no-deslizar` en campos de texto).
- Teclado en Android: el campo de búsqueda con el teclado abierto puede tapar resultados. Hay que comprobarlo.
- Búsqueda por importe o por fecha no está pedida. Si se quiere, es alcance nuevo.

### Preguntas abiertas
1. [P] **Dónde va el buscador**: en la vista Movimientos, encima de la lista y debajo del filtro. Propuesta: sí. (Alternativa: un icono de lupa en la cabecera que abre un campo.)
2. [P] **Qué campos busca**: concepto y nombre de categoría. Propuesta: sí, también importe y fecha no.
3. [P] **Con búsqueda activa, ¿el selector de mes se oculta o solo se indica "en todo el año"?** Propuesta: se oculta mientras hay texto y se muestra "Todo <año>".
4. [P] **¿Se cierra la búsqueda al cambiar de pantalla o de vista?** Propuesta: se mantiene como el filtro (no se recuerda al reabrir la app).

### Decisiones para implementar (2026-12-22)
El usuario pidió implementarla sin estar presente. Se sigue la maqueta que vio (lupa en la cabecera, resultados del año agrupados por mes, texto encontrado resaltado) y, donde la maqueta y las propuestas difieren, manda esto:
- **Entrada**: un botón de lupa en la cabecera de Registros, junto a actualizar (ocupa 0 px mientras no se usa, coherente con el diseño minimalista elegido para el balance). Al pulsarlo se entra en "modo búsqueda": aparece el campo con el foco puesto y un botón para cerrar (✕). Cerrar borra el texto y vuelve exactamente a donde estaba (vista, mes y filtro intactos).
- **Modo búsqueda**: sustituye todo lo de debajo de la cabecera (tarjetas, balance, selector de vista, filtro, lista o gráfico) por los resultados. El selector inferior muestra solo el año y sus flechas cambian el año en el que se busca (como en la vista Año); el botón flotante, como en la vista Año ("Año actual" solo si se ve otro año).
- **Qué busca**: concepto y nombre visible de la categoría (y "Ingreso"/"Inversión" para esos tipos). Sin mayúsculas, sin tildes (forma NFD), espacios sobrantes fuera, por subcadena. No busca importes ni fechas. Desde 2 caracteres; con 0 o 1, un texto de ayuda en lugar de resultados.
- **Filtro de categorías**: la búsqueda lo ignora (no lo aplica ni lo borra); al cerrar la búsqueda el filtro sigue como estaba. Esto sustituye a RF4.7/CA4.4 (intersección): el propio texto ya permite buscar por categoría, y aplicar un filtro invisible confundiría.
- **Resultados**: cabecera "N resultados en <año>" y, si todos son del mismo tipo, su suma. Agrupados por mes, del más reciente al más antiguo; cada grupo con el nombre del mes y su suma (mismo criterio de un único tipo). Cada fila: icono, concepto con la coincidencia resaltada, debajo "18 dic · Transporte", importe a la derecha (ingresos en verde con "+", como en la lista del mes). Dentro del mes, del más reciente al más antiguo; los sin día, al final del mes.
- **Tocar un resultado**: cierra la búsqueda y abre Movimientos en el mes de ese resultado con el filtro en "Todos".
- **Sin resultados**: "Ningún movimiento de <año> contiene «<texto>»". Sin datos del año: el mismo mensaje que hoy en Registros.
- **Persistencia**: el modo búsqueda y su texto se mantienen mientras la app siga abierta (al salir y volver a Registros sigue abierta); no se guardan al cerrar la app. Al entrar en Registros se vuelve a pedir el año como siempre, y los resultados se recalculan solos.
- Sin peticiones al escribir: busca en los movimientos del año ya cargados (y su copia sin conexión).

---

## 5. Accesos directos de la PWA (mantener pulsado el icono)

> **Descartada por el usuario (2026-12-22):** no le convence. Se conserva el análisis por si se retoma.

### Objetivo
Desde el icono de la app en la pantalla de inicio de Android, mantener pulsado y elegir "Nuevo gasto" o "Registros", para abrir la pantalla correcta de un toque.

### Qué es
Son los `shortcuts` del manifest web. Chrome los muestra en el menú del icono al mantener pulsado (en Android, hasta cuatro recomendados). Cada acceso es una URL dentro del ámbito de la app con un parámetro.

### Requisitos funcionales
- RF5.1: El manifest incluye accesos "Nuevo gasto" y "Registros" (y opcionalmente "Nuevo ingreso").
- RF5.2: Cada acceso abre la app en la pantalla indicada: Nuevo (con tipo Gasto, o Ingreso) o Registros.
- RF5.3: Cada acceso tiene su icono (requisito de Chrome).
- RF5.4: Si no hay token, el acceso abre la app y Ajustes, como hoy.
- RF5.5: El parámetro se quita de la URL tras usarlo, para que recargar no vuelva a cambiar de pantalla.

### Criterios de aceptación
- CA5.1: En el OnePlus 10 Pro, al mantener pulsado el icono aparecen los accesos con sus nombres e iconos.
- CA5.2: "Registros" abre directamente Registros; "Nuevo gasto" abre Nuevo con Gasto seleccionado.
- CA5.3: Tras recargar la app desde un acceso, se queda en la pantalla en la que estaba, sin volver al acceso.
- CA5.4: `npm run build` genera el manifest con `shortcuts` y las URL dentro del ámbito `/excelCuentasManager/`.

### Impacto
- [vite.config.ts](../../vite.config.ts): el bloque `manifest` de VitePWA (campo `shortcuts` y los iconos de cada acceso).
- Iconos de los accesos: archivos nuevos en `public/` (formato PNG de 96 px o más, según Chrome).
- [App.vue](../../src/App.vue) o [main.ts](../../src/main.ts): leer el parámetro al arrancar y pasar a la pantalla correspondiente. [pantallas.ts](../../src/pantallas.ts) si hay que añadir un identificador.
- Sin cambios en el Apps Script ni en el contrato.

### Esfuerzo
Bajo-medio.

### Riesgos
- **Solo Android/Chrome** (y Chromium de escritorio). En **iOS no hay accesos directos** del manifest. No es un fallo de la app: no hay nada que hacer en iOS.
- **Actualización lenta**: el menú se toma del manifest instalado. Puede hacer falta **desinstalar y reinstalar** la PWA para verlos; Chrome los actualiza solo a veces y con retraso.
- **"Nuevo gasto" casi no aporta nada hoy**: la app ya abre en Nuevo y en Gasto por defecto. Su valor real es el "Registros" y, si se quiere, un "Nuevo ingreso". Si se quiere que "Nuevo gasto" enfoque el campo de cantidad, el teclado sale de golpe (ver pregunta 5.c).
- Al ser un manifest de `autoUpdate`, un cambio del manifest llega con la nueva versión del service worker, no al instante.

### Preguntas abiertas
1. [P] **Accesos**: "Nuevo gasto" y "Registros". Propuesta: esos dos; "Nuevo ingreso" opcional.
2. [P] **Iconos de los accesos**: propuesta: reutilizar el icono de la app (el de 128 o 256 px) en lugar de dibujar otros.
3. [P] **Caso sin token**: propuesta: abrir la app y que se abra Ajustes, como ahora.
4. [P] **Enfocar la cantidad** al abrir "Nuevo gasto": propuesta: no (el teclado sale solo al tocar).
5. Confirmar si la instalación es en el OnePlus 10 Pro (Chrome) y si se acepta reinstalar para verlo.

---

## 6. Guardar sin conexión (cola de envíos pendientes)

### Objetivo
Poder apuntar un movimiento sin red (sótano, avión, cobertura mala) y que se envíe solo al volver la conexión.

### Lo que implica (producto)
- Hoy un envío sin red **falla** con la tarjeta de error y el usuario reintenta a mano. Con la cola, el movimiento queda guardado en el móvil como "pendiente".
- En Registros, los movimientos pendientes deben verse con una marca. Hace falta decidir si cuentan en los totales (ver pregunta 6.f).
- La confirmación antes de enviar se mantiene (decisión del 2026-12-18); la cola guarda lo confirmado.
- Un movimiento pendiente no se puede editar ni borrar desde la app (no se edita nada en la app, ver features.md).

### Requisitos funcionales
- RF6.1: Si el envío falla por falta de red, el movimiento se guarda en una cola local, con sus datos completos (fecha, tipo, categoría, concepto, cantidad).
- RF6.2: La cola se reintenta cuando: vuelve el evento `online`, al abrir la app con red, y con un botón "Reintentar envío".
- RF6.3: Un indicador visible (p. ej., "2 pendientes") en Nuevo y en Registros mientras haya movimientos en la cola.
- RF6.4: En Registros, los pendientes aparecen en la lista del mes con una marca "pendiente" y no se confunden con los guardados.
- RF6.5: Un movimiento en la cola se envía **una sola vez con éxito**. Nunca se duplica (ver criterio de duplicados).
- RF6.6: Si el servidor responde `ok: false` (token incorrecto, bloque no encontrado), el movimiento no se reintenta solo: queda como "no guardado" para revisar.
- RF6.7: Un movimiento pendiente que no se envía tras reintentos no se borra sin que el usuario lo decida.

### Riesgo principal: DUPLICADOS
El `doPost` **no es idempotente**. Según [contracts.md](../knowledge/contracts.md), escribe una fila nueva en cada petición que recibe y no tiene `LockService` ni identificador de movimiento. Si la petición llega al script pero la respuesta se pierde (corte de red justo después), el cliente no sabe si se guardó. Reintentar lo guardaría dos veces.

Distinción importante:
- `ok: false` del servidor: **seguro reintentar** (no se escribió).
- Error de red o timeout: **ambiguo**. Puede estar guardado o no.

Opciones de mitigación (decisión del usuario):
- **a) Identificador por movimiento** (un id generado en el móvil, enviado en el payload). El Apps Script guarda los ids ya escritos (en una columna oculta o en `PropertiesService`) y, si llega uno repetido, responde `ok` sin escribir otra fila. Necesita `LockService` para que sea fiable. **Cambia el payload, la respuesta y el script** (contracts.md y el Apps Script, fuera del repo). Es la única solución sólida.
- **b) Comprobar antes de reintentar**: pedir `records` del mes y buscar el movimiento (mismo tipo, día, concepto y cantidad). Sin cambiar el script, pero es una heurística: dos cafés de 1,20 € el mismo día parecerían uno y se perdería uno real.
- **c) No reintentar solo los ambiguos**: si hay un error de red tras enviar, el movimiento pasa a "pendiente de confirmar" y el usuario decide (reenviar o descartar) tras mirar Registros. Sin cambios en el script, menos automatismo.

Propuesta por defecto: **(c) de inmediato** y **(a) como mejora posterior** si se quiere la cola automática. La (b) se descarta por el riesgo de perder movimientos reales.

### Criterios de aceptación
- CA6.1: Sin red, al confirmar un movimiento aparece "guardado en el móvil, pendiente de enviar" y el contador sube.
- CA6.2: Al volver la red, el movimiento se envía y desaparece de la cola; aparece en Registros como guardado.
- CA6.3: Simulando la pérdida de respuesta (red cortada tras enviar), el movimiento no se duplica en la hoja (con la opción a) o queda como "pendiente de confirmar" (con la opción c).
- CA6.4: Con `ok: false`, el movimiento no se reintenta solo y muestra el motivo.
- CA6.5: Tras cerrar y abrir la app sin red, la cola sigue ahí.
- CA6.6: La cola ocupa poco y no afecta a las copias por año de `records`.
- CA6.7: `npm run build` sin errores de tipos.

### Impacto
- [useEnvio.ts](../../src/composables/useEnvio.ts): el envío y el paso a la cola.
- Nuevo módulo de cola (p. ej., `src/cola.ts`) con su persistencia.
- Persistencia: `localStorage` basta para unos pocos movimientos (se usa ya para las copias). IndexedDB si se quiere más robustez; localStorage tiene el mismo límite que hoy.
- [useRegistros.ts](../../src/composables/useRegistros.ts) y [ListaMovimientos.vue](../../src/components/registros/ListaMovimientos.vue): mostrar los pendientes.
- [MainForm.vue](../../src/components/MainForm.vue) y su indicador de pendientes.
- **Background Sync** (reintento aunque la app esté cerrada): solo Chrome/Android, necesita un service worker propio (`injectManifest` en vite-plugin-pwa) en lugar del generado (`generateSW`, que es el de hoy según [vite.config.ts](../../vite.config.ts)). Es un cambio grande.
- **Apps Script** (si se elige la opción a): nuevo campo `id`, comprobación de duplicados y `LockService`. Cambio de [contracts.md](../knowledge/contracts.md) y del script.
- [features.md](../knowledge/features.md) dice hoy "No hay cola offline": habría que actualizarlo.

### Esfuerzo
Alto.

### Riesgos
- **Duplicados** (arriba). Es el riesgo que decide el diseño.
- **Background Sync** no existe en iOS ni en Firefox. Sin él, la cola solo se envía con la app abierta.
- **Datos viejos**: un movimiento pendiente puede enviarse días después con la fecha correcta, pero la categoría o el catálogo pueden haber cambiado. Hay que validar contra el catálogo actual al reenviar.
- **Totales incompletos**: los totales del mes y el balance (mejora 2) no incluirían pendientes, y los frecuentes tampoco (ver gastos-frecuentes.md).
- **Probar sin red** en el móvil es fácil de hacer mal (modo avión sí, pero el "online" del navegador es poco fiable). Hay que probarlo con modo avión.
- Sin `LockService`, dos envíos a la vez pueden escribir en la misma fila (ya documentado en contracts.md).

### Preguntas abiertas
1. **[Decisión del usuario] Duplicados**: opción (a) con cambio en el Apps Script, o (c) sin cambio con confirmación manual. Propuesta: (c) primero.
2. [P] **Background Sync**: ¿se quiere reintento con la app cerrada (service worker propio, solo Chrome/Android) o basta con reintentar al abrir y al volver la red? Propuesta: basta con lo segundo.
3. [P] **¿Cuántos pendientes?** Propuesta: sin límite práctico (son pocos).
4. [P] **¿Qué pasa si el catálogo cambia mientras hay pendientes?** Propuesta: se valida al reenviar; si el `tipoGasto` ya no existe, el movimiento queda como "no guardado" para revisar.
5. [P] **Confirmación offline**: ¿se sigue pidiendo confirmación? Propuesta: sí, igual que hoy.
6. [P] **Pendientes en Registros**: f. ¿Cuentan en los totales y el balance? Propuesta: **no** cuentan en los totales, pero aparecen en la lista con la marca. Y: ¿cuentan en frecuentes? Propuesta: no.
7. [P] **Reintento manual**: un botón "Reintentar envío" en la cola. Propuesta: sí.

### Decisiones para implementar (2026-12-22)
- **Duplicados: no se controlan por ahora (decisión del usuario).** Es una app personal y el usuario acepta que, si una petición llega a la hoja pero se pierde la respuesta, el reintento pueda duplicar la fila; lo borrará a mano. Por tanto: **sin cambios en el Apps Script ni en el payload** (no hay campo `id`), y un error de red tras enviar se trata como pendiente y **se reintenta solo** (no hay estado "pendiente de confirmar"). Sustituye a la propuesta (c) y deja la (a) para más adelante. RF6.5 y CA6.3 quedan en suspenso.
- **Cuándo se encola**: si `navigator.onLine` es falso al confirmar, se encola sin intentar el envío; si el `fetch` falla (no llega o no vuelve respuesta) o la respuesta no es JSON, también se encola. Si el servidor responde `ok: false` en un envío normal desde el formulario: tarjeta roja, el formulario conserva lo escrito y el movimiento **no** se queda en la cola (decisión posterior al plan, para corregir p. ej. el token y reenviar sin reescribir). Solo un movimiento que ya estaba en la cola y se rechaza al reintentarlo queda como **rechazado** ("No guardado") con su motivo: no se reintenta solo y se puede reintentar o descartar a mano. El movimiento se guarda en la cola antes del POST y se quita si sale bien o se rechaza, para no perderlo si la app se cierra durante "Enviando…".
- **Estados de un movimiento en la cola**: pendiente, enviando (solo en memoria) y rechazado (con motivo).
- **Reintentos automáticos**, de uno en uno, en orden de llegada y sin dos tandas a la vez: al volver la red (evento `online`), al abrir la app y al volver a ella (`visibilitychange`), y después de cada envío que sale bien. Más un botón "Reintentar" manual. Sin Background Sync: con la app cerrada no se envía nada.
- **Al reenviar**: se usa el token guardado en ese momento (no el de cuando se encoló) y se valida el `tipoGasto` contra el catálogo actual; si ya no existe, pasa a rechazado ("La categoría ya no existe"). Los datos (fecha, concepto, cantidad) son los confirmados, sin cambios.
- **Sin token** al reenviar: no se intenta; siguen pendientes.
- **Persistencia**: `localStorage`, clave nueva `api-cuentas-pendientes` (documentarla en contracts.md). Si los datos guardados no son válidos, se ignoran sin romper la app. Sobrevive a cerrar la app.
- **En Nuevo**: al encolar, en vez de la tarjeta roja, una tarjeta azul "Guardado en el móvil" con los datos y "se enviará al volver la conexión"; el formulario se vacía como tras un guardado (concepto y cantidad). Mientras haya cola, una franja discreta bajo la cabecera: "Sin conexión · N pendientes" (o "N pendientes de enviar" si hay red) con "Ver"; si hay rechazados, se indica. "Ver" abre la lista de la cola: cada movimiento con fecha, concepto, categoría, importe y estado (y motivo si es rechazado), con "Descartar" (pide confirmación) y un "Reintentar" general. Cuando se envía un pendiente, se muestra brevemente que se ha guardado (o simplemente baja el contador; decidirlo en el plan sin añadir ruido).
- **En Registros**: los pendientes y rechazados del año y mes mostrados aparecen en la lista de Movimientos con una marca ("⏱ Pendiente" / "No guardado"), **no cuentan** en tarjetas, balance, comparativas, desglose, vista anual ni búsqueda. Cuando la cola envía algo con éxito y Registros está a la vista, se vuelve a pedir el año para que aparezca ya guardado.
- **Gastos frecuentes** (aún sin implementar): los pendientes no cuentan en ellos.
- Confirmación antes de enviar: se mantiene igual (también sin red).

---

## 7. Vista anual con gráfico de gasto por mes

### Objetivo
Ver de un vistazo el gasto de cada mes del año, y tocar un mes para ir a sus movimientos.

### Requisitos funcionales
- RF7.1: Una tercera vista en Registros, "Año", junto a Movimientos y Desglose en el selector.
- RF7.2: Muestra 12 barras (ENE a DIC) con el gasto total de cada mes del año mostrado. Cada barra tiene su importe.
- RF7.3: Tocar una barra lleva a la vista Movimientos de ese mes.
- RF7.4: El selector de año cambia el año mostrado (las flechas, sin el mes). El mes en curso se marca. Los meses futuros se muestran vacíos, no como 0.
- RF7.5: Propuesta: solo gastos. Ingresos y ahorro por mes, como segunda serie o línea, es opcional (pregunta 7.b).
- RF7.6: Meses sin copia o sin datos se distinguen de un mes con 0 (pregunta 7.d).
- RF7.7: Usa el mismo año que ya se descarga; no hace peticiones nuevas.

### Criterios de aceptación
- CA7.1: Con datos de 2026, aparecen 12 barras con el total de gastos de cada mes, que coinciden con las tarjetas del mes correspondiente.
- CA7.2: Tocar "MAR" abre Movimientos en marzo de ese año.
- CA7.3: Cambiar de año en la vista Año no cambia el mes en la vista Movimientos de forma inesperada (pregunta 7.c).
- CA7.4: Los meses futuros no tienen barra; el mes actual tiene una marca.
- CA7.5: Sin conexión, con la copia del año, la gráfica se ve.
- CA7.6: Las barras funcionan con un dedo sin cambiar de pantalla (el gesto de deslizar no se activa al tocar la gráfica).

### Impacto
- [SelectorVista.vue](../../src/components/registros/SelectorVista.vue): tercera pestaña (hoy solo hay dos; la [transición](../knowledge/architecture.md) no cambia).
- [useResumenMes.ts](../../src/composables/useResumenMes.ts): el tipo `Vista` pasa a tres valores; la agregación por mes sale de `movimientos` del año.
- [SelectorMes.vue](../../src/components/registros/SelectorMes.vue): en la vista Año muestra solo el año.
- [useRegistros.ts](../../src/composables/useRegistros.ts): hace falta poder fijar el mes desde la gráfica (ya existe `irA`).
- Componente nuevo `GraficoAnual.vue` con barras en SVG o CSS propio. Sin librería (ver pregunta 7.a).
- Sin cambios en el Apps Script ni en el contrato.

### Esfuerzo
Medio.

### Riesgos
- **Librería de gráficos**: Chart.js y similares añaden peso (decenas de KB) y una dependencia. Para 12 barras, SVG o CSS propio basta, y encaja con la decisión de no añadir dependencias (iconos en SVG propio, decisiones.md).
- Pasar de la vista Año a Movimientos de un mes mezcla el estado de dos composables (`vista` en useResumenMes y `mes` en useRegistros). Hay que coordinarlo.
- Los gestos: un gráfico con barras tocables dentro de un contenedor que se desliza puede disparar el cambio de pantalla. Hay que marcarlo con `data-no-deslizar` si hace falta.
- La escala con un mes atípico (una compra grande) aplasta el resto de barras. Conviene una nota o un límite.

### Preguntas abiertas
1. [P] **Librería o propia**: propia con SVG/CSS. Propuesta: propia.
2. [P] **¿Ingresos y ahorro en la gráfica?** Propuesta: solo gasto en esta versión; ingresos como segunda barra es un añadido posterior.
3. [P] **Al volver de tocar un mes**, ¿se queda en Movimientos de ese mes? Propuesta: sí.
4. [P] **Meses sin datos**: no se dibuja la barra y se marca "sin datos" (distinto de 0). Propuesta: sí.
5. [P] **Mes atípico**: ¿escala fija o relativa al máximo? Propuesta: relativa al máximo del año.

### Decisiones para implementar (2026-12-22)
El usuario pidió implementarla sin estar presente; se aplican todas las propuestas por defecto y se concreta lo siguiente:
- Gráfico propio (SVG o CSS), sin librerías. Solo gasto. Escala relativa al mes con más gasto del año.
- Al tocar una barra se va a Movimientos de ese mes y se queda ahí.
- Meses futuros: sin barra ni importe. Mes pasado o en curso **sin ningún movimiento** (de ningún tipo): sin barra y "—" ("sin datos"). Mes con movimientos pero sin gastos: barra a 0 y "0 €". El mes en curso se marca (color de marca); el resto, tono más claro.
- Importe bajo/encima de cada barra en formato corto para que quepa (p. ej. "1,2k" o sin decimales) y el detalle completo al tocar o en la lista de abajo; decidirlo en el plan con el ancho de 360 px.
- Encima de la gráfica, cifras del año como en la maqueta que vio el usuario: gastado en el año, media mensual (de los meses con datos hasta el actual), ahorrado en el año (ingresos − gastos, la inversión cuenta como ahorro) y mes más caro. Sin comparación por mes en esta versión.
- En la vista Año el selector inferior muestra solo el año y las flechas cambian de año (sin tocar el mes). El botón flotante solo aparece si se ve otro año y dice "Año actual" (vuelve al mes y año de hoy); en Movimientos y Desglose sigue como "Mes actual". Tocar una barra deja el filtro en "Todos".
- Las tarjetas del mes, la línea de balance y el filtro no se muestran en la vista Año (son del mes); el selector de vista sí.
- Sin peticiones nuevas: usa los movimientos del año ya cargados (y su copia sin conexión).

---

## Dependencias entre mejoras

- **1** es independiente (solo verificación).
- **2** es base de **3** y de **7**: todas usan los totales por clase de [useResumenMes.ts](../../src/composables/useResumenMes.ts).
- **3** depende de **2** (mismos totales) y, para enero, de una petición extra del año anterior.
- **4** es independiente de los totales, pero añade un modo nuevo a la misma vista Movimientos que **2**, **3** y **7** tocan. Conviene hacerla después para no pisar cambios.
- **5** es independiente (manifest y arranque de la app). Puede hacerse en cualquier momento.
- **6** depende de la **decisión del usuario sobre duplicados** y, si se elige la opción (a), de un cambio en el Apps Script. Toca Nuevo (como frecuentes) y la copia de Registros (pendientes en la lista). Es la más grande.
- **7** depende de **2** (la agregación por mes) y de tocar la vista (`SelectorVista`).
- Coordinación con [gastos-frecuentes.md](gastos-frecuentes.md): **1** y **6** tocan el formulario de Nuevo, que el propio documento de frecuentes indica que está en refactor (refactor-legibilidad.md). Conviene cerrar frecuentes primero.
- **6** y frecuentes: los pendientes no cuentan para frecuentes (propuesta en 6.6).

## Orden recomendado

1. **1** Verificar el teclado en el móvil (cinco minutos, sin código).
2. **5** Accesos directos (independiente, bajo riesgo, mejora visible rápida).
3. **2** Balance y % de ahorro (base de 3 y 7; necesita decidir la fórmula).
4. **3** Comparación con el mes anterior (con la regla de enero y el mes en curso decididos).
5. **7** Vista anual (reutiliza la agregación de 2).
6. **4** Búsqueda en el año (modo nuevo de la vista Movimientos, después de 2, 3 y 7).
7. **6** Cola offline (al final, cuando esté decidido el tema de duplicados y el Apps Script).

## Preguntas que bloquean antes de planificar

Solo estas dos bloquean de verdad; el resto tienen propuesta por defecto:
- ~~**Fórmula del % de ahorro**~~ decidida: la inversión cuenta como ahorro.
- **Duplicados en la cola offline** (mejora 6, pregunta 1): ¿se acepta cambiar el Apps Script, o se va sin cambios y con confirmación manual?

---

## Lista de tareas

### 1. Teclado numérico
- [ ] Probar en el OnePlus 10 Pro (PWA instalada) que sale el teclado numérico con tecla de decimal al tocar la cantidad
- [ ] Probar con coma y con punto y comprobar en la hoja que se guarda bien
- [ ] Si no sale numérico, abrir un caso aparte (no tocar `inputmode` sin verlo)

### 2. Balance y % de ahorro
- [x] Decidir la fórmula del %: la inversión cuenta como ahorro, (ingresos − gastos) / ingresos
- [x] Decidir qué se muestra sin ingresos
- [x] Añadir el cálculo del balance y del % a la pantalla Registros
- [ ] Probar los casos: ingresos 0, gastos mayores que ingresos, mes vacío
- [x] Comprobar en 667 px de alto que el bloque no empuja las tarjetas fuera de la vista (360×667, 2026-12-22)
- [x] Actualizar `features.md` (Registros) y `decisions.md` con la fórmula elegida

### 3. Comparación con el mes anterior
- [x] Decidir la regla de enero: año anterior completo en segundo plano; sin datos, texto discreto
- [x] Decidir cómo comparar el mes en curso (mismo día o mes completo)
- [x] Decidir qué se muestra sin datos del mes anterior
- [x] Calcular la variación del mes anterior con los mismos datos del año
- [x] Mostrarla en las tres tarjetas con los colores (gastos e ingresos al revés, inversión neutra)
- [x] Mostrarla en las filas del desglose por categoría
- [x] Probar enero con copia del año anterior y sin ella (2026-12-22)
- [x] Probar mes anterior a 0 y categoría nueva (2026-12-22)
- [x] Actualizar `features.md` y `decisions.md`

### 4. Búsqueda en el año
- [x] Decidir dónde va el buscador y si oculta el selector de mes: lupa en la cabecera; el selector muestra solo el año
- [x] Decidir si busca solo concepto y categoría: sí
- [x] Añadir la normalización (mayúsculas y tildes; la ñ se conserva) para la búsqueda
- [x] Añadir el botón de lupa y el campo de búsqueda en Registros
- [x] Mostrar los resultados agrupados por mes, con el día en cada fila
- [x] Decidir cómo convive con el filtro de categorías: la búsqueda lo ignora (sustituye a RF4.7 y CA4.4)
- [x] Mostrar el número de resultados y la suma solo si es de un único tipo
- [ ] Probar sin conexión con la copia del año, y el teclado abierto en Android
- [x] Actualizar `features.md`

### 5. Accesos directos de la PWA
> Descartada por el usuario (2026-12-22): estas tareas no se harán.
- [ ] Decidir los accesos (propuesta: "Nuevo gasto" y "Registros"; "Nuevo ingreso" opcional)
- [ ] Preparar los iconos de cada acceso (PNG de 96 px o más)
- [ ] Añadir `shortcuts` al manifest en `vite.config.ts`
- [ ] Leer el parámetro de la URL al arrancar y abrir la pantalla indicada
- [ ] Quitar el parámetro de la URL tras usarlo
- [ ] Comprobar `npm run build` y que el manifest generado tiene las URL bajo `/excelCuentasManager/`
- [ ] Probar en el OnePlus 10 Pro: desinstalar, reinstalar y mantener pulsado el icono
- [ ] Actualizar `features.md` y `architecture.md` (manifest y parámetro)

### 6. Guardar sin conexión
- [x] **Decidir (usuario)**: duplicados con cambio en el Apps Script (opción a) o confirmación manual sin cambios (opción c): ninguna; no se controlan por ahora (2026-12-22)
- [x] **Decidir (usuario)**: pendientes en totales y frecuentes: no cuentan
- [x] **Decidir (usuario)**: reintento solo con la app abierta o con Background Sync: solo con la app abierta
- [x] Definir los estados de un movimiento en la cola (pendiente, enviando, rechazado; sin "pendiente de confirmar")
- [x] Guardar la cola en el navegador (antes de cada envío; se quita si el servidor responde)
- [x] Reintentar al volver la red, al abrir la app y con el botón "Reintentar"
- [x] Distinguir `ok: false` (no se reintenta solo) de error de red (se reintenta)
- [x] Mostrar el contador de pendientes en Nuevo y en Registros
- [x] Mostrar los pendientes en la lista de Registros con su marca
- [x] Validar el `tipoGasto` contra el catálogo actual al reenviar
- [ ] ~~**(Usuario, si se elige la opción a)** Cambiar el Apps Script: campo `id`, comprobación de duplicados y `LockService`~~ (descartada por ahora)
- [ ] ~~**(Usuario, si se elige la opción a)** Actualizar `contracts.md` con el nuevo campo y la respuesta~~ (descartada por ahora)
- [ ] Probar con modo avión en el móvil: guardar, cerrar la app, volver la red y comprobar la hoja
- [ ] Probar en el móvil la pérdida de respuesta (red cortada justo tras enviar)
- [x] Actualizar `features.md` (ya no dice "No hay cola offline") y `decisions.md`

### 7. Vista anual
- [x] Decidir librería o propia: propia, con botones y CSS
- [x] Decidir si se incluyen ingresos y ahorro en la gráfica: solo gasto (el ahorro del año va en las cifras de arriba)
- [x] Añadir la tercera pestaña "Año" en el selector de vista
- [x] Adaptar el selector de mes para que en la vista Año muestre solo el año
- [x] Dibujar las 12 barras con el gasto de cada mes, con su importe
- [x] Marcar el mes en curso y distinguir meses sin datos de 0
- [x] Tocar una barra y abrir Movimientos en ese mes
- [x] Marcar `data-no-deslizar` en la gráfica si el gesto interfiere: no hace falta, un toque no cambia de pantalla
- [ ] Probar con dedo en el OnePlus 10 Pro y sin conexión
- [x] Actualizar `features.md`

### Transversal
- [ ] Cerrar o coordinar [gastos-frecuentes.md](gastos-frecuentes.md) antes de tocar el formulario de Nuevo (mejoras 1 y 6)
- [ ] Ejecutar `npm run build` tras cada mejora
- [ ] Actualizar `.claude/knowledge/` en el mismo cambio que cada mejora (README con la fecha, features, decisions)

---

## Zona afectada (orientativo)
- `src/components/nuevo/BarraCantidad.vue` (1)
- `src/composables/useResumenMes.ts`, `src/components/registros/TarjetasResumen.vue`, `src/components/registros/DesgloseGastos.vue`, `src/components/RegistrosView.vue` (2, 3)
- `src/composables/useRegistros.ts` (3, 7)
- `src/components/registros/ListaMovimientos.vue`, `src/components/registros/PanelFiltro.vue` (4)
- `vite.config.ts`, `public/` (iconos), `src/App.vue`, `src/main.ts`, `src/pantallas.ts` (5)
- `src/composables/useEnvio.ts`, nuevo módulo de cola, `src/components/MainForm.vue` (6); Apps Script y `contracts.md` si se elige el id
- `src/components/registros/SelectorVista.vue`, `src/components/registros/SelectorMes.vue`, nuevo `GraficoAnual.vue` (7)
- `.claude/knowledge/features.md`, `decisions.md`, `architecture.md`, `README.md` (todas)
