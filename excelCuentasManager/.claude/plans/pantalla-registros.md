# Plan: Pantalla de Registros

Requisitos: .claude/requirements/pantalla-registros.md

Todas las rutas son relativas a `D:\Desarrollo\excelCuentasManager\excelCuentasManager`.

## Solución elegida

Solo cliente. `RegistrosView` pide el año entero con `GET records`, lo valida, lo guarda en `localStorage` por año y filtra por mes en memoria.

- **Partición en componentes** (`ListaMovimientos`, `FiltroTipos`, `DesgloseGastos`, `AvisoFallo`): cada bloque tiene su plantilla y estilos propios y en un solo archivo serían más de 600 líneas; `AvisoFallo` además evita duplicar la franja ámbar.
- **Cuándo se pide** (acordado con el usuario): en **cada entrada** a la pantalla, al cambiar de año y con los botones "Actualizar" y "Reintentar". La copia se muestra al instante mientras llega la respuesta, sin "Cargando…". Cambiar de mes dentro del mismo año no pide nada. Como se pide siempre al entrar, **no hay marca de copia vieja** ni se toca el envío de `MainForm`.
- **Suma junto al filtro** (acordado con el usuario): el número de movimientos se muestra siempre; la suma en € solo si el filtro es de un único tipo (categorías de gasto, Ingresos o Inversión).
- **Catálogo compartido**: el `shallowRef` del catálogo pasa de `MainForm` a `catalogo.ts`. Descartado: releer `localStorage` desde Registros (no se enteraría de una descarga en curso).
- **Al entrar**, el selector vuelve siempre al mes actual (RF11). El filtro y la pestaña elegida se conservan mientras la app siga abierta.
- **Filtro "Gastos"**: se representa con el valor especial `*gastos`, para que siga significando "todos los gastos" al cambiar de mes.

Estos dos acuerdos cambian RF5, RF24, CA6 y CA9. Donde el requisito diga otra cosa, manda este plan; el paso 13 actualiza el requisito.

## Contratos que no se pueden romper

- `GET` a `ENDPOINT` con `endpoint=records`, `anio` y `token`. **Sin `mes`** y **sin cabeceras** (no pasar segundo argumento a `fetch`).
- Claves de `localStorage` existentes: `api-cuentas-token` y `api-cuentas-catalogo`. Clave nueva: `api-cuentas-registros-<anio>`.
- Abreviaturas de mes, exactas: `ENE FEB MAR ABR MAY JUN JUL AGO SEP OCT NOV DIC`.
- El `POST` de guardado (payload, sin `Content-Type`) no cambia.
- `ENDPOINT` se mueve de archivo, pero la URL se copia carácter por carácter.

## No tocar

- El Apps Script.
- `src/style.css`, `src/main.ts`, `src/components/AppIcon.vue`, `vite.config.ts`, `package.json`.
- Nada de `MainForm.vue` fuera de lo que indica el paso 7.
- `.claude/knowledge/contracts.md` tiene cambios sin commitear que documentan `records`: **son correctos**. Editarlo solo con `Edit` en las líneas del paso 14; no reescribirlo ni restaurarlo con git.
- No hacer commit, no cambiar de rama, no parar el servidor del puerto 5173 ni arrancar otro.

## Pasos

Los errores de tipos intermedios son normales hasta completar el paso 12. El build se ejecuta al final.

### 1. Crear `src/config.ts`

```ts
// Constantes compartidas entre pantallas

export const ENDPOINT = 'https://script.google.com/macros/s/AKfycbz1CX7gEDsORaHnbESVNJ4RtavX1T_WepWClnWsTdtnTUGwrjyha9hArFjej0eczH2H/exec'

export const CLAVE_TOKEN = 'api-cuentas-token'

// Abreviaturas de mes que espera y devuelve el Apps Script (no cambiar)
export const MESES: readonly string[] = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC']
```

- Comprobación: la URL es idéntica a la de la línea 7 de `src/components/MainForm.vue`.

### 2. `src/icons.ts`: añadir iconos

Sustituir la línea que empieza por `  settings:` añadiéndole una coma al final y, a continuación (antes de `} as const`), estas líneas. La línea `settings` no cambia salvo la coma.

```ts
  filter: 'M4 5h16l-6 7.5V19l-4-2v-4.5z',
  chevronLeft: 'M15 6l-6 6 6 6',
  chevronRight: 'M9 6l6 6-6 6',
  chevronDown: 'M6 9l6 6 6-6',
  ingreso: 'M12 4v11M7.5 10.5L12 15l4.5-4.5M5 20h14',
  inversion: 'M3.5 17l5.5-5.5 4 4 7.5-7.5M15 8h5.5v5.5',
  refresh: 'M19.5 12a7.5 7.5 0 1 1-2.2-5.3M19.5 3.5v4h-4'
```

- Comprobación: hay 7 claves nuevas y ninguna repetida.

### 3. `src/catalogo.ts`: compartir el catálogo actual

3a. Añadir como primera línea de código, debajo del comentario de cabecera (líneas 1-2):

```ts
import { shallowRef } from 'vue'
```

3b. Cambiar `function esObjeto(` por `export function esObjeto(`.

3c. Justo después del cierre de la función `leerCatalogoGuardado`, añadir:

```ts

// Catálogo en uso, compartido por las pantallas. Lo actualiza MainForm
export const catalogoActual = shallowRef<Catalogo>(leerCatalogoGuardado() ?? CATALOGO_RESERVA)
```

- Comprobación: `catalogoActual` queda debajo de `leerCatalogoGuardado`. No cambia nada más.

### 4. Crear `src/categorias.ts`

```ts
// Nombre, icono y clase de cada "tipoGasto", compartidos por Nuevo y Registros
import type { Catalogo } from './catalogo'
import type { IconName } from './icons'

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

export function iconoGasto(value: string): IconName {
  return ICONOS.get(value) ?? 'tag'
}

export type Clase = 'gasto' | 'ingreso' | 'inversion'

export interface InfoTipo {
  label: string
  icon: IconName
  clase: Clase
}

// Un "tipoGasto" que no está en el catálogo es un gasto, con su texto y el icono genérico
export function infoTipo(value: string, catalogo: Catalogo): InfoTipo {
  if (value === catalogo.ingreso) return { label: 'Ingresos', icon: 'ingreso', clase: 'ingreso' }
  if (value === catalogo.inversion) return { label: 'Inversión', icon: 'inversion', clase: 'inversion' }
  const gasto = catalogo.gastos.find(g => g.value === value)
  if (!gasto) return { label: value, icon: 'tag', clase: 'gasto' }
  return { label: gasto.print, icon: iconoGasto(value), clase: 'gasto' }
}

// Valor especial del filtro: "todas las categorías de gasto"
export const FILTRO_GASTOS = '*gastos'
```

