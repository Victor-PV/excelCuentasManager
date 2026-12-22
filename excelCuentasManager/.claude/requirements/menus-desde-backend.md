# Menús (tipos y categorías) desde el backend

## Objetivo
Que la app deje de tener fija la lista de tipos y categorías de gasto en `MainForm.vue` y la pida al Apps Script (`GET ?endpoint=first_load`), para que los `value` enviados coincidan siempre con los títulos de la hoja y el catálogo viva en un único sitio. Lo usa el propio usuario, que apunta gastos, ingresos e inversiones desde el móvil, a veces sin cobertura.

## Requisitos funcionales
- RF1: Al arrancar la app, si hay token guardado, pedir el catálogo al Apps Script con una petición GET a `endpoint=first_load` y el `token` en la query string.
- RF2: Tras guardar un token nuevo en Ajustes, volver a pedir el catálogo.
- RF3: El catálogo se lee de `data` (array de grupos con `title` y `data[]` de `{ value, print }`). Mapeo de grupos por `title`:
  - `Ingresos` alimenta la opción de tipo **Ingreso** (su `value` es el `tipoGasto` que se envía).
  - `Ahorro` alimenta la opción de tipo **Inversión**.
  - `Gasto` alimenta la lista de categorías de gasto.
- RF4: La opción de tipo **Gasto** y el selector Gasto/Ingreso/Inversión siguen siendo del cliente. Solo cambian los datos que llegan del back, no la estructura del selector.
- RF5: La etiqueta visible de cada opción sale de `print`. Hoy la app muestra "Comer fuera" y el back trae "Comidas fuera"; el cambio de texto es aceptado por el usuario (ver preguntas).
- RF6: El orden de las categorías es el que llega del back. La lógica actual de filas (las más usadas abajo, "Más" tras 7) se mantiene sobre esa lista.
- RF7: Los iconos se asignan por `value`, como hoy. Un `value` sin icono conocido (p. ej. `FORMACION`, o categorías futuras) muestra un icono genérico.
- RF8: Cada respuesta válida se guarda en localStorage con una clave nueva (distinta de `api-cuentas-token`). Esa copia es la última respuesta buena.
- RF9: Si la petición falla (sin red, error de servidor), o no hay token, la app usa la copia guardada.
- RF10: Si la respuesta no es válida (`ok: false`, falta `data`, estructura incorrecta, o no trae los grupos `Gasto` / `Ingresos` / `Ahorro`), la app no sobrescribe la copia guardada y la mantiene.
- RF11: Si no hay copia guardada y la petición falla, la app usa la lista que hoy está fija en el código como reserva.
- RF12: Si la categoría elegida deja de existir en el catálogo nuevo, la app selecciona otra (por defecto, la primera de la lista) sin romper el formulario.
- RF13: Lo demás no cambia: flujo de confirmación, tarjetas de éxito y error, mantenimiento de tipo/fecha/categoría tras guardar, y el payload de `POST` (`token`, `anio`, `mes`, `dia`, `tipoGasto`, `concepto`, `cantidad`).

## Requisitos no funcionales / restricciones
- El `POST` no cambia. Los `value` que se envían salen del catálogo y son texto exacto (mayúsculas y tildes), tal como exige `contracts.md`.
- Los meses (`ENE`…`DIC`) siguen fijos en el cliente, como ahora.
- La clave de localStorage del token (`api-cuentas-token`) no se renombra.
- La clave nueva de caché es distinta de la del token.
- El `GET` no lleva cabeceras personalizadas (sin `Content-Type` ni otras), para evitar preflight CORS, igual que el `POST`.
- Tensión a tener presente: la petición "que deje de estar fijo" convive con la lista de reserva (RF11). La reserva se queda en el código como copia de seguridad, pero ya no es la fuente principal. Hay que tenerlo claro al revisar el resultado.
- Contrato nuevo que hay que documentar: los `title` de los grupos (`Gasto`, `Ingresos`, `Ahorro`) son identificadores para el cliente. Si se renombran en el back, la app pierde esas opciones. Cualquier cambio de título tiene que avisarse.
- Riesgo de seguridad menor: el token viaja en la URL del `GET` (queda en el historial del navegador y en los registros de Google). Con `POST` iba en el cuerpo. El token también ha aparecido en texto plano en esta conversación; conviene valorar rotarlo si se considera sensible.
- La respuesta del GET tiene que ser legible desde el navegador (CORS). Es lo esperable en una web app de Apps Script, pero **no verificado** en este proyecto; el worker debe comprobarlo en la primera prueba.
- Viene del `doGet` del Apps Script, cuyo código no está en el repo (ver [contracts.md](../knowledge/contracts.md)). El `doGet` actual devuelve `MAIN_COMBO` para `first_load`. El `endpoint` `data_by_year` no devuelve datos y no lo usa esta tarea.

