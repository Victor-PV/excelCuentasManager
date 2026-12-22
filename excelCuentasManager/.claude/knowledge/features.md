# Funcionalidades actuales

Verificado: 2026-12-22 · Código: [src/components/MainForm.vue](../../src/components/MainForm.vue)

## Pantallas

Un selector fijo en la parte inferior cambia entre las dos pantallas. Lo escrito en el formulario se conserva al cambiar.

- **Nuevo** (por defecto): el formulario para registrar un movimiento.
- **Registros**: vacía por ahora. Mostrará los movimientos guardados cuando se decidan su diseño y el endpoint de lectura.

## Registrar un movimiento (Nuevo)

Pensada para usarse con una mano. De arriba abajo:

1. **Tipo**: Gasto (por defecto), Ingreso o Inversión, con un selector segmentado.
2. **Categoría**, solo si es un gasto. Por defecto, "Vida diaria" (o la primera de la lista si no existe). La lista y su orden vienen del backend; las filas van de abajo arriba, así que las primeras quedan junto al pulgar. Las categorías sin icono propio usan uno genérico:
   - En pantallas altas (840 px o más) se ven todas.
   - En las más bajas se ven 7 y "Más" muestra el resto; al elegir una, la lista se pliega y la elegida sigue a la vista.
3. **Fecha**: Hoy (por defecto), Ayer u Otra; "Otra" muestra un campo de fecha nativo.
4. **Concepto**, que es obligatorio.
5. **Barra inferior fija**, al alcance del pulgar:
   - **Cantidad** en euros. Acepta coma o punto decimal y se redondea a 2 decimales. Tiene que ser mayor que 0.
   - **Botón "Guardar gasto / ingreso / inversión"**.

Al pulsar guardar se abre una ventana de **confirmación** con la cantidad, el concepto, la categoría (o el tipo) y la fecha. No se envía nada hasta pulsar "Enviar"; "Cerrar" vuelve al formulario sin perder lo escrito.

Tras confirmar:
- Aparece arriba una tarjeta flotante que no bloquea el formulario y se puede cerrar con la X:
  - **Éxito** (verde): cantidad en grande, concepto, categoría y fecha elegida para el movimiento (p. ej. "18 dic 2026"). Se cierra sola a los 6 s.
  - **Error** (rojo, mismo diseño): "No se ha podido guardar", el motivo y los datos que se intentaron guardar. Se queda hasta cerrarla o volver a enviar.
- Si todo fue bien, se vacían la cantidad y el concepto; el tipo, la fecha y la categoría se mantienen para apuntar varios seguidos.
- Mientras se envía, el formulario queda deshabilitado.

## Catálogo de tipos y categorías

- Al abrir la app (si hay token) y al guardar el token, se pide el catálogo al Apps Script.
- Mientras llega, o si falla, se usa la última copia buena guardada en el navegador; si no hay ninguna, una lista de reserva incluida en el código. No hay indicador de carga. Si la descarga falla (sin conexión, `{ ok: false }` del servidor, por ejemplo con token incorrecto, o respuesta con otro formato), aparece una franja ámbar bajo la cabecera con el motivo y un botón "Reintentar"; desaparece en cuanto una descarga sale bien. Sin token no se intenta descargar ni se avisa.
- Si la categoría elegida deja de existir, se selecciona la primera. Si el movimiento pendiente de confirmar usa un valor que ya no existe, la confirmación se cierra sin enviar.

## Token de acceso

- El botón de ajustes de la cabecera abre "Ajustes", donde se pega y guarda el token.
- Si no hay token guardado, Ajustes se abre automáticamente y no se puede enviar.
- El token se guarda en el navegador (`localStorage`) y se envía con cada movimiento y al pedir el catálogo.

## Lo que la app NO hace (hoy)

- No lista, edita ni borra movimientos: eso se hace en la hoja de cálculo.
- No funciona del todo sin conexión: el catálogo se ve gracias a la copia guardada, pero el envío necesita red y no hay cola offline.
- No tiene modo oscuro: siempre usa el tema claro, por decisión de diseño (ver [decisions.md](decisions.md)).