### 5. Crear `src/registros.ts`

```ts
// Movimientos de un año: los sirve el Apps Script (GET records) y se guarda una copia por año
import { esObjeto, type FalloCatalogo } from './catalogo'
import type { InfoTipo } from './categorias'
import { MESES } from './config'
import type { IconName } from './icons'

export interface Movimiento {
  mes: string
  tipoGasto: string
  dia: number | null
  concepto: string
  cantidad: number
  fila: number
}

export type MovimientoVista = Movimiento & InfoTipo & { clave: string }

export interface ResumenCategoria {
  value: string
  label: string
  icon: IconName
  total: number
  numero: number
}

const claveCopia = (anio: number) => `api-cuentas-registros-${anio}`

function esMovimiento(x: unknown): x is Movimiento {
  return esObjeto(x)
    && typeof x.mes === 'string' && MESES.includes(x.mes)
    && typeof x.tipoGasto === 'string'
    && (x.dia === null || (typeof x.dia === 'number' && Number.isFinite(x.dia)))
    && typeof x.concepto === 'string'
    && typeof x.cantidad === 'number' && Number.isFinite(x.cantidad)
    && typeof x.fila === 'number'
}

// Valida los registros de la respuesta (o de la copia guardada)
function parsearMovimientos(x: unknown): Movimiento[] | null {
  if (!Array.isArray(x)) return null
  const lista: unknown[] = x
  return lista.every(esMovimiento) ? lista : null
}

export function leerRegistrosGuardados(anio: number): Movimiento[] | null {
  try {
    return parsearMovimientos(JSON.parse(localStorage.getItem(claveCopia(anio)) ?? 'null'))
  } catch {
    return null
  }
}

export type ResultadoRegistros = { ok: true; movimientos: Movimiento[] } | ({ ok: false } & FalloCatalogo)

// Si falla, no toca la copia guardada
export async function descargarRegistros(endpoint: string, token: string, anio: number): Promise<ResultadoRegistros> {
  const params = new URLSearchParams({ endpoint: 'records', anio: String(anio), token })
  let res: Response
  try {
    // Sin cabeceras, para evitar el preflight de CORS
    res = await fetch(`${endpoint}?${params}`)
  } catch {
    return { ok: false, motivo: 'red' }
  }

  let json: unknown
  try {
    json = await res.json()
  } catch {
    return { ok: false, motivo: 'formato' }
  }
  if (!esObjeto(json)) return { ok: false, motivo: 'formato' }
  if (json.ok === false) {
    const mensaje = typeof json.message === 'string' ? json.message : 'Error desconocido'
    return { ok: false, motivo: 'servidor', mensaje }
  }
  if (json.ok !== true || !esObjeto(json.data)) return { ok: false, motivo: 'formato' }

  const movimientos = parsearMovimientos(json.data.records)
  if (!movimientos) return { ok: false, motivo: 'formato' }
  try {
    localStorage.setItem(claveCopia(anio), JSON.stringify(movimientos))
  } catch {
    // Sin espacio para la copia: se usa igualmente lo descargado
  }
  return { ok: true, movimientos }
}

// Suma en céntimos para no arrastrar decimales
export function sumar(lista: { cantidad: number }[]): number {
  return lista.reduce((total, m) => total + Math.round(m.cantidad * 100), 0) / 100
}

const formatoEuros = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' })

export function euros(n: number): string {
  return formatoEuros.format(n)
}
```

### 6. Crear `src/components/AvisoFallo.vue`

```vue
<script setup lang="ts">
defineProps<{ mensaje: string; cargando: boolean }>()
const emit = defineEmits<{ reintentar: [] }>()
</script>

<template>
  <div class="aviso-fallo" role="status">
    <span>{{ mensaje }}</span>
    <button type="button" :disabled="cargando" @click="emit('reintentar')">
      {{ cargando ? 'Reintentando…' : 'Reintentar' }}
    </button>
  </div>
</template>

<style scoped>
.aviso-fallo {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 6px 10px;
  border-radius: 8px;
  background: #fff6e5;
  color: #7a4b00;
  font-size: 0.8rem;
}

.aviso-fallo button {
  flex-shrink: 0;
  border: none;
  background: none;
  padding: 2px 0;
  color: inherit;
  font: inherit;
  font-weight: 600;
  text-decoration: underline;
  cursor: pointer;
}
</style>
```

### 7. `src/components/MainForm.vue`: usar lo compartido

7a. Sustituir

```ts
import { ref, shallowRef, computed, onMounted, onUnmounted } from 'vue'
```

por

```ts
import { ref, computed, onMounted, onUnmounted } from 'vue'
```

7b. Sustituir este bloque (líneas 5-11)

```ts
import { CATALOGO_RESERVA, descargarCatalogo, leerCatalogoGuardado, type Catalogo, type FalloCatalogo } from '../catalogo'

const ENDPOINT = '...'
const API_KEY_TITLE = 'api-cuentas-token'

// Abreviaturas de mes que espera el Apps Script (no cambiar)
const meses = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC']
```

(donde `'...'` es la URL larga actual) por

```ts
import AvisoFallo from './AvisoFallo.vue'
import { catalogoActual, descargarCatalogo, type Catalogo, type FalloCatalogo } from '../catalogo'
import { iconoGasto } from '../categorias'
import { CLAVE_TOKEN as API_KEY_TITLE, ENDPOINT, MESES as meses } from '../config'
```

7c. Justo después del cierre de la función `toggleAjustes`, añadir:

```ts

// La usa la pantalla Registros cuando falta el token
function abrirAjustes() {
  tokenInput.value = token.value
  showAjustes.value = true
}
defineExpose({ abrirAjustes })
```

7d. Sustituir

```ts
const catalogo = shallowRef<Catalogo>(leerCatalogoGuardado() ?? CATALOGO_RESERVA)
```

por

```ts
const catalogo = catalogoActual
```