## Fuera de alcance
- Pantalla Registros, lectura de movimientos y el endpoint `data_by_year`.
- Cambios en el Apps Script o en la hoja. Esta tarea es solo del cliente (el backend ya está desplegado).
- Iconos nuevos específicos por categoría (solo el genérico para los `value` desconocidos).
- Modo sin conexión completo (cola de envíos): solo se cachea el catálogo.
- Editar el catálogo desde la app.
- Cambiar meses, tipos de payload o el flujo de confirmación.

## Criterios de aceptación
- CA1: Con token válido y conexión, al abrir la app aparecen en el formulario exactamente los tipos y categorías de `MAIN_COMBO` (incluida la que el back tenga y la app no tenía, si se confirma en la pregunta 1).
- CA2: Al enviar un gasto, el `tipoGasto` del `POST` coincide carácter a carácter con el `value` del back (p. ej. `VIDA DIARIA`, `Resumen inversión`).
- CA3: Tras guardar un token nuevo en Ajustes, el catálogo se vuelve a pedir y se actualiza sin recargar la página.
- CA4: Sin conexión y con copia guardada, la app muestra la copia y permite registrar (el envío fallará como hoy, pero la lista se ve).
- CA5: Sin conexión y sin copia guardada, la app muestra la lista de reserva.
- CA6: Una respuesta con `ok: false` o sin `data` no borra la copia buena guardada.
- CA7: Un `value` nuevo en el back aparece con icono genérico y no rompe la lista.
- CA8: Si la categoría elegida desaparece del catálogo, el formulario queda con una categoría válida y el envío usa un `value` existente.
- CA9: `npm run build` pasa (incluye tipos estrictos con `noUncheckedIndexedAccess`).
- CA10: El `POST` sigue sin cabecera `Content-Type` y el payload es idéntico al actual para los mismos datos.
- CA11: Se actualizan `.claude/knowledge/` en el mismo cambio: `contracts.md` (GET, grupos y títulos, clave de caché), `features.md` (catálogo remoto, reserva y offline parcial) y `decisions.md` (decisión sobre reserva y caché). CLAUDE.md lo exige.

## Preguntas resueltas (2026-12-22, por defecto; el usuario puede cambiarlas)
1. **FORMACION**: se muestra. Es el objetivo de centralizar el catálogo en el back.
2. **Carga inicial sin copia**: se muestra la lista de reserva al momento y se sustituye cuando llega la respuesta, sin indicador. Si la categoría o el tipo seleccionado deja de existir en la lista nueva, se vuelve al valor por defecto.
3. **Etiquetas**: manda el `print` del back ("Comidas fuera").

## Viabilidad
**Viable con matices.**

Motivo: la petición ya está implementada en el Apps Script (`first_load` devuelve `MAIN_COMBO` con el mismo formato que usa el cliente), la estructura de datos encaja con los tipos actuales y el cambio queda acotado al cliente. Los `value` de `contracts.md` siguen siendo la referencia, así que el riesgo de romper el guardado es bajo si se mantiene el payload.

Matices y riesgos:
- Que el front dependa de los `title` de los grupos (`Gasto`, `Ingresos`, `Ahorro`) y de su `print`. Un cambio de nombre en el back rompe la app sin fallar el build. Hay que documentarlo como contrato.
- La respuesta del GET y el CORS no se han probado desde el navegador en este proyecto (solo el POST).
- El token va en la URL del GET (ver restricciones).
- El cambio de la lista de categorías afecta a la distribución en filas (7 visibles + "Más", filas de 4 columnas): hay que volver a probar en pantalla baja y alta.
- La categoría por defecto (`VIDA DIARIA`) podría desaparecer del back; RF12 lo cubre, pero conviene vigilarlo.

## Zona afectada (orientativo)
- `src/components/MainForm.vue`: listas `tipos` y `categorias` (hoy fijas), `ENDPOINT` y `API_KEY_TITLE` (la petición nueva usa el mismo endpoint de la web app), `categoria` por defecto, ajustes de token (`guardarToken`) como disparador de la recarga.
- `src/icons.ts` y `src/components/AppIcon.vue`: icono genérico para `value` desconocidos.
- Un módulo nuevo de lectura de catálogo y caché (el `analyst` decidirá dónde; no se diseña aquí).
- Knowledge a actualizar: `.claude/knowledge/contracts.md`, `features.md`, `decisions.md`.
