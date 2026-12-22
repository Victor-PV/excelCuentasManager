# Plan: Menús (tipos y categorías) desde el backend

Requisitos: .claude/requirements/menus-desde-backend.md

## Solución elegida

- Módulo nuevo `src/catalogo.ts` con los tipos, la lista de reserva, la validación, la caché y el `GET`. Justificación: `MainForm.vue` ya tiene unas 900 líneas y esta lógica no depende de la interfaz.
- `MainForm.vue` arranca con la copia guardada (o la reserva) y la sustituye cuando llega una respuesta válida.
- Los iconos se quedan en `MainForm.vue`, asignados por `value`, con un icono genérico nuevo `tag`.
- El selector conserva sus textos `Gasto` / `Ingreso` / `Inversión` (RF4). Del back solo se toma el `value` de `Ingresos` y `Ahorro` (primer elemento de cada grupo). `print` se usa como etiqueta de las categorías de gasto.
- La constante `ENDPOINT` se queda en `MainForm.vue` y se pasa como parámetro al módulo.

Descartado:
- Toda la lógica dentro de `MainForm.vue`: lo alarga con validación y caché que no son de interfaz.
- Cachear con el service worker (`runtimeCaching`): guardaría también respuestas `ok: false` y usaría el token como parte de la clave.
- Usar el `print` de `Ingresos` / `Ahorro` en el selector: cambiaría el botón a "Guardar ingresos", en contra de RF4.

## Contratos que no se pueden romper

- `POST`: mismo `fetch(ENDPOINT, { method: 'POST', body: JSON.stringify(payload) })`, sin cabeceras, con los campos `token`, `anio`, `mes`, `dia`, `tipoGasto`, `concepto`, `cantidad`.
- `tipoGasto` es el `value` tal cual: sin `trim`, sin cambiar mayúsculas ni tildes.
- Meses: `ENE FEB MAR ABR MAY JUN JUL AGO SEP OCT NOV DIC`, fijos en el cliente.
- `localStorage['api-cuentas-token']` no se renombra. La clave nueva de caché es `api-cuentas-catalogo`.
- `GET`: `ENDPOINT?endpoint=first_load&token=…`, sin segundo argumento en `fetch` (ni cabeceras ni opciones).
- Títulos de grupo, exactos: `Gasto`, `Ingresos`, `Ahorro`.

## No tocar

- `src/App.vue`, `src/main.ts`, `src/style.css`, `src/components/AppIcon.vue`, `src/components/RegistrosView.vue`.
- `vite.config.ts`, `package.json`, `tsconfig*.json`, `.claude/requirements/`.
- El `<template>` y el `<style>` de `MainForm.vue`: no cambian.
- Las funciones `handleSubmit` y `confirmarEnvio`: no cambian.
- El Apps Script.
- No hacer `git commit`, `git push`, cambiar de rama ni `npm run deploy`.
- No escribir ningún token en ningún archivo.

## Pasos

Entre los pasos 3 y 8 el proyecto puede no compilar. Es normal: la compilación se comprueba en el paso 10.

1. **`src/icons.ts`**: añadir el icono genérico. Sustituir

```ts
  more: 'M6 12h.01M12 12h.01M18 12h.01',
```

por

```ts
  more: 'M6 12h.01M12 12h.01M18 12h.01',
  tag: 'M4 4h7l9 9-7 7-9-9zM8.5 8.5h.01',
```

   - Comprobación: `tag:` aparece una sola vez en el archivo.

2. **`src/catalogo.ts`** (archivo nuevo): crearlo con exactamente este contenido.

