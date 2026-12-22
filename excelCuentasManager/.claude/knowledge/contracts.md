# Contratos con el Apps Script / Google Sheets

Verificado: 2026-12-22 (lado cliente, contra MainForm.vue, envio.ts, cola.ts, config.ts, catalogo.ts y registros.ts) y 2026-12-22 (lado servidor, contra el código del Apps Script que pegó el usuario). El código del Apps Script **no está en este repo** (contiene el token): lo del lado servidor puede quedarse desfasado si se cambia el script.

> ⚠️ Cambiar cualquier cosa de este documento puede hacer que los movimientos no se guarden, o se guarden en otro sitio, **sin que falle el build**. Cualquier cambio aquí requiere cambiar también el Apps Script y/o la hoja.

## Endpoint

- La misma URL atiende `POST` (guardar) y `GET` (leer el catálogo, ver "Lectura").
- `POST` a la URL de la web app de Apps Script (constante `ENDPOINT` en config.ts).
- El cuerpo es `JSON.stringify(payload)` **sin cabecera `Content-Type`**, así que se envía como `text/plain`. Esto evita la petición preflight de CORS, que Apps Script no admite. **No añadir `Content-Type: application/json`.**

## Payload de la petición

| Campo | Tipo | Valores |
|---|---|---|
| `token` | string | El token que guarda el usuario |
| `anio` | number | Ej. `2026` |
| `mes` | string | `ENE` `FEB` `MAR` `ABR` `MAY` `JUN` `JUL` `AGO` `SEP` `OCT` `NOV` `DIC` (exactamente así) |
| `dia` | number | 1–31 |
| `tipoGasto` | string | Ver tabla siguiente; **texto exacto, con mayúsculas y tildes** |
| `concepto` | string | Texto libre (se le quitan los espacios de los extremos). Nunca vacío: si el usuario no escribe nada, el nombre visible de la categoría (`print`) o "Ingreso"/"Inversión" |
| `cantidad` | number | > 0, con hasta 2 decimales, separador `.` |

El único sitio que hace el `POST` es [src/envio.ts](../../src/envio.ts). Los movimientos de la cola sin conexión se envían con este mismo payload: su `id`, su `motivo` y su `causa` no viajan.

### Valores de `tipoGasto`

La hoja los usa para decidir en qué bloque o fila se guarda el movimiento.

| Tipo en la UI | `tipoGasto` enviado |
|---|---|
| Ingreso | `Resumen ingresos` |
| Inversión | `Resumen inversión` |
| Gasto → Comida | `COMIDA` |
| Gasto → Vida diaria | `VIDA DIARIA` |
| Gasto → Comidas fuera | `COMIDAS FUERA` |
| Gasto → Transporte | `TRANSPORTE` |
| Gasto → Hogar | `HOGAR` |
| Gasto → Mensualidades | `MENSUALIDADES` |
| Gasto → Ocio | `OCIO` |
| Gasto → Caprichos | `CAPRICHOS` |
| Gasto → Cacharros | `CACHARROS` |
| Gasto → Sanidad | `SANIDAD` |
| Gasto → Ropa | `ROPA` |
| Gasto → Viajes | `VIAJES` |
| Gasto → Regalos | `REGALOS` |
| Gasto → Formación | `FORMACION` |
| Gasto → Otros | `OTROS` |

La etiqueta visible puede cambiar libremente; el `value` no.

El catálogo vive en `MAIN_COMBO` (`constants.gs`) y el cliente lo lee con `GET first_load`. La tabla refleja ese catálogo. Para añadir una categoría hay que ponerla en `MAIN_COMBO` y crear su bloque en la hoja.

## Cómo guarda el servidor (`doPost`)

1. Compara `token` con la constante `API_TOKEN` del script.
2. Abre la pestaña llamada como el año (`String(anio)`). Si no existe, falla con un error genérico.
3. Busca en ella la celda cuyo texto sea **exactamente** `"<mes> - <tipoGasto>"` (con `trim()` a ambos), p. ej. `ENE - COMIDA`. Por eso `mes` y `tipoGasto` tienen que coincidir letra por letra con los títulos de la hoja; el servidor no los valida contra ninguna lista.
4. Desde dos filas por debajo del título, baja por esa columna hasta la primera celda vacía y escribe tres columnas: `"DD."` (día con cero delante), `concepto`, `cantidad`. Si la celda siguiente al hueco tiene contenido (la fila de total), inserta antes una fila nueva para mantener un hueco libre encima del total.
5. Pinta en cebra (`#efefef` / `#ffffff`) las columnas D–O de la fila escrita y de la siguiente.

