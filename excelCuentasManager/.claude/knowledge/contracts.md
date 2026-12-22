# Contratos con el Apps Script / Google Sheets

Verificado: 2026-12-17 (lado cliente, contra MainForm.vue) y 2026-12-22 (lado servidor, contra el código del Apps Script que pegó el usuario). El código del Apps Script **no está en este repo** (contiene el token): lo del lado servidor puede quedarse desfasado si se cambia el script.

> ⚠️ Cambiar cualquier cosa de este documento puede hacer que los movimientos no se guarden, o se guarden en otro sitio, **sin que falle el build**. Cualquier cambio aquí requiere cambiar también el Apps Script y/o la hoja.

## Endpoint

- `POST` a la URL de la web app de Apps Script (constante `ENDPOINT` en MainForm.vue).
- El cuerpo es `JSON.stringify(payload)` **sin cabecera `Content-Type`**, así que se envía como `text/plain`. Esto evita la petición preflight de CORS, que Apps Script no admite. **No añadir `Content-Type: application/json`.**

## Payload de la petición

| Campo | Tipo | Valores |
|---|---|---|
| `token` | string | El token que guarda el usuario |
| `anio` | number | Ej. `2026` |
| `mes` | string | `ENE` `FEB` `MAR` `ABR` `MAY` `JUN` `JUL` `AGO` `SEP` `OCT` `NOV` `DIC` (exactamente así) |
| `dia` | number | 1–31 |
| `tipoGasto` | string | Ver tabla siguiente; **texto exacto, con mayúsculas y tildes** |
| `concepto` | string | Texto libre (se le quitan los espacios de los extremos) |
| `cantidad` | number | > 0, con hasta 2 decimales, separador `.` |

### Valores de `tipoGasto`

La hoja los usa para decidir en qué bloque o fila se guarda el movimiento.

| Tipo en la UI | `tipoGasto` enviado |
|---|---|
| Ingreso | `Resumen ingresos` |
| Inversión | `Resumen inversión` |
| Gasto → Comida | `COMIDA` |
| Gasto → Vida diaria | `VIDA DIARIA` |
| Gasto → Comer fuera | `COMIDAS FUERA` |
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
| Gasto → Otros | `OTROS` |

La etiqueta visible puede cambiar libremente; el `value` no.

El script tiene su propio catálogo en `MAIN_COMBO` (`constants.gs`), con los mismos `value` más **`FORMACION`**, que la app no ofrece. Hoy solo lo usa el `doGet` a medio hacer (ver más abajo); el cliente no lo lee.

## Cómo guarda el servidor (`doPost`)

1. Compara `token` con la constante `API_TOKEN` del script.
2. Abre la pestaña llamada como el año (`String(anio)`). Si no existe, falla con un error genérico.
3. Busca en ella la celda cuyo texto sea **exactamente** `"<mes> - <tipoGasto>"` (con `trim()` a ambos), p. ej. `ENE - COMIDA`. Por eso `mes` y `tipoGasto` tienen que coincidir letra por letra con los títulos de la hoja; el servidor no los valida contra ninguna lista.
4. Desde dos filas por debajo del título, baja por esa columna hasta la primera celda vacía y escribe tres columnas: `"DD."` (día con cero delante), `concepto`, `cantidad`. Si la celda siguiente al hueco tiene contenido (la fila de total), inserta antes una fila nueva para mantener un hueco libre encima del total.
5. Pinta en cebra (`#efefef` / `#ffffff`) las columnas D–O de la fila escrita y de la siguiente.

No usa `LockService`: dos envíos simultáneos podrían escribir en la misma fila.

La constante `MONTH_NAMES` del script (`SEPT`, `DEC`…) **no se usa y no coincide** con lo que envía la app (`SEP`, `DIC`). No tomarla como referencia.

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

**Excepción** (hoja no encontrada o cualquier error de JavaScript, p. ej. pestaña del año inexistente): `{ status: 'error', messsage: "Error: ..." }`, con `messsage` escrito con tres `s` y **sin `ok` ni `error`**. El cliente lo trata como fallo pero muestra el texto `undefined`.

## Lectura (`doGet`, sin terminar)

El script tiene un `doGet` que el cliente **no usa**. Lee `token` y `endpoint` de la query string (`?token=…&endpoint=…`):

- `first_load` → `{ ok: true, data: MAIN_COMBO }`.
- `data_by_year` → sin implementar: devuelve `{ ok: true }` sin datos.
- Otro valor o token incorrecto → `{ ok: false, message: "..." }` (aquí el error va en `message`, no en `error` como en el POST).

Es el punto de partida natural para el endpoint de lectura que necesita la pantalla de Registros.

## Almacenamiento local

- `localStorage['api-cuentas-token']`: el token. **No renombrar la clave**, o los usuarios con la app instalada perderán el token guardado.