```ts
// Catálogo de tipos y categorías: lo sirve el Apps Script (GET first_load),
// se guarda la última respuesta buena y hay una reserva si no hay ninguna.

export interface Opcion {
  value: string // texto exacto que se envía como "tipoGasto"
  print: string // texto visible
}

export interface Catalogo {
  ingreso: string
  inversion: string
  gastos: [Opcion, ...Opcion[]]
}

const CLAVE_CACHE = 'api-cuentas-catalogo'

// Solo se usa si no hay copia guardada. La fuente principal es el backend
export const CATALOGO_RESERVA: Catalogo = {
  ingreso: 'Resumen ingresos',
  inversion: 'Resumen inversión',
  gastos: [
    { value: 'COMIDA', print: 'Comida' },
    { value: 'VIDA DIARIA', print: 'Vida diaria' },
    { value: 'COMIDAS FUERA', print: 'Comer fuera' },
    { value: 'TRANSPORTE', print: 'Transporte' },
    { value: 'HOGAR', print: 'Hogar' },
    { value: 'MENSUALIDADES', print: 'Mensualidades' },
    { value: 'OCIO', print: 'Ocio' },
    { value: 'CAPRICHOS', print: 'Caprichos' },
    { value: 'CACHARROS', print: 'Cacharros' },
    { value: 'SANIDAD', print: 'Sanidad' },
    { value: 'ROPA', print: 'Ropa' },
    { value: 'VIAJES', print: 'Viajes' },
    { value: 'REGALOS', print: 'Regalos' },
    { value: 'OTROS', print: 'Otros' }
  ]
}

function esObjeto(x: unknown): x is Record<string, unknown> {
  return typeof x === 'object' && x !== null
}

function esOpcion(x: unknown): x is Opcion {
  return esObjeto(x)
    && typeof x.value === 'string' && x.value !== ''
    && typeof x.print === 'string' && x.print !== ''
}

// Opciones del grupo con ese título, o null si falta, está vacío, mal formado o repite valores
function leerGrupo(data: unknown[], title: string): [Opcion, ...Opcion[]] | null {
  const grupo = data.find(g => esObjeto(g) && g.title === title)
  if (!esObjeto(grupo) || !Array.isArray(grupo.data)) return null
  const opciones: unknown[] = grupo.data
  if (!opciones.every(esOpcion)) return null
  if (new Set(opciones.map(o => o.value)).size !== opciones.length) return null
  const [primera, ...resto] = opciones
  return primera ? [primera, ...resto] : null
}

// Valida el "data" de la respuesta (o de la copia guardada)
function parsearCatalogo(data: unknown): Catalogo | null {
  if (!Array.isArray(data)) return null
  const gastos = leerGrupo(data, 'Gasto')
  const ingresos = leerGrupo(data, 'Ingresos')
  const ahorro = leerGrupo(data, 'Ahorro')
  if (!gastos || !ingresos || !ahorro) return null
  return { ingreso: ingresos[0].value, inversion: ahorro[0].value, gastos }
}

export function leerCatalogoGuardado(): Catalogo | null {
  try {
    return parsearCatalogo(JSON.parse(localStorage.getItem(CLAVE_CACHE) ?? 'null'))
  } catch {
    return null
  }
}

// Devuelve null si falla la petición o la respuesta no vale; en ese caso no toca la copia guardada
export async function descargarCatalogo(endpoint: string, token: string): Promise<Catalogo | null> {
  try {
    const params = new URLSearchParams({ endpoint: 'first_load', token })
    // Sin cabeceras, para evitar el preflight de CORS
    const res = await fetch(`${endpoint}?${params}`)
    const json: unknown = await res.json()
    if (!esObjeto(json) || json.ok !== true) return null
    const catalogo = parsearCatalogo(json.data)
    if (!catalogo) return null
    try {
      localStorage.setItem(CLAVE_CACHE, JSON.stringify(json.data))
    } catch {
      // Sin espacio para la copia: se usa igualmente lo descargado
    }
    return catalogo
  } catch {
    return null
  }
}
```

   - Comprobación: el archivo existe y en él no aparece la palabra `headers`.

3. **`src/components/MainForm.vue`**, imports. Sustituir

```ts
import { ref, computed, onMounted, onUnmounted } from 'vue'
import AppIcon from './AppIcon.vue'
import type { IconName } from '../icons'
```

por

```ts
import { ref, shallowRef, computed, onMounted, onUnmounted } from 'vue'
import AppIcon from './AppIcon.vue'
import type { IconName } from '../icons'
import { CATALOGO_RESERVA, descargarCatalogo, leerCatalogoGuardado, type Catalogo } from '../catalogo'
```

   - Comprobación: hay un solo `import` desde `'../catalogo'`.

