# Pantalla "Pendientes" (tercera pestaña)

Fecha: 2026-12-22 · Pedido por el usuario tras ver la maqueta en el chat · Depende de la cola sin conexión ([mejoras-diarias.md](mejoras-diarias.md), mejora 6, aún sin commitear en develop).

## Objetivo
Tener un sitio fijo, siempre a mano, para ver los envíos que no constan en la hoja (sin conexión, sin respuesta o rechazados) y reintentarlos o descartarlos a mano. Hoy la lista solo se abre desde la franja "Ver", que solo aparece cuando hay algo.

## Requisitos funcionales

### Navegación
- RF1: La barra inferior pasa a tener tres pestañas, en este orden: **Nuevo · Registros · Pendientes**. Mismo estilo que ahora (pastilla deslizante bajo la activa), repartidas a partes iguales. Deben caber a 360 px de ancho con sus iconos (icono nuevo para Pendientes, de línea como los demás).
- RF2: La pestaña Pendientes lleva un **número rojo** (insignia) con el total de la cola (pendientes + no guardados) cuando es mayor que 0. Sin nada, no lleva número. Accesible: el botón dice p. ej. "Pendientes, 3 sin guardar".
- RF3: El gesto de deslizar sigue el orden de la barra: desde Nuevo a la izquierda → Registros; desde Registros a la izquierda → Pendientes, a la derecha → Nuevo; desde Pendientes a la derecha → Registros, a la izquierda nada (resistencia como hoy en los extremos). La transición entre pantallas se mantiene y va en el sentido correcto también al saltar de Nuevo a Pendientes con la barra.
- RF4: Pendientes conserva su estado al cambiar de pantalla (v-show, como las otras dos) y tiene un único elemento raíz (lo exige la transición).

### La pantalla
- RF5: Cabecera con el título "Pendientes" y, si hay algo en la cola, un botón "Reintentar todo" (con icono). Sin conexión el botón sigue disponible (intenta igualmente, como el "Reintentar" actual).
- RF6: Debajo, una línea de estado de la conexión: sin conexión → "Sin conexión · se enviarán solos al volver la red"; con conexión y pendientes → "Se enviarán solos" (o el estado de la tanda en curso, "Enviando…"); si la última tanda falló, su motivo.
- RF7: Dos grupos, en este orden, solo si tienen algo:
  - **"No guardados · N"** (rechazados): cada uno con icono de la categoría, concepto, "categoría · fecha", importe, el **motivo** en rojo y dos acciones: **Reintentar** (solo ese) y **Descartar**.
  - **"Pendientes de enviar · N"**: cada uno con icono, concepto, "categoría · fecha" y **por qué no se envió** en tono ámbar: "sin conexión" (no había red o la petición no llegó) o "sin respuesta (lento)" (se cortó a los 60 s esperando). Acción: **Descartar**. Si nunca se ha intentado (encolado sin red), "sin conexión". El que se está enviando muestra "Enviando…" y no se puede descartar en ese momento.
- RF8: Descartar pide confirmación (como hoy en el diálogo: confirmación en la propia fila, "¿Descartar? No se guardará." con No/Sí).
- RF9: Vacía: icono de "hecho" en verde, "Todo está guardado en la hoja" y debajo "Aquí aparecerá lo que se apunte sin conexión o no se pueda guardar."
- RF10: Orden dentro de cada grupo: el orden de la cola (el de llegada, que es el de envío).

### Cambios en lo existente
- RF11: El "Ver" de la franja de pendientes (en Nuevo y en Registros) lleva a la pestaña Pendientes. El diálogo de la cola desaparece (la pantalla lo sustituye): no debe quedar código muerto.
- RF12: La cola guarda, para cada pendiente, el **motivo del último intento fallido** (sin conexión / sin respuesta), además del motivo de rechazo que ya guarda. Debe seguir leyendo las colas guardadas con el formato anterior (sin ese campo) como "sin conexión". Actualizar el formato en contracts.md (la clave `api-cuentas-pendientes` no cambia).
- RF13: Reintentar un solo movimiento rechazado: lo envía ese (respetando que no haya dos envíos a la vez); si sale bien, desaparece; si vuelve a rechazarse, se actualiza el motivo; si falla por red, pasa a pendiente.
- RF14: Nada de esto cambia el envío, el payload ni el Apps Script.

## Requisitos no funcionales
- Mismo estilo que el resto (colores de style.css, componentes pequeños, estilos scoped, comentarios en español con cabecera y JSDoc, botones ≥ 44 px, importes con euros() de formato.ts).
- Solo tema claro. Ancho máx. 480 px como las otras pantallas.
- `npm run build` sin errores. Actualizar `.claude/knowledge/` en el mismo cambio (features, architecture —incluida la receta "Añadir una pantalla", que ahora tendrá un ejemplo de tres—, decisions, contracts).

## Fuera de alcance
- Historial de lo ya enviado.
- Background Sync, control de duplicados, cambios en el Apps Script.

## Criterios de aceptación
- CA1: Con 3 en la cola (1 rechazado, 2 pendientes) la pestaña muestra "3" y la pantalla los dos grupos con sus motivos.
- CA2: Un pendiente encolado sin red dice "sin conexión"; uno cortado a los 60 s dice "sin respuesta (lento)".
- CA3: "Reintentar" en un rechazado lo envía solo a él; "Reintentar todo" envía rechazados y pendientes en orden.
- CA4: Descartar pide confirmación y lo quita; la insignia baja.
- CA5: El "Ver" de la franja abre la pestaña Pendientes.
- CA6: Deslizar recorre Nuevo ↔ Registros ↔ Pendientes con la transición en el sentido correcto; los clics de la barra también.
- CA7: Una cola guardada con el formato anterior se sigue leyendo.
- CA8: A 360×667 caben las tres pestañas y la pantalla se ve bien.
- CA9: `npm run build` sin errores.