7e. Borrar el comentario `// Icono según el "value"; los que no estén aquí usan el genérico` y toda la constante `const ICONOS = new Map<string, IconName>([ ... ])`. En la computed `categorias`, sustituir `icon: ICONOS.get(g.value) ?? 'tag'` por `icon: iconoGasto(g.value)`.

7f. En la plantilla, sustituir

```html
    <div v-if="avisoCatalogo" class="aviso-catalogo" role="status">
      <span>{{ avisoCatalogo }}</span>
      <button type="button" :disabled="cargandoCatalogo" @click="cargarCatalogo">
        {{ cargandoCatalogo ? 'Reintentando…' : 'Reintentar' }}
      </button>
    </div>
```

por

```html
    <AvisoFallo v-if="avisoCatalogo" :mensaje="avisoCatalogo" :cargando="cargandoCatalogo" @reintentar="cargarCatalogo" />
```

7g. En `<style scoped>`, borrar el comentario `/* Aviso: no se ha podido actualizar el catálogo */` y las reglas `.aviso-catalogo` y `.aviso-catalogo button`.

- Comprobación: en `MainForm.vue` no quedan `ICONOS`, `shallowRef`, `CATALOGO_RESERVA`, `leerCatalogoGuardado`, `aviso-catalogo` ni `script.google.com`.

### 8. Crear `src/components/ListaMovimientos.vue`

```vue
<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from './AppIcon.vue'
import { euros, sumar, type MovimientoVista } from '../registros'

const props = defineProps<{
  movimientos: MovimientoVista[]
  anio: number
  mes: number // 0-11
}>()

// "Jueves 18"; si el día no existe en el mes, solo el número
function tituloDia(dia: number | null): string {
  if (dia === null) return 'Sin día'
  const fecha = new Date(props.anio, props.mes, dia)
  if (fecha.getMonth() !== props.mes || fecha.getDate() !== dia) return String(dia)
  const nombre = fecha.toLocaleDateString('es-ES', { weekday: 'long' })
  return `${nombre.charAt(0).toUpperCase()}${nombre.slice(1)} ${dia}`
}

// Lo más reciente arriba y "Sin día" al final
const grupos = computed(() => {
  const porDia = new Map<number | null, MovimientoVista[]>()
  for (const m of props.movimientos) {
    const grupo = porDia.get(m.dia)
    if (grupo) grupo.push(m)
    else porDia.set(m.dia, [m])
  }
  return [...porDia]
    .sort(([a], [b]) => (a === null ? 1 : b === null ? -1 : b - a))
    .map(([dia, lista]) => {
      const gastos = lista.filter(m => m.clase === 'gasto')
      return {
        dia,
        titulo: tituloDia(dia),
        filas: [...lista].reverse(),
        gastos: gastos.length ? sumar(gastos) : null
      }
    })
})

function importe(m: MovimientoVista): string {
  return m.clase === 'ingreso' && m.cantidad >= 0 ? `+${euros(m.cantidad)}` : euros(m.cantidad)
}
</script>

<template>
  <div>
    <p v-if="!grupos.length" class="vacio">No hay movimientos</p>
    <section v-for="g in grupos" :key="g.dia ?? 'sin-dia'">
      <h3>
        <span>{{ g.titulo }}</span>
        <span v-if="g.gastos !== null">{{ euros(g.gastos) }}</span>
      </h3>
      <ul>
        <li v-for="m in g.filas" :key="m.clave">
          <span class="icono"><AppIcon :name="m.icon" /></span>
          <span class="textos">
            <span class="concepto">{{ m.concepto }}</span>
            <span class="categoria">{{ m.label }}</span>
          </span>
          <span class="importe" :class="{ ingreso: m.clase === 'ingreso' }">{{ importe(m) }}</span>
        </li>
      </ul>
    </section>
  </div>
</template>

<style scoped>
.vacio {
  margin: 32px 0;
  text-align: center;
  color: var(--muted);
}

h3 {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  margin: 14px 0 4px;
  padding-bottom: 4px;
  border-bottom: 1px solid #e3e6eb;
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--muted);
}

ul {
  list-style: none;
  margin: 0;
  padding: 0;
}

li {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 52px;
  padding: 4px 0;
}

.icono {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 36px;
  height: 36px;
  border-radius: 10px;
  background: var(--brand-soft);
  color: var(--brand);
  font-size: 1.25rem;
}

.textos {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  line-height: 1.3;
}

.concepto {
  overflow-wrap: anywhere;
}

.categoria {
  font-size: 0.75rem;
  color: var(--muted);
}

.importe {
  font-weight: 600;
  white-space: nowrap;
}

.importe.ingreso {
  color: #2e7d32;
}
</style>
```

### 9. Crear `src/components/FiltroTipos.vue`