4. **`src/components/MainForm.vue`**, `guardarToken`. Sustituir

```ts
  showAjustes.value = !token.value
}

function toggleAjustes() {
```

por

```ts
  showAjustes.value = !token.value
  cargarCatalogo()
}

function toggleAjustes() {
```

   - Comprobación: `guardarToken` termina llamando a `cargarCatalogo()`. La función se define en el paso 8.

5. **`src/components/MainForm.vue`**, tipos y categorías. Sustituir todo el bloque que empieza en la línea `// ---- Tipo de movimiento ----` y termina en la línea `const categoria = ref('VIDA DIARIA')` (ambas incluidas; contiene `tipos` y el array fijo `categorias`) por

```ts
// ---- Tipo de movimiento ----
type Tipo = 'gasto' | 'ingreso' | 'inversion'
const tipos: { id: Tipo; label: string }[] = [
  { id: 'gasto', label: 'Gasto' },
  { id: 'ingreso', label: 'Ingreso' },
  { id: 'inversion', label: 'Inversión' }
]
const tipo = ref<Tipo>('gasto')

// Los "value" son los textos que el Apps Script busca en la hoja: vienen del backend (ver catalogo.ts)
const catalogo = shallowRef<Catalogo>(leerCatalogoGuardado() ?? CATALOGO_RESERVA)

// Icono según el "value"; los que no estén aquí usan el genérico
const ICONOS = new Map<string, IconName>([
  ['COMIDA', 'cart'],
  ['VIDA DIARIA', 'sun'],
  ['COMIDAS FUERA', 'cutlery'],
  ['TRANSPORTE', 'bus'],
  ['HOGAR', 'home'],
  ['MENSUALIDADES', 'repeat'],
  ['OCIO', 'gamepad'],
  ['CAPRICHOS', 'star'],
  ['CACHARROS', 'plug'],
  ['SANIDAD', 'health'],
  ['ROPA', 'shirt'],
  ['VIAJES', 'suitcase'],
  ['REGALOS', 'gift'],
  ['OTROS', 'box']
])
const categorias = computed<{ value: string; label: string; icon: IconName }[]>(() =>
  catalogo.value.gastos.map(g => ({ value: g.value, label: g.print, icon: ICONOS.get(g.value) ?? 'tag' }))
)
const NUM_PRINCIPALES = 7
const categoria = ref<string>(
  catalogo.value.gastos.some(g => g.value === 'VIDA DIARIA') ? 'VIDA DIARIA' : catalogo.value.gastos[0].value
)
```

   - Comprobación: la línea siguiente al bloque nuevo sigue siendo `const verTodas = ref(false)`.

6. **`src/components/MainForm.vue`**, usos de `categorias` (ahora es un `computed` y en el script necesita `.value`). Tres sustituciones.

   6a. Sustituir

```ts
const filasCategorias = computed(() => Math.ceil((listaCompleta.value ? categorias.length : NUM_PRINCIPALES + 1) / COLUMNAS))
```

por

```ts
const filasCategorias = computed(() => Math.ceil((listaCompleta.value ? categorias.value.length : NUM_PRINCIPALES + 1) / COLUMNAS))
```

   6b. Sustituir

```ts
  if (listaCompleta.value) return categorias
  const principales = categorias.slice(0, NUM_PRINCIPALES)
  const elegida = categorias.find(c => c.value === categoria.value)
```

por

```ts
  if (listaCompleta.value) return categorias.value
  const principales = categorias.value.slice(0, NUM_PRINCIPALES)
  const elegida = categorias.value.find(c => c.value === categoria.value)
```

   6c. Sustituir

```ts
const categoriaGuardada = computed(() => categorias.find(c => c.value === resultTipoGasto.value))
```

por

```ts
const categoriaGuardada = computed(() => categorias.value.find(c => c.value === resultTipoGasto.value))
```

   - Comprobación: en `<script setup>` no queda ningún `categorias.length`, `categorias.slice` ni `categorias.find` sin `.value` delante.

7. **`src/components/MainForm.vue`**, `tipoGasto`. Sustituir

