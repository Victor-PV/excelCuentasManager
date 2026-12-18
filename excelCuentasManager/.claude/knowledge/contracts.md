# Contratos con el Apps Script / Google Sheets

Verificado: 2026-12-17 (lado cliente, contra MainForm.vue). El código del Apps Script **no está en este repo**: lo del lado servidor se deduce de cómo lo usa el cliente.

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

## Respuesta

JSON con:

| Campo | Cuándo | Uso en el cliente |
|---|---|---|
| `ok` | siempre | `true` = guardado |
| `message` | `ok` | Título de la tarjeta de éxito |
| `mes` | no siempre | No se usa. En un guardado real del 2026-12-18 parece que llegó vacío o ausente **(no verificado)**; la tarjeta muestra la fecha elegida en el formulario |
| `tipoGasto` | `ok` | Se muestra quitando los `#` **(el servidor parece devolver el nombre de la fila o el bloque con `#`; no verificado)** |
| `cantidad`, `concepto` | `ok` | Se muestran en la tarjeta. Si falta alguno (o `tipoGasto`), se muestra lo enviado |
| `error` | `!ok` | Se muestra en la tarjeta de error, bajo "No se ha podido guardar" |

## Almacenamiento local

- `localStorage['api-cuentas-token']`: el token. **No renombrar la clave**, o los usuarios con la app instalada perderán el token guardado.
