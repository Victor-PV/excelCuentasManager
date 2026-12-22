# Pantalla de Registros

## Objetivo
Mostrar en la app los movimientos guardados en la hoja de cada año (resumen del mes, lista filtrable por categoría y desglose de gastos) para consultarlos desde el móvil sin abrir Google Sheets. Para el propio usuario, en uso personal.

## Requisitos funcionales

### Carga de datos
- RF1: Al entrar en Registros se piden los movimientos del año mostrado con una única petición por año (`endpoint=records&anio=<año>`, sin `mes`). El filtro por mes se hace en el cliente.
- RF2: Se guarda una copia local por año, con una clave nueva (distinta de la del token y la del catálogo). Al entrar, la pantalla muestra la copia de inmediato si existe y la sustituye al llegar la respuesta.
- RF3: Sin conexión, la pantalla funciona con la copia del año que se esté viendo.
- RF4: Hay un botón de actualizar que vuelve a pedir el año mostrado.
- RF5: Cada vez que se entra en Registros se vuelve a pedir el año mostrado, mostrando antes la copia al instante. Así aparece lo guardado desde Nuevo y lo editado a mano en la hoja.
- RF6: Cambiar de año con las flechas lanza la petición de ese año. Cambiar de mes dentro del mismo año no lanza ninguna petición.
- RF7: Si la descarga falla, aparece una franja ámbar con el motivo y un botón "Reintentar", como en el catálogo. Si ya hay copia, se sigue mostrando.
- RF8: Motivos distinguibles: sin conexión; `{ ok: false }` del servidor (se muestra su `message`, p. ej. token incorrecto o pestaña del año inexistente); respuesta con otro formato.
- RF9: Sin token no se hace ninguna petición y se muestra un mensaje que lleva a Ajustes.

### Selector de mes
- RF10: El título de la pantalla es "Registros". Debajo hay un selector con flechas ‹ y › y el texto "Mes Año" (p. ej. "Diciembre 2026").
- RF11: Al entrar, el selector se sitúa en el mes actual del dispositivo.
- RF12: Las flechas recorren los meses de forma continua: de diciembre a enero se avanza de año, y de enero a diciembre se retrocede de año.

### Resumen del mes
- RF13: Tres tarjetas con la suma en € del mes: Gastos, Ingresos e Invertido.
- RF14: Tocar Ingresos abre Movimientos filtrado por ingresos. Tocar Invertido abre Movimientos filtrado por inversión. Tocar Gastos abre Movimientos filtrado por todas las categorías de gasto.

### Selector de vista
- RF15: Debajo de las tarjetas hay un selector de dos opciones: "Movimientos" y "Desglose". No se usa la palabra "Registros" en este selector.

### Movimientos
- RF16: La lista se agrupa por día, con lo más reciente arriba (el servidor lo entrega en orden cronológico, así que se invierte).
- RF17: Cabecera de cada día con el día de la semana y el número (p. ej. "Jueves 18") y el total de gastos de ese día.
- RF18: Si el número de día no existe en ese mes (p. ej. 31 en un mes de 30 días), se muestra el número sin día de la semana.
- RF19: Cada fila muestra el icono de la categoría, el concepto, el nombre de la categoría debajo del concepto y la cantidad a la derecha.
- RF20: Los ingresos llevan su icono y la cantidad en verde con signo "+".
- RF21: Los movimientos sin día (`dia` = null) van en un grupo "Sin día" al final de la lista del mes.
- RF22: Si el mes no tiene movimientos (o el filtro no deja ninguno), se muestra un mensaje de lista vacía.

### Filtro (solo en Movimientos)
- RF23: Una sola línea encima de la lista con un botón compacto: icono de filtro, texto "Todos" o los nombres elegidos (o "N categorías" si no caben) y chevron. Con filtro activo, el botón se marca en el color de marca.
- RF24: A la derecha de esa línea: número de movimientos mostrados. La suma en € solo se muestra cuando lo filtrado es de un único tipo (solo categorías de gasto, solo Ingresos o solo Inversión); con "Todos" o con mezcla de tipos, solo el número.
- RF25: Al tocar el botón se despliega una selección múltiple con casillas, en este orden:
  - "Todos".
  - Separador.
  - Ingresos e Inversión.
  - Separador.
  - Título "Gastos" y las categorías de gasto, cada una con su icono y su número de movimientos del mes.
- RF26: Solo aparecen las opciones que tienen movimientos en el mes mostrado.
- RF27: El desplegable tiene un pie con "Quitar filtro" y "Listo". Tocar fuera del desplegable lo cierra.
- RF28: El filtro se mantiene al cambiar de mes o de año.