```ts
const tipoGasto = computed(() =>
  tipo.value === 'gasto' ? categoria.value : (tipos.find(t => t.id === tipo.value)!.value as string)
)
```

por

```ts
const tipoGasto = computed(() => {
  if (tipo.value === 'ingreso') return catalogo.value.ingreso
  if (tipo.value === 'inversion') return catalogo.value.inversion
  return categoria.value
})
```

   - Comprobación: el archivo ya no contiene `.value as string` ni `'Resumen ingresos'`.

8. **`src/components/MainForm.vue`**, carga del catálogo. Justo **antes** de la línea `// Valida y pide confirmación; no envía nada`, insertar

```ts
// ---- Catálogo remoto ----
function aplicarCatalogo(nuevo: Catalogo) {
  catalogo.value = nuevo
  const gastos = nuevo.gastos.map(g => g.value)
  if (!gastos.includes(categoria.value)) categoria.value = nuevo.gastos[0].value
  // Si el movimiento a confirmar usa un valor que ya no existe, se cierra el diálogo sin enviar
  const validos = [...gastos, nuevo.ingreso, nuevo.inversion]
  if (pendiente.value && !validos.includes(pendiente.value.tipoGasto)) dialogo.value?.close()
}

async function cargarCatalogo() {
  if (!token.value) return
  const nuevo = await descargarCatalogo(ENDPOINT, token.value)
  if (nuevo) aplicarCatalogo(nuevo)
}
onMounted(cargarCatalogo)

```

   - Comprobación: `cargarCatalogo` aparece tres veces (llamada en `guardarToken`, definición y `onMounted`).

9. **Actualizar knowledge** (`.claude/knowledge/`).

   ### 9.1 `contracts.md`

   a) Sustituir `Verificado: 2026-12-17 (lado cliente, contra MainForm.vue) y 2026-12-22` por `Verificado: 2026-12-22 (lado cliente, contra MainForm.vue y catalogo.ts) y 2026-12-22`.

   b) Bajo `## Endpoint`, añadir como primera viñeta:

```markdown
- La misma URL atiende `POST` (guardar) y `GET` (leer el catálogo, ver "Lectura").
```

   c) En la tabla "Valores de `tipoGasto`", sustituir `| Gasto → Comer fuera | `COMIDAS FUERA` |` por `| Gasto → Comidas fuera | `COMIDAS FUERA` |`, y añadir antes de la fila `Gasto → Otros` esta fila:

```markdown
| Gasto → Formación | `FORMACION` |
```

   d) Sustituir los dos párrafos que van desde `La etiqueta visible puede cambiar libremente; el `value` no.` hasta `el cliente no lo lee.` por:

```markdown
La etiqueta visible puede cambiar libremente; el `value` no.

El catálogo vive en `MAIN_COMBO` (`constants.gs`) y el cliente lo lee con `GET first_load`. La tabla refleja ese catálogo. Para añadir una categoría hay que ponerla en `MAIN_COMBO` y crear su bloque en la hoja.
```

   e) Sustituir toda la sección que empieza en `## Lectura (`doGet`, sin terminar)` y termina justo antes de `## Almacenamiento local` por:

```markdown
## Lectura (`doGet`)

El script lee `token` y `endpoint` de la query string (`?token=…&endpoint=…`). El cliente hace el `GET` sin cabeceras, para evitar el preflight de CORS. El token viaja en la URL. Que la respuesta sea legible desde el navegador (CORS) está **(no verificado)**.

- `first_load` → `{ ok: true, data: MAIN_COMBO }`. Lo usa [src/catalogo.ts](../../src/catalogo.ts).
- `data_by_year` → sin implementar: devuelve `{ ok: true }` sin datos. El cliente no lo usa.
- Otro valor o token incorrecto → `{ ok: false, message: "..." }` (aquí el error va en `message`, no en `error` como en el POST).

### Formato de `data` en `first_load`

Array de grupos `{ title, data: [{ value, print }] }`. Los `title` son identificadores para el cliente: **renombrarlos en el script deja a la app sin esas opciones**, sin que falle el build.

| `title` | Uso en el cliente |
|---|---|
| `Gasto` | Lista de categorías, en ese orden. `value` = `tipoGasto`, `print` = etiqueta |
| `Ingresos` | `value` del primer elemento = `tipoGasto` de Ingreso. La etiqueta del selector es del cliente |
| `Ahorro` | `value` del primer elemento = `tipoGasto` de Inversión. La etiqueta del selector es del cliente |

El cliente rechaza la respuesta entera si `ok` no es `true`, si falta alguno de los tres grupos, si alguno está vacío, si un `value` o `print` no es un texto no vacío, o si hay `value` repetidos dentro de un grupo.
```

   f) En `## Almacenamiento local`, añadir esta viñeta:

```markdown
- `localStorage['api-cuentas-catalogo']`: el `data` de la última respuesta válida de `first_load`. Si no es válido, se ignora.
```

   ### 9.2 `features.md`

   a) Sustituir `Verificado: 2026-12-19 ·` por `Verificado: 2026-12-22 ·`.

   b) Sustituir `Por defecto, "Vida diaria". Las filas van de abajo arriba: las más usadas quedan abajo, junto al pulgar. Hay 14:` por `Por defecto, "Vida diaria" (o la primera de la lista si no existe). La lista y su orden vienen del backend; las filas van de abajo arriba, así que las primeras quedan junto al pulgar. Las categorías sin icono propio usan uno genérico:`

   c) Justo antes de `## Token de acceso`, insertar:

```markdown
## Catálogo de tipos y categorías

- Al abrir la app (si hay token) y al guardar el token, se pide el catálogo al Apps Script.
- Mientras llega, o si falla, se usa la última copia buena guardada en el navegador; si no hay ninguna, una lista de reserva incluida en el código. No hay indicador de carga ni aviso de fallo.
- Si la categoría elegida deja de existir, se selecciona la primera. Si el movimiento pendiente de confirmar usa un valor que ya no existe, la confirmación se cierra sin enviar.

```

   d) Sustituir `- El token se guarda en el navegador (`localStorage`) y se envía con cada movimiento.` por `- El token se guarda en el navegador (`localStorage`) y se envía con cada movimiento y al pedir el catálogo.`

   e) Sustituir `- No funciona sin conexión: es una PWA instalable, pero el envío necesita red y no hay cola offline.` por `- No funciona del todo sin conexión: el catálogo se ve gracias a la copia guardada, pero el envío necesita red y no hay cola offline.`

   ### 9.3 `architecture.md`

   a) Sustituir `Verificado: 2026-12-19` por `Verificado: 2026-12-22`.

   b) Sustituir `[PWA Vue (GitHub Pages)] --POST JSON--> [Google Apps Script (web app)] --> [Google Sheets]` por `[PWA Vue (GitHub Pages)] --POST JSON / GET catálogo--> [Google Apps Script (web app)] --> [Google Sheets]`

   c) En la tabla de piezas, sustituir `**Toda la lógica y la UI del alta**: estado, catálogo de categorías, cálculo de la fecha, llamada al endpoint y resultado` por `**Lógica y UI del alta**: estado, iconos por categoría, cálculo de la fecha, envío y resultado`, y añadir debajo de esa fila:

```markdown
| [src/catalogo.ts](../../src/catalogo.ts) | Catálogo de tipos y categorías: `GET first_load`, validación, copia en `localStorage` y lista de reserva |
```

   d) Sustituir `4. Calcula `tipoGasto`: si es un gasto, el `value` de la categoría; si es un ingreso o una inversión, el texto fijo correspondiente.` por `4. Calcula `tipoGasto`: si es un gasto, el `value` de la categoría; si es un ingreso o una inversión, el `value` que da el catálogo.`

   e) En "Dónde cambiar cosas habituales", sustituir las filas "Añadir o renombrar una categoría", "Cambiar qué categorías se ven sin pulsar "Más"" y "Añadir o cambiar un icono" por estas tres, en el mismo sitio que las originales:

```markdown
| Añadir o renombrar una categoría | `MAIN_COMBO` en el Apps Script (fuera del repo). **Ojo**: el `value` debe existir en la hoja; ver contracts.md. La reserva está en `CATALOGO_RESERVA` (catalogo.ts) |
| Cambiar qué categorías se ven sin pulsar "Más" | Orden del grupo `Gasto` en `MAIN_COMBO` + `NUM_PRINCIPALES` (MainForm.vue). Las 4 primeras son la fila de abajo, la más cercana al pulgar |
| Añadir o cambiar un icono | `src/icons.ts`, y el mapa `ICONOS` (por `value`) en MainForm.vue |
```

   ### 9.4 `decisions.md`

   Insertar justo antes de `## 2026-12-19 · Dos pantallas con selector inferior`:

```markdown
## 2026-12-22 · Catálogo desde el backend, con copia y reserva
- **Decisión**: las categorías y los `value` de ingreso e inversión se leen con `GET first_load`. Se guarda la última respuesta válida en `localStorage` y el código conserva una lista de reserva. El selector Gasto/Ingreso/Inversión y los iconos siguen siendo del cliente.
- **Motivo**: un único catálogo, el del script, sin perder el uso del formulario sin cobertura.
- **Descartado**: solo la lista fija en el cliente (se desincroniza); caché con el service worker (guardaría también respuestas de error); tomar del back las etiquetas del selector (cambiaría su texto).

```

   - Comprobación: los cuatro archivos tienen los textos nuevos; `contracts.md` ya no contiene `sin terminar` ni `el cliente no lo lee`.

## Verificación final

10. Ejecutar en `D:\Desarrollo\excelCuentasManager\excelCuentasManager`:

```
npm run build
```

Resultado esperado: termina con código 0, sin errores de `vue-tsc` ni de `vite build`. Si `npm` no está disponible, decirlo en el informe y no darlo por bueno. Si hay errores, parar e informar con el texto exacto.

Checklist contra los requisitos:

| Requisito | Paso |
|---|---|
| RF1 | 2, 8 |
| RF2, CA3 | 4, 8 |
| RF3, RF4 | 2, 5, 7 |
| RF5, RF6 | 5, 6 |
| RF7, CA7 | 1, 5 |
| RF8 a RF10, CA4, CA6 | 2 |
| RF11, CA5 | 2, 5 |
| RF12, CA8 | 5, 8 |
| RF13, CA10 | `handleSubmit` y `confirmarEnvio` sin cambios |
| CA9 | 10 |
| CA11 | 9 |

Pruebas manuales (las hace el usuario con `npm run dev` y su token; el worker las deja como pendientes en su informe):

1. Con token y red: en la pestaña Red del navegador hay un `GET …?endpoint=first_load&token=…` sin preflight `OPTIONS` y sin error de CORS. Aparecen 15 categorías, incluidas "Formación" (icono genérico) y "Comidas fuera" (CA1).
2. Enviar un gasto de prueba: el `tipoGasto` del `POST` es el `value` exacto y no hay cabecera `Content-Type: application/json` (CA2, CA10).
3. Recargar con la red cortada: se ve la copia guardada (CA4).
4. Borrar `api-cuentas-catalogo` y recargar con la red cortada (en `npm run dev`): se ven las 14 de reserva (CA5).
5. Guardar un token incorrecto: `api-cuentas-catalogo` no cambia (CA6). Guardar el correcto: se repite el `GET` sin recargar (CA3).
6. Comprobar la rejilla en una pantalla de menos de 840 px de alto (7 + "Más") y en una de 840 px o más.

## Riesgos

- **CORS del `GET` sin probar**: si falla, la app sigue en silencio con la copia o la reserva. Se detecta con la prueba manual 1.
- **Fallo silencioso**: un token incorrecto o un cambio de títulos en el script tampoco muestra aviso. Se detecta en la pestaña Red.
- **`FORMACION` sin bloque en la hoja**: el envío daría "Error guardando el registro.". Comprobar que la pestaña del año tiene las celdas `<MES> - FORMACION`.
- **Cambia la posición de las categorías**: manda el orden del back. La fila de abajo pasa a ser Vida diaria, Mensualidades, Comida y Hogar.
- **Varios elementos en `Ingresos` o `Ahorro`**: solo se usa el primero.