```vue
<script setup lang="ts">
import { computed, ref } from 'vue'
import AppIcon from './AppIcon.vue'
import { catalogoActual } from '../catalogo'
import { FILTRO_GASTOS, infoTipo } from '../categorias'
import type { IconName } from '../icons'
import { euros, type ResumenCategoria } from '../registros'

const props = defineProps<{
  seleccion: string[] // vacía = "Todos"
  otras: { value: string; label: string; icon: IconName }[] // ingresos e inversión del mes
  gastos: ResumenCategoria[] // categorías de gasto del mes
  numero: number
  total: number | null // null si lo filtrado mezcla tipos: no se muestra suma
}>()
const emit = defineEmits<{ 'update:seleccion': [valor: string[]] }>()

const abierto = ref(false)
const boton = ref<HTMLButtonElement | null>(null)
const altoMaximo = ref('')

function alternarPanel() {
  if (abierto.value) {
    abierto.value = false
    return
  }
  // El desplegable llega como mucho hasta la barra inferior
  const abajo = boton.value?.getBoundingClientRect().bottom ?? 0
  altoMaximo.value = `calc(100dvh - ${Math.round(abajo)}px - var(--nav-alto) - 12px)`
  abierto.value = true
}

const texto = computed(() => {
  if (!props.seleccion.length) return 'Todos'
  const nombres = props.seleccion.map(v => v === FILTRO_GASTOS ? 'Gastos' : infoTipo(v, catalogoActual.value).label)
  const juntos = nombres.join(', ')
  return nombres.length === 1 || juntos.length <= 22 ? juntos : `${nombres.length} categorías`
})

function gastoMarcado(value: string): boolean {
  return props.seleccion.includes(value) || props.seleccion.includes(FILTRO_GASTOS)
}

function alternar(value: string) {
  let actual = props.seleccion
  // Al tocar una categoría con "Gastos" puesto, se pasa a la lista de categorías del mes
  if (actual.includes(FILTRO_GASTOS) && props.gastos.some(g => g.value === value)) {
    actual = [...actual.filter(v => v !== FILTRO_GASTOS), ...props.gastos.map(g => g.value)]
  }
  emit('update:seleccion', actual.includes(value) ? actual.filter(v => v !== value) : [...actual, value])
}
</script>

<template>
  <div class="filtro">
    <div class="linea">
      <button
        ref="boton"
        type="button"
        class="boton"
        :class="{ on: seleccion.length > 0 }"
        :aria-expanded="abierto"
        @click="alternarPanel"
      >
        <AppIcon name="filter" />
        <span class="texto">{{ texto }}</span>
        <AppIcon name="chevronDown" />
      </button>
      <span class="resumen">{{ numero }} mov.<template v-if="total !== null"> · {{ euros(total) }}</template></span>
    </div>

    <template v-if="abierto">
      <div class="fondo" @click="abierto = false"></div>
      <div class="panel" :style="{ maxHeight: altoMaximo }">
        <div class="opciones">
          <button type="button" role="checkbox" class="opcion" :aria-checked="seleccion.length === 0" @click="emit('update:seleccion', [])">
            <span class="casilla"><AppIcon name="check" /></span>
            <span class="nombre">Todos</span>
          </button>

          <template v-if="otras.length">
            <hr />
            <button
              v-for="o in otras"
              :key="o.value"
              type="button"
              role="checkbox"
              class="opcion"
              :aria-checked="seleccion.includes(o.value)"
              @click="alternar(o.value)"
            >
              <span class="casilla"><AppIcon name="check" /></span>
              <AppIcon :name="o.icon" class="opcion-icono" />
              <span class="nombre">{{ o.label }}</span>
            </button>
          </template>

          <template v-if="gastos.length">
            <hr />
            <div class="titulo">Gastos</div>
            <button
              v-for="g in gastos"
              :key="g.value"
              type="button"
              role="checkbox"
              class="opcion"
              :aria-checked="gastoMarcado(g.value)"
              @click="alternar(g.value)"
            >
              <span class="casilla"><AppIcon name="check" /></span>
              <AppIcon :name="g.icon" class="opcion-icono" />
              <span class="nombre">{{ g.label }}</span>
              <span class="numero">{{ g.numero }}</span>
            </button>
          </template>
        </div>

        <div class="pie">
          <button type="button" @click="emit('update:seleccion', [])">Quitar filtro</button>
          <button type="button" class="listo" @click="abierto = false">Listo</button>
        </div>
      </div>
    </template>
  </div>
</template>

<style scoped>
button {
  font-family: inherit;
  color: inherit;
  cursor: pointer;
}

.filtro {
  position: relative;
  margin-top: 10px;
}

.linea {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.boton {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  min-height: 44px;
  padding: 0 12px;
  border: 1px solid var(--line);
  border-radius: 999px;
  background: #ffffff;
  font-size: 0.9rem;
}

.boton.on {
  border-color: var(--brand);
  background: var(--brand-soft);
  color: var(--brand);
  font-weight: 600;
}

.texto {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.resumen {
  flex-shrink: 0;
  font-size: 0.8rem;
  color: var(--muted);
}

/* Capa invisible: tocar fuera cierra */
.fondo {
  position: fixed;
  inset: 0;
  z-index: 5;
}

.panel {
  position: absolute;
  top: calc(100% + 4px);
  left: 0;
  z-index: 6;
  width: min(100%, 320px);
  min-height: 220px;
  display: flex;
  flex-direction: column;
  border: 1px solid var(--line);
  border-radius: 12px;
  background: #ffffff;
  box-shadow: 0 12px 32px rgba(26, 39, 68, 0.2);
}

.opciones {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 4px 0;
}

.opcion {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  min-height: 44px;
  padding: 0 12px;
  border: none;
  background: none;
  font-size: 0.95rem;
  text-align: left;
}

.casilla {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 18px;
  height: 18px;
  border: 1.5px solid var(--line);
  border-radius: 5px;
  color: transparent;
  font-size: 0.9rem;
}

.opcion[aria-checked='true'] .casilla {
  border-color: var(--brand);
  background: var(--brand);
  color: #ffffff;
}

.opcion-icono {
  color: var(--brand);
  font-size: 1.2rem;
}

.nombre {
  flex: 1;
  min-width: 0;
  overflow-wrap: anywhere;
}

.numero,
.titulo {
  font-size: 0.8rem;
  color: var(--muted);
}

.titulo {
  padding: 4px 12px;
  font-weight: 600;
}

hr {
  margin: 4px 0;
  border: none;
  border-top: 1px solid #e3e6eb;
}

.pie {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  padding: 6px 8px;
  border-top: 1px solid #e3e6eb;
}

.pie button {
  min-height: 44px;
  padding: 0 14px;
  border: none;
  border-radius: 10px;
  background: none;
  font-weight: 600;
}

.pie .listo {
  background: var(--brand);
  color: #ffffff;
}
</style>
```

### 10. Crear `src/components/DesgloseGastos.vue`

```vue
<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from './AppIcon.vue'
import { euros, type ResumenCategoria } from '../registros'

const props = defineProps<{
  categorias: ResumenCategoria[]
  total: number // total de gastos del mes
}>()
const emit = defineEmits<{ elegir: [value: string] }>()

const filas = computed(() =>
  [...props.categorias]
    .sort((a, b) => b.total - a.total)
    .map(c => {
      const parte = props.total > 0 ? (c.total / props.total) * 100 : 0
      return { ...c, porcentaje: Math.round(parte), ancho: Math.min(100, Math.max(0, parte)) }
    })
)
</script>

<template>
  <div class="desglose">
    <p v-if="!filas.length" class="vacio">No hay gastos este mes</p>
    <button v-for="f in filas" :key="f.value" type="button" class="fila" @click="emit('elegir', f.value)">
      <span class="cabecera">
        <AppIcon :name="f.icon" class="icono" />
        <span class="nombre">{{ f.label }}</span>
        <span class="porcentaje">{{ f.porcentaje }} %</span>
        <span class="importe">{{ euros(f.total) }}</span>
      </span>
      <span class="barra"><span :style="{ width: `${f.ancho}%` }"></span></span>
    </button>
  </div>
</template>

<style scoped>
.desglose {
  margin-top: 10px;
}

.vacio {
  margin: 32px 0;
  text-align: center;
  color: var(--muted);
}

.fila {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 6px;
  width: 100%;
  min-height: 52px;
  padding: 8px 0;
  border: none;
  background: none;
  color: inherit;
  font-family: inherit;
  font-size: 0.95rem;
  text-align: left;
  cursor: pointer;
}

.cabecera {
  display: flex;
  align-items: center;
  gap: 8px;
}

.icono {
  color: var(--brand);
  font-size: 1.25rem;
}

.nombre {
  flex: 1;
  min-width: 0;
  overflow-wrap: anywhere;
}

.porcentaje {
  font-size: 0.8rem;
  color: var(--muted);
}

.importe {
  font-weight: 600;
  white-space: nowrap;
}

.barra {
  display: block;
  height: 6px;
  border-radius: 3px;
  background: #f0f2f5;
  overflow: hidden;
}

.barra span {
  display: block;
  height: 100%;
  background: var(--brand);
}
</style>
```