### Desglose
- RF29: Solo aparecen las categorías de gasto con movimientos en el mes, ordenadas de mayor a menor importe.
- RF30: Cada categoría muestra su importe, su porcentaje sobre el total de gastos del mes y una barra proporcional.
- RF31: Ingresos e inversión no aparecen en el desglose.
- RF32: Tocar una categoría cambia a Movimientos con el filtro puesto solo en esa categoría (sustituye al filtro anterior).
- RF33: Si el mes no tiene gastos, se muestra un mensaje de vacío.

### Clasificación e iconos
- RF34: El nombre y el icono de cada `tipoGasto` salen del catálogo, igual que en la pantalla Nuevo.
- RF35: Los `value` "Resumen ingresos" (campo `ingreso` del catálogo) y "Resumen inversión" (campo `inversion`) son ingreso e inversión. El resto de `tipoGasto` son gasto.
- RF36: Un `tipoGasto` desconocido se muestra con su texto tal cual y un icono genérico, y cuenta como gasto (en las tarjetas, en el desglose y en el filtro, bajo "Gastos").

## Requisitos no funcionales / restricciones
- RNF1: Contrato de lectura intocable: `GET` con `endpoint=records`, `anio` obligatorio y sin `mes`, y `token`. La petición se hace sin cabeceras (sin `Content-Type`), igual que la del catálogo, para evitar CORS con preflight. Esta pantalla solo lee: no escribe nada.
- RNF2: La copia por año usa una clave nueva en `localStorage`. No se renombran las claves existentes (`api-cuentas-token`, `api-cuentas-catalogo`).
- RNF3: Solo se valida lo que llega de la respuesta (forma, tipos). Una respuesta mal formada se trata como fallo de formato y no sustituye a la copia.
- RNF4: El mapa de iconos y nombres por `tipoGasto` se comparte entre Nuevo y Registros. No puede haber dos copias.
- RNF5: Los iconos nuevos (filtro, chevrons de las flechas, ingreso e inversión) se añaden al conjunto de SVG propio. No se añaden dependencias.
- RNF6: Mes actual, día de la semana y textos de fecha en español, con la fecha local del dispositivo.
- RNF7: Importes en euros con formato español. Una cantidad que llega como 0 se muestra como 0, sin ocultarla.
- RNF8: Estilo de la app: variables de `src/style.css`, solo tema claro, ancho máximo de 480 px como la pantalla actual, botones y controles de al menos 44 px de alto, y la barra inferior de navegación visible en todo momento.
- RNF9: Lo escrito en Nuevo no se pierde al pasar por Registros (se mantiene el `v-show` actual).
- RNF10: Restricción conocida y aceptada: el token viaja en la URL del `GET`, igual que en el catálogo.
- RNF11: El orden de los movimientos dentro de un mismo día no está garantizado por el servidor. La pantalla no debe depender de él.

## Fuera de alcance
- Editar o borrar movimientos, aunque la respuesta trae `fila`.
- Gráficos.
- Cargar varios años en paralelo o precargar años.
- Cambios en el Apps Script.
- Cola offline o envío diferido.
- Modo oscuro.
- Buscador por texto del concepto (no se ha pedido).
- Indicar la antigüedad de la copia sin conexión (ver preguntas).

## Criterios de aceptación
- CA1: `npm run build` termina sin errores de tipos ni de compilación.
- CA2: Con token y red, al entrar en Registros sale exactamente una petición `GET` con `endpoint=records`, `anio` del año mostrado y sin `mes`.
- CA3: Cambiar de mes no genera ninguna petición. Cambiar de año genera una petición por cambio.
- CA4: Con copia guardada y sin red, la pantalla muestra los movimientos de la copia y la franja ámbar con "Reintentar". Al pulsarlo con red, la franja desaparece y la lista se actualiza.
- CA5: Sin token, no sale ninguna petición y aparece el mensaje que lleva a Ajustes.
- CA6: Cada entrada en Registros lanza una petición del año mostrado; tras guardar un movimiento en Nuevo, aparece al entrar.
- CA7: Ingresos de la tarjeta = suma de los movimientos `Resumen ingresos` del mes. Invertido = suma de `Resumen inversión`. Gastos = suma del resto. Los tres totales cuadran con la suma de todos los movimientos del mes.
- CA8: La suma de los importes del desglose es igual a la tarjeta Gastos. Los porcentajes suman el 100 % (con redondeo).
- CA9: Con el filtro "Gastos", no aparece ningún ingreso ni inversión. Con "Ingresos", solo ingresos. Con un filtro de un único tipo, la suma a la derecha coincide con la de los movimientos mostrados; con "Todos" o mezcla de tipos no se muestra suma.
- CA10: Tocar una categoría en Desglose abre Movimientos con solo esa categoría filtrada.
- CA11: Un movimiento sin día aparece en el grupo "Sin día" al final de la lista del mes.
- CA12: Un movimiento con un día que no existe en ese mes se muestra con su número y sin día de la semana.
- CA13: Un `tipoGasto` no presente en el catálogo se muestra con su texto, con icono genérico, y suma en Gastos.
- CA14: En el desplegable del filtro solo aparecen las opciones con movimientos en el mes. "Quitar filtro" deja "Todos". "Listo" y tocar fuera lo cierran.
- CA15: El filtro se mantiene al cambiar de mes. Si deja la lista vacía, aparece el mensaje de vacío.
- CA16: La barra inferior sigue visible en Registros. La pantalla Nuevo conserva lo escrito al pasar por Registros.
- CA17: Ningún botón ni control de la pantalla mide menos de 44 px de alto.
- CA18: Los iconos de Nuevo siguen igual tras mover el mapa de iconos a un módulo compartido.
- CA19: En `.claude/knowledge/` quedan actualizados: `features.md` (Registros ya no está "vacía"), `contracts.md` (quitar "El cliente aún no lo usa" y documentar la clave nueva de la copia), `decisions.md` (nueva entrada con el diseño aprobado) y `README.md` (fecha de verificación). El cambio de knowledge va en el mismo cambio que el código.
- CA20: No hay cambios en el Apps Script ni en el `endpoint` existente.