No usa `LockService`: dos envíos simultáneos podrían escribir en la misma fila. Por eso el cliente pone sus envíos en fila y nunca hace dos `POST` a la vez (dentro de una misma pestaña). Tampoco es idempotente: cada petición que recibe escribe una fila, así que reintentar un envío cuya respuesta se perdió lo duplica (aceptado, ver [decisions.md](decisions.md)).

La constante `MONTH_NAMES` del script coincide con lo que envía la app (`ENE`…`DIC`; se corrigió el 2026-12-22, antes decía `SEPT` y `DEC`). `doPost` no la usa para validar; `records` sí.

## Respuesta

JSON. Hay dos formas:

**Respuesta normal** (`ok` presente):

| Campo | Cuándo | Uso en el cliente |
|---|---|---|
| `ok` | siempre | `true` = guardado |
| `message` | `ok` | Siempre `"Registro guardado"`. Título de la tarjeta de éxito |
| `fecha` | `ok` | `"<mes>/<anio>"`, p. ej. `ENE/2026`. No se usa. (El servidor **no** devuelve `mes`; por eso llegaba vacío.) |
| `tipoGasto` | `ok` | El mismo valor enviado, **sin `#`**. El cliente quita `#` igualmente; es inofensivo |
| `cantidad`, `concepto` | `ok` | Los mismos valores enviados. Se muestran en la tarjeta. Si falta alguno (o `tipoGasto`), se muestra lo enviado |
| `error` | `!ok` | `"Token incorrecto, introduce el correcto"` o `"Error guardando el registro."` (no se encontró el bloque o no hubo hueco en 1000 filas). Se muestra en la tarjeta de error, bajo "No se ha podido guardar" |

**Excepción** (hoja no encontrada o cualquier error de JavaScript, p. ej. pestaña del año inexistente): el script respondía `{ status: 'error', messsage: "Error: ..." }`, con `messsage` escrito con tres `s` y **sin `ok` ni `error`**. El usuario dice que **ya ha corregido la errata** en el script (2026-12-22), así que ahora debería llegar `message` **(no verificado contra el código del script)**. El cliente lo trata como fallo y muestra ese texto sin el "Error: " inicial (`motivoDeError` en [envio.ts](../../src/envio.ts), que acepta `error`, `messsage` o `message`; se deja `messsage` por si se despliega una versión antigua del script). Antes del 2026-12-22 la app mostraba `undefined`.

Errores del lado del cliente (no vienen del script): si la petición no llega o tarda más de 60 s, "No hay conexión o el servidor no responde"; si la respuesta no es JSON, "Respuesta no válida del servidor". En los dos casos el movimiento se queda en la cola como pendiente, con su `causa` (el texto se ve en la pantalla Pendientes al reintentar). Cualquier JSON sin `ok: true` cuenta como rechazo.

## Lectura (`doGet`)

El script lee `token`, `endpoint`, `anio` y `mes` de la query string (`?token=…&endpoint=…`). El cliente hace el `GET` sin cabeceras, para evitar el preflight de CORS. El token viaja en la URL. Verificado 2026-12-22: la respuesta es legible desde el navegador. Apps Script responde con un 302 a `script.googleusercontent.com/macros/echo?user_content_key=…`, que es la que trae el JSON (`Access-Control-Allow-Origin: *`).

- `first_load` → `{ ok: true, data: MAIN_COMBO }`. Lo usa [src/catalogo.ts](../../src/catalogo.ts).
- `records` → movimientos de una pestaña de año (ver abajo). Desplegado y probado por el usuario el 2026-12-22. Lo usa [src/registros.ts](../../src/registros.ts), siempre sin `mes`. Sustituye al antiguo `data_by_year`, que ya no existe.
- Otro valor o token incorrecto → `{ ok: false, message: "..." }` (aquí el error va en `message`, no en `error` como en el POST).

### `records`

Petición: `?endpoint=records&anio=2026[&mes=DIC]&token=…`. `anio` es obligatorio; `mes` es opcional (una de las abreviaturas de `MONTH_NAMES`, que en el script ya coincide con las de la app: `ENE`…`DIC`). Sin `mes` devuelve el año entero.

Respuesta: `{ ok: true, data: { anio, records: [...] } }`, con cada registro así:

| Campo | Tipo | Notas |
|---|---|---|
| `mes` | string | `ENE`…`DIC`, sacado del título del bloque |
| `tipoGasto` | string | Lo que va tras `" - "` en el título: el mismo `value` del catálogo (`COMIDA`, `Resumen ingresos`…) |
| `dia` | number \| null | `null` si la celda del día no es un número |
| `concepto` | string | Texto tal como se ve en la hoja (siempre string, aunque sea "12") |
| `cantidad` | number | Valor real de la celda; `0` si no es número |
| `fila` | number | Fila de la hoja (base 1). Para editar o borrar en el futuro |

Orden: cronológico por mes y día; los registros sin día van al final de su mes. Dentro del mismo día el orden no está garantizado.

Errores (`ok: false`): falta `anio` o no es entero, `mes` no válido, no existe la pestaña del año.

Cómo lee: carga la pestaña entera de una vez (`getDisplayValues` + `getValues`), busca celdas cuyo texto sea `"<MES> - <tipo>"` con un mes de `MONTH_NAMES`, se salta la fila de cabecera y lee día/concepto/cantidad (columnas del título, +1 y +2) hasta la primera fila con las tres vacías (el hueco antes del total). Los totales no se leen: si hacen falta, los suma el cliente.

El cliente rechaza la respuesta entera (fallo de formato) si `ok` no es `true` ni `false`, si `data.records` no es un array o si algún registro no cumple los tipos de la tabla (`mes` debe ser una de las abreviaturas).

### Formato de `data` en `first_load`

Array de grupos `{ title, data: [{ value, print }] }`. Los `title` son identificadores para el cliente: **renombrarlos en el script deja a la app sin esas opciones**, sin que falle el build.

| `title` | Uso en el cliente |
|---|---|
| `Gasto` | Lista de categorías, en ese orden. `value` = `tipoGasto`, `print` = etiqueta |
| `Ingresos` | `value` del primer elemento = `tipoGasto` de Ingreso. La etiqueta del selector es del cliente |
| `Ahorro` | `value` del primer elemento = `tipoGasto` de Inversión. La etiqueta del selector es del cliente |

El cliente rechaza la respuesta entera si `ok` no es `true`, si falta alguno de los tres grupos, si alguno está vacío, si un `value` o `print` no es un texto no vacío, o si hay `value` repetidos dentro de un grupo.

## Almacenamiento local

- `localStorage['api-cuentas-token']`: el token. **No renombrar la clave**, o los usuarios con la app instalada perderán el token guardado.
- `localStorage['api-cuentas-catalogo']`: el `data` de la última respuesta válida de `first_load`. Si no es válido, se ignora.
- `localStorage['api-cuentas-registros-<anio>']`: los `records` de la última respuesta válida de `records` para ese año. Si no es válido, se ignora.
- `localStorage['api-cuentas-pendientes']`: la cola de movimientos que no consta que estén en la hoja ([src/cola.ts](../../src/cola.ts)). Array en orden de llegada de `{ id, anio, mes, dia, tipoGasto, concepto, cantidad, motivo, causa? }`. Todo envío del formulario se guarda aquí **antes** del `POST` y se quita cuando el servidor responde (guardado o rechazado). `motivo: null` = pendiente; texto = rechazado al reintentarlo desde la cola. `causa` es el último intento fallido de un pendiente: `"sin-conexion"` (la petición no llegó), `"sin-respuesta"` (cortada a los 60 s) o `"respuesta-no-valida"` (llegó una respuesta que no es JSON). Es opcional y no se valida: si falta (nunca intentado, o cola del formato anterior) cuenta como `"sin-conexion"`. El token no se guarda aquí. Los elementos no válidos se ignoran; con la cola vacía se borra la clave. **No renombrar la clave ni los campos**: se perderían movimientos sin enviar.
- `localStorage['api-cuentas-tema']`: `claro` u `oscuro`, el tema elegido con el botón. Si no está o tiene otro valor, se sigue el del sistema. La clave está escrita en dos sitios que deben coincidir: [index.html](../../index.html) (se lee antes de pintar) y [useTema.ts](../../src/composables/useTema.ts).
- `localStorage['api-cuentas-conceptos']`: conceptos sugeridos en este dispositivo ([src/conceptos.ts](../../src/conceptos.ts)). Array de `{ texto, tipoGasto, veces, ultimo }` (`ultimo` en milisegundos), máximo 500. Los elementos no válidos se ignoran. **No renombrar la clave ni los campos**: se perdería la lista.
- `localStorage['api-cuentas-conceptos-rellenados']`: `1` cuando ya se ha hecho el relleno inicial desde la hoja. Si se renombra o se borra, se repite y vuelven las sugerencias quitadas.