### 11. Sustituir todo `src/components/RegistrosView.vue`

Leer primero el archivo y sobrescribirlo con:

```vue
<script setup lang="ts">
import { computed, ref, shallowRef, watch } from 'vue'
import AppIcon from './AppIcon.vue'
import AvisoFallo from './AvisoFallo.vue'
import DesgloseGastos from './DesgloseGastos.vue'
import FiltroTipos from './FiltroTipos.vue'
import ListaMovimientos from './ListaMovimientos.vue'
import { catalogoActual, type FalloCatalogo } from '../catalogo'
import { FILTRO_GASTOS, infoTipo, type Clase } from '../categorias'
import { CLAVE_TOKEN, ENDPOINT, MESES } from '../config'
import {
  descargarRegistros,
  euros,
  leerRegistrosGuardados,
  sumar,
  type Movimiento,
  type MovimientoVista,
  type ResumenCategoria
} from '../registros'

const props = defineProps<{ activa: boolean }>()
const emit = defineEmits<{ ajustes: [] }>()

const NOMBRES_MES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre']

// ---- Mes mostrado ----
const inicio = new Date()
const anio = ref(inicio.getFullYear())
const mes = ref(inicio.getMonth()) // 0-11

// ---- Datos del año mostrado ----
const hayToken = ref(!!localStorage.getItem(CLAVE_TOKEN))
const movimientos = shallowRef<Movimiento[] | null>(leerRegistrosGuardados(anio.value))
const cargando = ref(false)
const fallo = ref<FalloCatalogo | null>(null)

const memoria = new Map<number, Movimiento[]>() // lo descargado en esta sesión
let peticion = 0

// Mientras llega la respuesta se sigue viendo la copia
async function descargar() {
  const token = localStorage.getItem(CLAVE_TOKEN) ?? ''
  hayToken.value = token !== ''
  if (!token) return

  const pedido = anio.value
  const id = ++peticion
  cargando.value = true

  const resultado = await descargarRegistros(ENDPOINT, token, pedido)
  if (resultado.ok) memoria.set(pedido, resultado.movimientos)
  if (id !== peticion) return // ya hay una petición más nueva o se muestra otro año

  cargando.value = false
  if (resultado.ok) {
    movimientos.value = resultado.movimientos
    fallo.value = null
  } else {
    fallo.value = resultado
  }
}

// Cambia el mes mostrado; devuelve true si además cambia el año
function irA(nuevoAnio: number, nuevoMes: number): boolean {
  mes.value = nuevoMes
  if (nuevoAnio === anio.value) return false
  anio.value = nuevoAnio
  peticion++ // se descarta la respuesta pendiente del año anterior
  cargando.value = false
  fallo.value = null
  movimientos.value = memoria.get(nuevoAnio) ?? leerRegistrosGuardados(nuevoAnio)
  return true
}

function mover(paso: number) {
  const fecha = new Date(anio.value, mes.value + paso, 1)
  if (irA(fecha.getFullYear(), fecha.getMonth())) descargar()
}

// Cada vez que se entra en la pantalla: mes actual y se vuelve a pedir el año
watch(() => props.activa, activa => {
  if (!activa) return
  const hoy = new Date()
  irA(hoy.getFullYear(), hoy.getMonth())
  descargar()
})

const aviso = computed(() => {
  const f = fallo.value
  if (!f) return null
  if (f.motivo === 'red') return 'Movimientos sin actualizar: no hay conexión'
  if (f.motivo === 'servidor') return `Movimientos sin actualizar: ${f.mensaje}`
  return 'Movimientos sin actualizar: respuesta no válida del servidor'
})

// ---- Resumen, filtro y desglose del mes ----
const delMes = computed<MovimientoVista[]>(() =>
  (movimientos.value ?? [])
    .filter(m => m.mes === MESES[mes.value])
    .map(m => ({ ...m, ...infoTipo(m.tipoGasto, catalogoActual.value), clave: `${m.mes}-${m.tipoGasto}-${m.fila}` }))
)

const totalDe = (clase: Clase) => sumar(delMes.value.filter(m => m.clase === clase))
const totalGastos = computed(() => totalDe('gasto'))

const tarjetas = computed(() => [
  { label: 'Gastos', filtro: FILTRO_GASTOS, total: totalGastos.value },
  { label: 'Ingresos', filtro: catalogoActual.value.ingreso, total: totalDe('ingreso') },
  { label: 'Invertido', filtro: catalogoActual.value.inversion, total: totalDe('inversion') }
])

type Vista = 'movimientos' | 'desglose'
const vista = ref<Vista>('movimientos')
const seleccion = ref<string[]>([]) // vacía = "Todos"

function filtrarPor(value: string) {
  seleccion.value = [value]
  vista.value = 'movimientos'
}

const filtrados = computed(() => {
  const s = seleccion.value
  if (!s.length) return delMes.value
  return delMes.value.filter(m => s.includes(m.tipoGasto) || (m.clase === 'gasto' && s.includes(FILTRO_GASTOS)))
})

// Solo hay suma si el filtro es de un único tipo; con "Todos" o mezcla, null
const sumaFiltrada = computed(() => {
  const clases = new Set(
    seleccion.value.map(v => v === FILTRO_GASTOS ? 'gasto' : infoTipo(v, catalogoActual.value).clase)
  )
  return clases.size === 1 ? sumar(filtrados.value) : null
})

const otrasOpciones = computed(() =>
  [catalogoActual.value.ingreso, catalogoActual.value.inversion]
    .filter(value => delMes.value.some(m => m.tipoGasto === value))
    .map(value => ({ value, ...infoTipo(value, catalogoActual.value) }))
)

// Categorías de gasto con movimientos, en el orden del catálogo (las desconocidas, al final)
const categoriasDelMes = computed<ResumenCategoria[]>(() => {
  const grupos = new Map<string, MovimientoVista[]>()
  for (const m of delMes.value) {
    if (m.clase !== 'gasto') continue
    const grupo = grupos.get(m.tipoGasto)
    if (grupo) grupo.push(m)
    else grupos.set(m.tipoGasto, [m])
  }
  const orden = catalogoActual.value.gastos.map(g => g.value)
  const posicion = (value: string) => {
    const i = orden.indexOf(value)
    return i === -1 ? orden.length : i
  }
  return [...grupos]
    .flatMap(([value, lista]) => {
      const primero = lista[0]
      if (!primero) return []
      return [{ value, label: primero.label, icon: primero.icon, total: sumar(lista), numero: lista.length }]
    })
    .sort((a, b) => posicion(a.value) - posicion(b.value))
})
</script>

<template>
  <main class="registros">
    <header class="top">
      <h2>Registros</h2>
      <button v-if="hayToken" type="button" class="icon-btn" aria-label="Actualizar" :disabled="cargando" @click="descargar">
        <AppIcon name="refresh" />
      </button>
    </header>

    <div v-if="!hayToken" class="sin-token">
      <p>Para ver tus registros, guarda tu token en Ajustes.</p>
      <button type="button" @click="emit('ajustes')">Ir a Ajustes</button>
    </div>

    <template v-else>
      <div class="meses">
        <button type="button" class="icon-btn" aria-label="Mes anterior" @click="mover(-1)"><AppIcon name="chevronLeft" /></button>
        <span aria-live="polite">{{ NOMBRES_MES[mes] }} {{ anio }}</span>
        <button type="button" class="icon-btn" aria-label="Mes siguiente" @click="mover(1)"><AppIcon name="chevronRight" /></button>
      </div>

      <AvisoFallo v-if="aviso" :mensaje="aviso" :cargando="cargando" @reintentar="descargar" />

      <div class="tarjetas">
        <button
          v-for="t in tarjetas"
          :key="t.label"
          type="button"
          class="tarjeta"
          :disabled="movimientos === null"
          @click="filtrarPor(t.filtro)"
        >
          <span class="tarjeta-label">{{ t.label }}</span>
          <span class="tarjeta-total">{{ movimientos === null ? '—' : euros(t.total) }}</span>
        </button>
      </div>

      <div class="vistas" :class="{ segunda: vista === 'desglose' }">
        <button type="button" :class="{ on: vista === 'movimientos' }" :aria-pressed="vista === 'movimientos'" @click="vista = 'movimientos'">Movimientos</button>
        <button type="button" :class="{ on: vista === 'desglose' }" :aria-pressed="vista === 'desglose'" @click="vista = 'desglose'">Desglose</button>
      </div>

      <p v-if="movimientos === null" class="vacio">{{ cargando ? 'Cargando…' : `No hay datos de ${anio}` }}</p>

      <template v-else-if="vista === 'movimientos'">
        <FiltroTipos
          v-model:seleccion="seleccion"
          :otras="otrasOpciones"
          :gastos="categoriasDelMes"
          :numero="filtrados.length"
          :total="sumaFiltrada"
        />
        <ListaMovimientos :movimientos="filtrados" :anio="anio" :mes="mes" />
      </template>

      <DesgloseGastos v-else :categorias="categoriasDelMes" :total="totalGastos" @elegir="filtrarPor" />
    </template>
  </main>
</template>

<style scoped>
.registros {
  flex: 1;
  width: 100%;
  max-width: 480px;
  min-width: 300px;
  min-height: 300px;
  margin: 0 auto;
  padding: calc(8px + env(safe-area-inset-top)) 16px 16px;
  box-sizing: border-box;
  text-align: left;
  color: var(--ink);
}

button {
  font-family: inherit;
  color: inherit;
  cursor: pointer;
}

button:disabled {
  cursor: default;
}

.top,
.meses {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

h2 {
  margin: 0;
  color: var(--brand);
  font-size: 1.4rem;
  font-weight: 600;
  line-height: 44px;
}

.icon-btn {
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  padding: 0;
  border: none;
  background: none;
  color: var(--brand);
  font-size: 1.4rem;
}

.icon-btn:disabled {
  opacity: 0.4;
}

.meses {
  margin-bottom: 8px;
  font-weight: 600;
}

.sin-token {
  margin-top: 32px;
  text-align: center;
}

.sin-token button {
  min-height: 44px;
  padding: 0 18px;
  border: none;
  border-radius: 12px;
  background: var(--brand);
  color: #ffffff;
  font-weight: 600;
}

/* La franja es compartida con Nuevo; aquí su botón mide 44 px */
.registros :deep(.aviso-fallo button) {
  min-height: 44px;
}

.tarjetas {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 6px;
  margin-top: 8px;
}

.tarjeta {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 64px;
  padding: 6px 2px;
  border: 1px solid #e3e6eb;
  border-radius: 12px;
  background: #ffffff;
}

.tarjeta-label {
  font-size: 0.75rem;
  color: var(--muted);
}

.tarjeta-total {
  max-width: 100%;
  font-size: 1rem;
  font-weight: 600;
  overflow-wrap: anywhere;
}

/* Selector de vista, con pastilla deslizante */
.vistas {
  position: relative;
  display: flex;
  margin-top: 12px;
  padding: 3px;
  border-radius: 12px;
  background: #f0f2f5;
}

.vistas::before {
  content: '';
  position: absolute;
  top: 3px;
  bottom: 3px;
  left: 3px;
  width: calc(50% - 3px);
  border-radius: 10px;
  background: #ffffff;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.12);
  transition: transform 0.25s ease;
}

.vistas.segunda::before {
  transform: translateX(100%);
}

.vistas button {
  position: relative;
  flex: 1;
  min-height: 44px;
  padding: 0;
  border: none;
  background: transparent;
  color: var(--muted);
  font-size: 0.95rem;
}

.vistas button.on {
  color: var(--brand);
  font-weight: 600;
}

.vacio {
  margin: 32px 0;
  text-align: center;
  color: var(--muted);
}

@media (prefers-reduced-motion: reduce) {
  .vistas::before {
    transition: none;
  }
}
</style>
```