## Preguntas resueltas (2026-12-22)
El usuario pidió arrancar el flujo con lo acordado; se aplican las propuestas por defecto de las seis preguntas (puede cambiarlas después).

1. Carga sin copia: mientras llega la respuesta y no hay copia del año, la lista queda vacía. ¿Se muestra el texto "Cargando…" en su lugar? Propuesta: sí, un texto simple sin spinner.
2. Iconos de ingreso e inversión: el conjunto de iconos actual no tiene ninguno para ingreso ni para inversión, y se necesitan para las filas de Ingresos e Inversión y para sus opciones del filtro. ¿Se dibujan dos iconos nuevos de línea o se reutiliza alguno existente? Propuesta: dos iconos nuevos de línea, del mismo estilo.
3. Copia sin conexión: ¿se indica la fecha de la última actualización de la copia? Propuesta: no, solo el aviso de "Reintentar" cuando falla la descarga.
4. Categorías desconocidas en el filtro: ¿aparecen en "Gastos" con su texto tal cual? Propuesta: sí, como cualquier categoría de gasto.
5. Límite de años: ¿las flechas tienen límite? Propuesta: no hay límite. Un año sin pestaña en la hoja muestra el error del servidor (RF8).
6. Filtro al recargar la app: ¿se recuerda entre sesiones? Propuesta: no, arranca en "Todos" y en el mes actual.

## Viabilidad
**Viable.**

Motivo:
- El back ya está hecho, desplegado y probado por el usuario, con la forma de respuesta documentada en `contracts.md`.
- El patrón a imitar ya existe: la copia local, la franja de reintento y la validación del catálogo (`src/catalogo.ts`).
- El diseño está aprobado con maquetas y las decisiones de datos están tomadas.

Riesgos:
- **Iconos compartidos**: el mapa de iconos por categoría vive hoy dentro de `MainForm.vue`. Moverlo puede romper los iconos de Nuevo si no se cubre con el criterio CA18.
- **Fechas**: el día de la semana sale de la fecha. Los días que no existen en el mes (RF18) deben tratarse, no calcularse mal.
- **Orden dentro del día**: no está garantizado (RNF11). Si importa, habría que decidirlo; la propuesta es no depender de él.
- **Tamaño de la copia**: una copia por año en `localStorage`. Un año de movimientos son unas pocas filas, así que el espacio no es un problema real, pero cada año visto ocupa su parte del cupo.
- **Token en la URL** del `GET`: ya está aceptado para el catálogo (RNF10).
- **Decisión anterior**: `decisions.md` descarta un primer boceto de Registros que "no convenció" y pide preguntar antes de retomarlo. El diseño actual lo aprueba el usuario con maquetas, así que se registra como decisión nueva.
- **Lectura sin escritura**: no hay riesgo de datos, porque la pantalla no envía nada.

## Zona afectada (orientativo)
- `src/components/RegistrosView.vue`: pantalla que se implementa (hoy está vacía).
- `src/catalogo.ts` o un módulo compartido nuevo: nombre e icono de cada `tipoGasto`, y la lectura de la copia por año. Es el patrón a imitar.
- `src/components/MainForm.vue`: de aquí sale el mapa de iconos (lo usa Nuevo).
- `src/icons.ts`: iconos nuevos (filtro, chevrons de las flechas, ingreso e inversión).
- `src/App.vue`: en principio sin cambios; la navegación ya existe.
- `src/style.css`: variables de color y tamaño ya existentes.
- `.claude/knowledge/features.md`, `contracts.md`, `decisions.md` y `README.md`: actualización obligatoria (CA19).

Hueco en knowledge: `features.md` y `contracts.md` no documentan dónde vive el mapa de iconos por `tipoGasto` (está en `MainForm.vue`) ni qué iconos existen en `icons.ts`. Los dos datos salen de leer el código, así que conviene añadirlos al cerrar este cambio.