- Comprobación: el `<template>` tiene un único elemento raíz (`<main>`) y ningún comentario fuera de él (lo necesita el `v-show` de `App.vue`).

### 12. `src/App.vue`: pasar "activa" y abrir Ajustes

12a. Justo después de `const pantalla = ref<Pantalla>('nuevo')`, añadir:

```ts
const formulario = ref<InstanceType<typeof MainForm> | null>(null)
```

12b. Justo después del cierre de la función `cambiarPantalla`, añadir:

```ts

function irAAjustes() {
  cambiarPantalla('nuevo')
  formulario.value?.abrirAjustes()
}
```

12c. En la plantilla, sustituir

```html
    <MainForm v-show="pantalla === 'nuevo'" />
    <RegistrosView v-show="pantalla === 'registros'" />
```

por

```html
    <MainForm ref="formulario" v-show="pantalla === 'nuevo'" />
    <RegistrosView v-show="pantalla === 'registros'" :activa="pantalla === 'registros'" @ajustes="irAAjustes" />
```

- Comprobación: los dos siguen con `v-show` (no `v-if`).

### 13. Actualizar el requisito con lo acordado

Con `Edit` sobre `.claude/requirements/pantalla-registros.md`, sustituir cada línea completa que empieza así:

- `- RF5:` por
  `- RF5: Cada vez que se entra en Registros se vuelve a pedir el año mostrado, mostrando antes la copia al instante. Así aparece lo guardado desde Nuevo y lo editado a mano en la hoja.`
- `- RF24:` por
  `- RF24: A la derecha de esa línea: número de movimientos mostrados. La suma en € solo se muestra cuando lo filtrado es de un único tipo (solo categorías de gasto, solo Ingresos o solo Inversión); con "Todos" o con mezcla de tipos, solo el número.`
- `- CA6:` por
  `- CA6: Cada entrada en Registros lanza una petición del año mostrado; tras guardar un movimiento en Nuevo, aparece al entrar.`
- `- CA9:` por
  `- CA9: Con el filtro "Gastos", no aparece ningún ingreso ni inversión. Con "Ingresos", solo ingresos. Con un filtro de un único tipo, la suma a la derecha coincide con la de los movimientos mostrados; con "Todos" o mezcla de tipos no se muestra suma.`

En "Zona afectada", sustituir ` y aquí se marca la copia de Registros como vieja tras guardar (RF5).` por `.`

- Comprobación: `Grep` de `marca como vieja` en ese archivo no devuelve nada.

### 14. Actualizar knowledge

Usar `Edit` sobre cada archivo. Cambiar solo lo indicado.

**`.claude/knowledge/features.md`**

- Sustituir la línea `Verificado: 2026-12-22 · Código: [src/components/MainForm.vue](../../src/components/MainForm.vue)` por `Verificado: 2026-12-22 · Código: [src/components/MainForm.vue](../../src/components/MainForm.vue), [src/components/RegistrosView.vue](../../src/components/RegistrosView.vue)`.
- Sustituir la línea `- **Registros**: vacía por ahora. Mostrará los movimientos guardados cuando se decidan su diseño y el endpoint de lectura.` por `- **Registros**: consulta de los movimientos guardados (ver "Consultar movimientos").`
- Insertar antes de `## Catálogo de tipos y categorías`:

```markdown
## Consultar movimientos (Registros)

Solo lectura. De arriba abajo:

1. **Título** con botón de actualizar, y **selector de mes** (‹ Mes Año ›). Al entrar se sitúa en el mes actual; las flechas cambian de año sin límite.
2. **Tres tarjetas** del mes: Gastos, Ingresos e Invertido. Al tocar una, se ve su lista filtrada.
3. **Selector** Movimientos / Desglose.
4. **Movimientos**: lista por días, lo más reciente arriba, con el total de gastos de cada día y un grupo "Sin día" al final. Encima, un filtro de selección múltiple (Todos, Ingresos, Inversión y categorías de gasto del mes) con el número de movimientos y, solo si el filtro es de un único tipo, su suma. El filtro se mantiene al cambiar de mes y no se recuerda al reabrir la app.
5. **Desglose**: gastos por categoría, de mayor a menor, con importe, porcentaje y barra. Tocar una categoría la deja como único filtro en Movimientos.

Un `tipoGasto` que no esté en el catálogo se muestra tal cual, con icono genérico, y cuenta como gasto.

Datos: se pide el año entero; cambiar de mes dentro del año no hace peticiones. Se vuelve a pedir en cada entrada a la pantalla, al cambiar de año y al pulsar actualizar. Hay una copia por año en el navegador que se ve al momento y sin conexión; si la descarga falla aparece la franja ámbar con "Reintentar". Sin token no se pide nada y se ofrece ir a Ajustes.
```

- Sustituir `- No lista, edita ni borra movimientos: eso se hace en la hoja de cálculo.` por `- No edita ni borra movimientos: eso se hace en la hoja de cálculo.`
- Sustituir `- No funciona del todo sin conexión: el catálogo se ve gracias a la copia guardada, pero el envío necesita red y no hay cola offline.` por `- No funciona del todo sin conexión: el catálogo y los movimientos ya consultados se ven gracias a las copias guardadas, pero el envío necesita red y no hay cola offline.`

**`.claude/knowledge/contracts.md`**

- En la línea `Verificado:`, sustituir `contra MainForm.vue y catalogo.ts` por `contra MainForm.vue, config.ts, catalogo.ts y registros.ts`.
- Sustituir `(constante `ENDPOINT` en MainForm.vue)` por `(constante `ENDPOINT` en config.ts)`.
- Sustituir `El cliente aún no lo usa (pantalla de Registros pendiente).` por `Lo usa [src/registros.ts](../../src/registros.ts), siempre sin `mes`.`
- Insertar justo antes de `### Formato de `data` en `first_load``:

```markdown
El cliente rechaza la respuesta entera (fallo de formato) si `ok` no es `true` ni `false`, si `data.records` no es un array o si algún registro no cumple los tipos de la tabla (`mes` debe ser una de las abreviaturas).

```

- Al final de la sección `## Almacenamiento local`, añadir:

```markdown
- `localStorage['api-cuentas-registros-<anio>']`: los `records` de la última respuesta válida de `records` para ese año. Si no es válido, se ignora.
```

**`.claude/knowledge/architecture.md`**

- Sustituir `--POST JSON / GET catálogo-->` por `--POST JSON / GET catálogo y registros-->`.
- Sustituir la fila de la tabla de `RegistrosView.vue` (empieza por `| [src/components/RegistrosView.vue]`) por:

```markdown
| [src/components/RegistrosView.vue](../../src/components/RegistrosView.vue) | Pantalla de registros: mes, descarga por año, resumen y filtro. Usa `ListaMovimientos.vue`, `FiltroTipos.vue` y `DesgloseGastos.vue` |
| [src/registros.ts](../../src/registros.ts) | Movimientos: `GET records`, validación, copia por año y formato de importes |
| [src/categorias.ts](../../src/categorias.ts) | Nombre, icono y clase de cada `tipoGasto`, compartidos por las dos pantallas |
| [src/config.ts](../../src/config.ts) | `ENDPOINT`, clave del token y abreviaturas de mes |
| [src/components/AvisoFallo.vue](../../src/components/AvisoFallo.vue) | Franja ámbar con "Reintentar", usada en las dos pantallas |
```

- En la fila de `MainForm.vue`, sustituir `estado, iconos por categoría, cálculo de la fecha` por `estado, cálculo de la fecha`.
- En la fila de `catalogo.ts`, sustituir `copia en `localStorage` y lista de reserva` por `copia en `localStorage`, lista de reserva y catálogo en uso (`catalogoActual`)`.
- Sustituir `| Cambiar el endpoint | La constante `ENDPOINT` en MainForm.vue |` por `| Cambiar el endpoint | La constante `ENDPOINT` en config.ts |`.
- Sustituir `| Añadir o cambiar un icono | `src/icons.ts`, y el mapa `ICONOS` (por `value`) en MainForm.vue |` por `| Añadir o cambiar un icono | `src/icons.ts`, y el mapa `ICONOS` (por `value`) en categorias.ts |`.

**`.claude/knowledge/decisions.md`**: insertar antes de `## 2026-12-22 · Catálogo desde el backend, con copia y reserva`:

```markdown
## 2026-12-22 · Pantalla de Registros: año entero en el cliente
- **Decisión**: resumen del mes en tres tarjetas, selector Movimientos / Desglose y filtro de selección múltiple en un desplegable, con diseño aprobado por el usuario sobre maquetas. Se pide el año entero con `records` y el mes se filtra en el cliente, con una copia por año. Se vuelve a pedir en cada entrada a la pantalla. La suma junto al filtro solo se muestra si es de un único tipo.
- **Motivo**: consultar desde el móvil sin abrir la hoja, sin una petición por cada cambio de mes y viendo lo editado a mano en la hoja sin pulsar nada. Sumar gastos, ingresos e inversiones daría una cifra sin sentido.
- **Descartado**: pedir cada mes por separado; pedir solo la primera vez y marcar la copia como vieja al guardar (no refleja los cambios hechos en la hoja).
- **Sustituye** al "se deja vacía" del 2026-12-19. El boceto descartado entonces no se ha retomado sin preguntar: este diseño lo aprobó el usuario.

```

**`.claude/knowledge/overview.md`**

- Sustituir `Verificado: 2026-12-17` por `Verificado: 2026-12-22`.
- Sustituir `La app solo tiene el formulario de alta.` por `La app tiene el formulario de alta y una pantalla de consulta de movimientos.`

**`.claude/knowledge/README.md`**: insertar debajo del título `# Base de conocimiento del proyecto` una línea en blanco y `Verificado: 2026-12-22`.

- Comprobación: `Grep` de `aún no lo usa|vacía por ahora|ENDPOINT` en `.claude/knowledge/`: no aparecen las dos primeras frases, y ninguna línea dice que `ENDPOINT` está en MainForm.vue.

## Verificación final

1. Ejecutar en la raíz del proyecto: `npm run build`. Esperado: termina sin errores de `vue-tsc` ni de Vite. Si `npm` no está disponible, decirlo; no darlo por bueno. Si hay errores, copiar la salida en el informe y detenerse.
2. Comprobaciones por búsqueda:
   - `ICONOS` solo aparece en `src/categorias.ts` (RNF4).
   - `script.google.com` solo aparece en `src/config.ts`.
   - `Content-Type` no aparece en `src/`.

Comprobación manual en el navegador (`http://localhost:5173/excelCuentasManager/`), para el usuario o el hilo principal; el worker la deja indicada como pendiente:

- CA2/CA3: cada entrada en Registros = 1 petición `records` sin `mes`; cambiar de mes dentro del año = 0; cada cambio de año = 1.
- Al volver a entrar con copia, los datos se ven al instante, sin "Cargando…".
- CA4: con copia y sin red, se ven los datos y aparece la franja; con red, "Reintentar" la quita.
- CA5: sin token, sin petición, y "Ir a Ajustes" abre Ajustes en Nuevo.
- CA6: guardar en Nuevo y entrar en Registros: el movimiento aparece.
- CA9: con "Todos" o mezcla de tipos, solo "N mov."; con un único tipo, "N mov. · suma".
- CA7, CA8 y CA10 a CA17: tarjetas, desglose, filtro, grupos por día, barra inferior visible y controles de 44 px.
- CA18: los iconos de Nuevo se ven igual.

Trazabilidad:

| Requisitos | Pasos |
|---|---|
| RF1-RF6 | 5, 11, 12 |
| RF7-RF9 | 5, 6, 7c, 11, 12 |
| RF10-RF15, RF26 | 11 |
| RF16-RF22 | 8 |
| RF23-RF28 | 9, 11 |
| RF29-RF33 | 10, 11 |
| RF34-RF36 | 3, 4, 7 |
| RNF1-RNF11 | 1, 2, 4, 5, 8-12 |
| CA19, CA20 | 14 |
| CA1 | Verificación final |

## Riesgos

- **Entrar justo mientras se guarda**: si se pasa a Registros antes de que termine el envío, la respuesta puede no incluir aún el movimiento; aparece al pulsar actualizar o al volver a entrar.
- **Una petición por entrada**: alternar mucho entre pantallas repite la petición; es lo acordado. Las respuestas antiguas se descartan.
- **Respuesta del servidor distinta a lo documentado** (p. ej. `dia` como texto): se vería "respuesta no válida del servidor". Detectarlo en la primera prueba real.
- **Iconos de Nuevo**: comprobar CA18 a la vista.
