# Plan: Buscar por texto en los movimientos del año

Requisitos: .claude/requirements/mejoras-diarias.md, sección "## 4." (manda la subsección "Decisiones para implementar (2026-12-22)")

Todas las rutas son relativas a `D:\Desarrollo\excelCuentasManager\excelCuentasManager`.

## Solución elegida

- Botón de lupa en la cabecera de Registros. En modo búsqueda la cabecera se convierte en la barra de búsqueda (campo + ✕), pegada arriba al hacer scroll, y todo lo de debajo se sustituye por los resultados (el aviso ámbar de fallo de red se mantiene).
- Lógica pura en `src/busqueda.ts`, estado en `src/composables/useBusqueda.ts` y dos componentes: `BarraBusqueda.vue` y `ResultadosBusqueda.vue`.
- El año que se busca es el mismo `anio` de `useRegistros` (las flechas usan `moverAnio`), así no se duplican descargas ni copias. Al abrir se anota el mes y año, y al cerrar con ✕ se vuelve a ellos (función nueva `volverA`). Si mientras tanto se ha salido y vuelto a Registros, la app ya está en el mes actual (comportamiento de siempre) y ese pasa a ser el punto de vuelta.
- La comparación ignora mayúsculas y diacríticos (á→a, ü→u, ç→c), **salvo la ñ, que es una letra propia**: "ano" no encuentra "año" y "pina" no encuentra "piña". El resaltado usa un mapa de posiciones para caer sobre el texto original.

Descartado: un año propio para la búsqueda (duplicaría descarga, memoria y descarte de respuestas viejas); `v-html` para resaltar (inyección); `v-model` en el campo (en teclados Android con predicción no actualiza hasta terminar la palabra).

## Contratos que no se pueden romper

- Ninguna petición nueva ni cambio en `GET records`, `POST`, `MESES` o las claves de `localStorage` (ver `.claude/knowledge/contracts.md`). La búsqueda solo lee lo ya cargado.
- Los importes se formatean solo con `src/formato.ts`.
- Nunca `v-html` con texto de la hoja o del usuario.

## No tocar

- `src/App.vue`, `src/composables/useDeslizar.ts` (ya excluye `input`, línea `ZONAS_EXCLUIDAS`: no hay que cambiar nada), `src/composables/useResumenMes.ts`, `useResumenAnio.ts`, `src/calculos.ts`, `src/registros.ts`, `src/categorias.ts`, `src/catalogo.ts`, `src/style.css`, pantalla Nuevo, `.claude/knowledge/contracts.md`.
- No hacer commit, no cambiar de rama, no parar el servidor de desarrollo (puerto 5173). No instalar dependencias.
- `.claude/requirements/mejoras-diarias.md` ya tiene cambios sin commitear: no revertirlos; solo editar lo que dice el paso 10.

## Pasos

### 1. `src/busqueda.ts` (archivo nuevo)

Contenido completo. Las secuencias `\u0300`, `\u036f`, `\u0303` y `\u00f1` se escriben tal cual, como texto de escape.

```ts
// Búsqueda por texto en los movimientos: normalizar, comprobar si un movimiento coincide, partir
// un texto para resaltar la coincidencia y agrupar por mes. Son funciones puras.
import { MESES } from './config'
import { sumar, type MovimientoVista } from './registros'

/** Con menos caracteres saldría casi todo: no se busca. */
export const MINIMO_LETRAS = 2

// Tildes, diéresis, cedilla... una vez separadas de su letra con NFD
const MARCAS = /[\u0300-\u036f]/g

const ENIE = '\u00f1' // ñ: en español es una letra, no una n con tilde
const VIRGULILLA = '\u0303' // la marca de la ñ cuando viene separada de la n

// Texto preparado para comparar y, para cada uno de sus caracteres, el tramo del original del
// que sale. Hace falta porque al quitar tildes la longitud puede cambiar ("é" puede venir como
// uno o dos caracteres) y los índices de un texto no valen en el otro
function normalizarConMapa(original: string) {
  let texto = ''
  const inicios: number[] = []
  const finales: number[] = []
  let posicion = 0
  for (const letra of original) {
    const fin = posicion + letra.length
    const minuscula = letra.toLowerCase()
    // La ñ se deja entera: al descomponerla con NFD se quedaría en n
    const limpia = /\s/.test(letra) ? ' '
      : minuscula === ENIE ? ENIE
      : minuscula.normalize('NFD').replace(MARCAS, '')
    if (minuscula === VIRGULILLA && texto.endsWith('n')) {
      // ñ escrita como n + virgulilla: se junta en una sola letra
      texto = `${texto.slice(0, -1)}${ENIE}`
      finales[finales.length - 1] = fin
    } else if (limpia === '' || (limpia === ' ' && texto.endsWith(' '))) {
      // Una tilde suelta o un espacio repetido: forma parte del carácter anterior
      if (finales.length) finales[finales.length - 1] = fin
    } else {
      for (let i = 0; i < limpia.length; i++) {
        inicios.push(posicion)
        finales.push(fin)
      }
      texto += limpia
    }
    posicion = fin
  }
  return { texto, inicios, finales }
}

/** Sin mayúsculas, sin tildes ni diéresis (la ñ se conserva) y sin espacios de sobra. */
export function normalizar(texto: string): string {
  return normalizarConMapa(texto).texto.trim()
}

/**
 * Si el concepto o el nombre visible de la categoría contienen lo buscado.
 * @param consulta texto buscado, ya pasado por normalizar()
 */
export function coincide(movimiento: { concepto: string; label: string }, consulta: string): boolean {
  return normalizar(movimiento.concepto).includes(consulta) || normalizar(movimiento.label).includes(consulta)
}

/**
 * Parte un texto en [antes, coincidencia, después] para resaltarlo, conservando sus tildes y
 * mayúsculas. Solo la primera aparición.
 * @param consulta texto buscado, ya pasado por normalizar()
 * @returns [texto, '', ''] si no aparece
 */
export function partirCoincidencia(texto: string, consulta: string): [string, string, string] {
  const limpio = normalizarConMapa(texto)
  const i = consulta ? limpio.texto.indexOf(consulta) : -1
  if (i === -1) return [texto, '', '']
  const desde = limpio.inicios[i] ?? 0
  const hasta = limpio.finales[i + consulta.length - 1] ?? texto.length
  return [texto.slice(0, desde), texto.slice(desde, hasta), texto.slice(hasta)]
}

/** Suma solo si todos son del mismo tipo; si no (o no hay ninguno), null: no tendría sentido. */
export function sumaSiUnTipo(lista: MovimientoVista[]): number | null {
  return new Set(lista.map(m => m.clase)).size === 1 ? sumar(lista) : null
}

/** Los resultados de un mes. */
export interface GrupoMes {
  /** 0-11 */
  mes: number
  movimientos: MovimientoVista[]
  /** null si el mes mezcla tipos. */
  suma: number | null
}

// Para que los movimientos sin día queden al final del mes
const SIN_DIA = -Number.MAX_SAFE_INTEGER

/**
 * Agrupa por mes, de diciembre a enero, solo los meses con algo. Dentro del mes, lo más reciente
 * arriba (en un mismo día, al revés que en la hoja, como en la lista del mes) y sin día al final.
 */
export function agruparPorMes(lista: MovimientoVista[]): GrupoMes[] {
  return MESES.map((abreviatura, mes) => {
    const movimientos = lista
      .filter(m => m.mes === abreviatura)
      .reverse()
      .sort((a, b) => (b.dia ?? SIN_DIA) - (a.dia ?? SIN_DIA))
    return { mes, movimientos, suma: sumaSiUnTipo(movimientos) }
  })
    .filter(g => g.movimientos.length > 0)
    .reverse()
}
```

- Comprobación: el archivo existe; se valida con el build del paso 11.

### 2. `src/composables/useBusqueda.ts` (archivo nuevo)

```ts
// Estado del modo búsqueda de Registros: si está abierto, el texto y los resultados. No pide nada
// a la red: busca en los movimientos del año ya cargados. Las funciones están en busqueda.ts.
import { computed, ref, type Ref } from 'vue'
import { agruparPorMes, coincide, MINIMO_LETRAS, normalizar, sumaSiUnTipo } from '../busqueda'
import { catalogoActual } from '../catalogo'
import { infoTipo } from '../categorias'
import type { Movimiento, MovimientoVista } from '../registros'

/**
 * Búsqueda en el año mostrado. El texto se mantiene mientras la app siga abierta, no se guarda.
 * El filtro de categorías no se aplica aquí.
 * @param movimientos movimientos del año, o null si no hay datos
 * @returns `abierta`, `texto` (lo escrito), `consulta` (lo escrito, normalizado), `suficiente`
 * (hay letras bastantes para buscar), `numero`, `suma` (null si mezcla tipos), `grupos` (por mes),
 * `abrir()` y `cerrar()` (borra el texto)
 */
export function useBusqueda(movimientos: Ref<Movimiento[] | null>) {
  const abierta = ref(false)
  const texto = ref('')
  const consulta = computed(() => normalizar(texto.value))
  const suficiente = computed(() => consulta.value.length >= MINIMO_LETRAS)

  // Se recalcula solo al escribir y cuando llegan datos nuevos o cambia el año
  const encontrados = computed<MovimientoVista[]>(() => {
    if (!abierta.value || !suficiente.value) return []
    return (movimientos.value ?? [])
      .map(m => ({ ...m, ...infoTipo(m.tipoGasto, catalogoActual.value), clave: `${m.mes}-${m.tipoGasto}-${m.fila}` }))
      .filter(m => coincide(m, consulta.value))
  })

  const numero = computed(() => encontrados.value.length)
  const suma = computed(() => sumaSiUnTipo(encontrados.value))
  const grupos = computed(() => agruparPorMes(encontrados.value))

  function abrir() {
    texto.value = ''
    abierta.value = true
  }

  function cerrar() {
    abierta.value = false
    texto.value = ''
  }

  return { abierta, texto, consulta, suficiente, numero, suma, grupos, abrir, cerrar }
}
```

### 3. `src/formato.ts` y `src/components/registros/ListaMovimientos.vue` (importe compartido)

En `src/formato.ts`, justo después del comentario de cabecera (antes del JSDoc de `importe`), añadir:

```ts
import type { Clase } from './categorias'

```

y justo después de la función `euros`, añadir:

```ts
/** Importe de una fila de movimiento: como euros(), y los ingresos con "+" delante. */
export function eurosDeMovimiento(movimiento: { clase: Clase; cantidad: number }): string {
  const { clase, cantidad } = movimiento
  return clase === 'ingreso' && cantidad >= 0 ? `+${euros(cantidad)}` : euros(cantidad)
}
```

En `ListaMovimientos.vue`:
- Cambiar `import { euros } from '../../formato'` por `import { euros, eurosDeMovimiento } from '../../formato'`.
- Borrar la función entera:
  ```ts
  function importe(m: MovimientoVista): string {
    return m.clase === 'ingreso' && m.cantidad >= 0 ? `+${euros(m.cantidad)}` : euros(m.cantidad)
  }
  ```
- En la plantilla, cambiar `{{ importe(m) }}` por `{{ eurosDeMovimiento(m) }}`.
- No borrar el import de `MovimientoVista`: se sigue usando en `defineProps`.

### 4. `src/icons.ts`

Antes de la línea que empieza por `  chevronLeft:` añadir:

```ts
  search: 'M10.5 4a6.5 6.5 0 1 0 0 13a6.5 6.5 0 1 0 0-13M15.5 15.5L20 20',
```

### 5. `src/components/registros/BarraBusqueda.vue` (archivo nuevo)

```vue
<script setup lang="ts">
// Barra del modo búsqueda: sustituye a la cabecera de Registros y se queda arriba al hacer
// scroll. Se usa con v-model; no busca nada por sí misma.
import { onMounted, ref } from 'vue'
import AppIcon from '../AppIcon.vue'

defineProps<{
  /** Texto escrito. */
  modelValue: string
}>()
const emit = defineEmits<{
  'update:modelValue': [texto: string]
  /** Se ha pulsado ✕. */
  cerrar: []
}>()

const campo = ref<HTMLInputElement | null>(null)

// Solo al abrir la búsqueda: al volver de otra pantalla no salta el teclado
onMounted(() => campo.value?.focus())
</script>

<template>
  <div class="barra-busqueda">
    <!-- :value y @input en vez de v-model: v-model espera a que el teclado de Android termine la
         palabra, y aquí se busca letra a letra. "Buscar" en el teclado solo lo esconde -->
    <input
      ref="campo"
      type="search"
      enterkeyhint="search"
      autocomplete="off"
      autocapitalize="off"
      spellcheck="false"
      placeholder="Concepto o categoría"
      aria-label="Texto a buscar"
      :value="modelValue"
      @input="emit('update:modelValue', ($event.target as HTMLInputElement).value)"
      @keydown.enter="campo?.blur()"
    />
    <button type="button" class="icon-btn" aria-label="Cerrar búsqueda" @click="emit('cerrar')">
      <AppIcon name="close" />
    </button>
  </div>
</template>

<style scoped src="../../estilos/registros.css"></style>

<style scoped>
.barra-busqueda {
  position: sticky;
  top: 0;
  z-index: 4;
  display: flex;
  align-items: center;
  gap: 4px;
  /* Ocupa también el margen de la pantalla, para que al pegarse arriba no asomen los resultados */
  margin: calc(-8px - env(safe-area-inset-top)) -16px 0;
  padding: calc(8px + env(safe-area-inset-top)) 16px 6px;
  background: #ffffff;
}

input {
  flex: 1;
  min-width: 0;
  height: 44px;
  box-sizing: border-box;
  padding: 0 14px;
  border: 1px solid var(--line);
  border-radius: 12px;
  background: #ffffff;
  color: var(--ink);
  font-family: inherit;
  font-size: 16px; /* con menos, iOS amplía la página al enfocar */
  appearance: none;
}

/* Sin la X propia del navegador: al lado de la de cerrar se confundirían */
input::-webkit-search-cancel-button {
  display: none;
}
</style>
```

### 6. `src/components/registros/ResultadosBusqueda.vue` (archivo nuevo)

Atención: la línea con `r.partes[0]`, `<mark>` y `r.partes[2]` debe ir EN UNA SOLA LÍNEA y sin espacios entre las piezas; si se parte, aparecen espacios dentro de las palabras.

```vue
<script setup lang="ts">
// Resultados de la búsqueda: resumen (o mensaje de ayuda / sin resultados) y la lista por meses,
// con lo encontrado resaltado. Tocar un resultado avisa a RegistrosView.
import { computed } from 'vue'
import AppIcon from '../AppIcon.vue'
import { MINIMO_LETRAS, partirCoincidencia, type GrupoMes } from '../../busqueda'
import { nombreMes } from '../../calculos'
import { euros, eurosDeMovimiento } from '../../formato'
import type { MovimientoVista } from '../../registros'

const props = defineProps<{
  /** Año en el que se busca. */
  anio: number
  /** true si no hay datos de ese año. */
  sinDatos: boolean
  /** true mientras se descarga el año. */
  cargando: boolean
  /** Lo escrito, tal cual. */
  texto: string
  /** Lo escrito, normalizado. */
  consulta: string
  /** false si faltan letras para buscar. */
  suficiente: boolean
  /** Número de resultados. */
  numero: number
  /** Su suma; null si mezcla tipos. */
  suma: number | null
  /** Resultados por mes, del más reciente al más antiguo. */
  grupos: GrupoMes[]
}>()
const emit = defineEmits<{
  /** Se ha tocado un resultado. */
  elegir: [movimiento: MovimientoVista]
}>()

const mensaje = computed(() => {
  if (props.sinDatos) return props.cargando ? 'Cargando…' : `No hay datos de ${props.anio}`
  if (!props.suficiente) return `Escribe al menos ${MINIMO_LETRAS} caracteres para buscar en ${props.anio}`
  if (!props.numero) return `Ningún movimiento de ${props.anio} contiene «${props.texto.trim()}»`
  const cuantos = props.numero === 1 ? '1 resultado' : `${props.numero} resultados`
  const suma = props.suma === null ? '' : ` · ${euros(props.suma)}`
  return `${cuantos} en ${props.anio}${suma}`
})

const secciones = computed(() => props.grupos.map(g => {
  const nombre = nombreMes(g.mes)
  return {
    mes: g.mes,
    titulo: `${nombre.charAt(0).toUpperCase()}${nombre.slice(1)}`,
    suma: g.suma,
    filas: g.movimientos.map(m => ({
      movimiento: m,
      // Un concepto vacío (fila escrita a mano en la hoja) se muestra con el nombre de la categoría
      partes: partirCoincidencia(m.concepto.trim() || m.label, props.consulta),
      cuando: m.dia === null ? 'Sin día' : `${m.dia} ${m.mes.toLowerCase()}`
    }))
  }
}))
</script>

<template>
  <div>
    <!-- Siempre el mismo elemento, para que los lectores de pantalla anuncien los cambios -->
    <p class="mensaje" :class="{ vacio: !numero }" aria-live="polite">{{ mensaje }}</p>
    <section v-for="s in secciones" :key="s.mes">
      <h3>
        <span>{{ s.titulo }}</span>
        <span v-if="s.suma !== null">{{ euros(s.suma) }}</span>
      </h3>
      <ul>
        <li v-for="r in s.filas" :key="r.movimiento.clave">
          <button type="button" @click="emit('elegir', r.movimiento)">
            <span class="icono"><AppIcon :name="r.movimiento.icon" /></span>
            <span class="textos">
              <span class="concepto">{{ r.partes[0] }}<mark v-if="r.partes[1]">{{ r.partes[1] }}</mark>{{ r.partes[2] }}</span>
              <span class="detalle">{{ r.cuando }} · {{ r.movimiento.label }}</span>
            </span>
            <span class="importe" :class="{ bueno: r.movimiento.clase === 'ingreso' }">{{ eurosDeMovimiento(r.movimiento) }}</span>
          </button>
        </li>
      </ul>
    </section>
  </div>
</template>

<style scoped src="../../estilos/tonos.css"></style>

<style scoped>
.mensaje {
  margin: 8px 0 0;
  font-size: 0.8rem;
  color: var(--muted);
  overflow-wrap: anywhere;
}

.mensaje.vacio {
  margin: 32px 0;
  text-align: center;
  font-size: 1rem;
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

button {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  min-height: 52px;
  padding: 4px 0;
  border: none;
  background: none;
  color: inherit;
  font-family: inherit;
  font-size: 1rem;
  text-align: left;
  cursor: pointer;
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

mark {
  border-radius: 3px;
  background: var(--brand-soft);
  color: var(--brand-dark);
  font-weight: 700;
}

.detalle {
  font-size: 0.75rem;
  color: var(--muted);
}

.importe {
  font-weight: 600;
  white-space: nowrap;
}
</style>
```

### 7. `src/composables/useRegistros.ts`

7a. Después de la función `verMes` (la que contiene `irA(anio.value, numero)`), añadir:

```ts
  // Ir a un mes (0-11) de cualquier año: lo usa la búsqueda al cerrarse para volver a donde estaba
  function volverA(nuevoAnio: number, nuevoMes: number) {
    if (irA(nuevoAnio, nuevoMes)) descargar()
  }
```

7b. En el JSDoc, cambiar `` `verMes(numero)`, `enMesActual`, `` por `` `verMes(numero)`, `volverA(anio, mes)`, `enMesActual`, ``.

7c. En el `return` final, añadir `volverA` después de `verMes`:

```ts
  return { anio, mes, hayToken, movimientos, cargando, aviso, descargar, mover, moverAnio, verMes, volverA, enMesActual, irAMesActual, anterior, anteriorPendiente }
```

### 8. `src/components/RegistrosView.vue`

8a. En el comentario de cabecera, sustituir la línea
`// (useRegistros), que no se conocen entre sí.`
por
```ts
// (useRegistros), que no se conocen entre sí. El modo búsqueda (composables/useBusqueda.ts)
// sustituye todo lo de debajo de la cabecera sin tocar la vista ni el filtro.
```

8b. Sustituir `import { computed } from 'vue'` por `import { computed, watch } from 'vue'`.

8c. Añadir los imports:
- antes de `import CifrasAnio ...`: `import BarraBusqueda from './registros/BarraBusqueda.vue'`
- después de `import ListaMovimientos ...`: `import ResultadosBusqueda from './registros/ResultadosBusqueda.vue'`
- antes de `import { useRegistros } ...`: `import { useBusqueda } from '../composables/useBusqueda'`
- después de `import { useResumenMes } ...`:
  ```ts
  import { MESES } from '../config'
  import type { MovimientoVista } from '../registros'
  ```

8d. Sustituir la línea `const { anio, mes, hayToken, ... } =` añadiendo `volverA` después de `verMes`:

```ts
const { anio, mes, hayToken, movimientos, cargando, aviso, descargar, mover, moverAnio, verMes, volverA, enMesActual, irAMesActual, anterior, anteriorPendiente } =
  useRegistros(() => props.activa)
```

8e. Sustituir TODO lo que hay desde `const resumenAnio = useResumenAnio(movimientos, anio)` hasta `</script>` (sin incluir esa etiqueta) por:

```ts
const resumenAnio = useResumenAnio(movimientos, anio)

const {
  abierta: buscando,
  texto: textoBuscado,
  consulta,
  suficiente,
  numero: numeroResultados,
  suma: sumaResultados,
  grupos: gruposResultados,
  abrir: abrirModoBusqueda,
  cerrar: cerrarModoBusqueda
} = useBusqueda(movimientos)

// En la vista Año y al buscar, el selector de abajo es de año: el mes da igual
const soloAnio = computed(() => buscando.value || vista.value === 'anio')

// Para el botón flotante
const enPeriodoActual = computed(() =>
  soloAnio.value ? anio.value === new Date().getFullYear() : enMesActual.value
)

// Las flechas de abajo cambian de año o de mes según lo que muestre el selector
function avanzar(paso: number) {
  if (soloAnio.value) moverAnio(paso)
  else mover(paso)
}

// Al tocar una barra del gráfico: ese mes entero (sin filtro), en Movimientos y desde arriba
function abrirMes(numero: number) {
  verMes(numero)
  seleccion.value = []
  vista.value = 'movimientos'
  window.scrollTo(0, 0)
}

// A dónde se vuelve al cerrar la búsqueda: dentro de ella las flechas cambian el año
let origen = { anio: anio.value, mes: mes.value }

function abrirBusqueda() {
  origen = { anio: anio.value, mes: mes.value }
  abrirModoBusqueda()
}

function cerrarBusqueda() {
  cerrarModoBusqueda()
  volverA(origen.anio, origen.mes)
  window.scrollTo(0, 0)
}

// Tocar un resultado no vuelve al origen: abre el mes de ese movimiento, del año buscado
function abrirResultado(movimiento: MovimientoVista) {
  cerrarModoBusqueda()
  abrirMes(MESES.indexOf(movimiento.mes))
}

// Al entrar en la pantalla se vuelve al mes actual (useRegistros), así que ese es el nuevo origen
watch(() => props.activa, activa => {
  if (!activa) return
  const hoy = new Date()
  origen = { anio: hoy.getFullYear(), mes: hoy.getMonth() }
})

// Al cambiar lo escrito, los resultados se ven desde el principio
watch(textoBuscado, () => window.scrollTo(0, 0))
```

8f. Sustituir TODO el bloque `<template> ... </template>` principal (desde la línea `<template>` hasta la línea `</template>` que va justo antes de `<style scoped src=...>`) por:

```vue
<template>
  <main class="registros">
    <BarraBusqueda v-if="hayToken && buscando" v-model="textoBuscado" @cerrar="cerrarBusqueda" />
    <header v-else class="top">
      <h2>Registros</h2>
      <div v-if="hayToken" class="acciones">
        <button type="button" class="icon-btn" aria-label="Buscar" @click="abrirBusqueda">
          <AppIcon name="search" />
        </button>
        <button type="button" class="icon-btn" aria-label="Actualizar" :disabled="cargando" @click="descargar">
          <AppIcon name="refresh" />
        </button>
      </div>
    </header>

    <div v-if="!hayToken" class="sin-token">
      <p>Para ver tus registros, guarda tu token en Ajustes.</p>
      <button type="button" @click="emit('ajustes')">Ir a Ajustes</button>
    </div>

    <template v-else>
      <AvisoFallo v-if="aviso" :mensaje="aviso" :cargando="cargando" @reintentar="descargar" />

      <ResultadosBusqueda
        v-if="buscando"
        :anio="anio"
        :sin-datos="movimientos === null"
        :cargando="cargando"
        :texto="textoBuscado"
        :consulta="consulta"
        :suficiente="suficiente"
        :numero="numeroResultados"
        :suma="sumaResultados"
        :grupos="gruposResultados"
        @elegir="abrirResultado"
      />

      <template v-else>
        <CifrasAnio v-if="vista === 'anio'" :resumen="resumenAnio" :anio="anio" :sin-datos="movimientos === null" />

        <template v-else>
          <TarjetasResumen :tarjetas="tarjetas" :sin-datos="movimientos === null" @elegir="filtrarPor" />

          <LineaBalance v-if="movimientos !== null" :balance="balance" :ahorro="ahorro" />
        </template>

        <SelectorVista v-model="vista" />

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

        <DesgloseGastos v-else-if="vista === 'desglose'" :categorias="categoriasDelMes" :total="totalGastos" @elegir="filtrarPor" />

        <GraficoAnual v-else-if="vista === 'anio'" :meses="resumenAnio.meses" :anio="anio" @elegir="abrirMes" />
      </template>

      <!-- Abajo, fijo sobre la barra de pantallas: al alcance del pulgar -->
      <SelectorMes
        :anio="anio"
        :mes="mes"
        :en-mes-actual="enPeriodoActual"
        :solo-anio="soloAnio"
        @mover="avanzar"
        @mes-actual="irAMesActual"
      />
    </template>
  </main>
</template>
```

8g. En el `<style scoped>` de este archivo, justo antes de `h2 {`, añadir:

```css
.acciones {
  display: flex;
}

```

- Comprobación: en el archivo solo queda una declaración de `enPeriodoActual`, `avanzar` y `abrirMes`.

### 9. `src/components/registros/SelectorMes.vue` (solo comentarios)

- Cambiar `pulgar; en la vista Año es de año (‹ Año ›).` por `pulgar; en la vista Año y al buscar es de año (‹ Año ›).` (es la segunda línea de la cabecera).
- Cambiar `/** true en la vista Año: se muestra solo el año y las flechas son de año. */` por `/** true en la vista Año y al buscar: se muestra solo el año y las flechas son de año. */`.

### 10. Actualizar knowledge y lista de tareas

Las líneas `Verificado:` ya son `2026-12-22` (hoy): no se cambian.

**10a. `.claude/knowledge/features.md`**

- En "Consultar movimientos (Registros)", punto 1, sustituir `1. **Título** con botón de actualizar.` por `1. **Título** con botones de buscar (ver "Búsqueda") y actualizar.`
- En la sección "Vista Año", después de la viñeta `- No hace peticiones propias: usa el año ya cargado, también sin conexión.` (y antes de `## Catálogo de tipos y categorías`), añadir:

```markdown

### Búsqueda

- La lupa de la cabecera abre el campo con el foco puesto; la cabecera pasa a ser el campo y una ✕, que se quedan arriba al hacer scroll. Los resultados sustituyen a tarjetas, balance, selector de vista, filtro, lista y gráfico. El aviso ámbar se sigue viendo.
- Busca en todo el año mostrado, en el concepto y en el nombre visible de la categoría (y "Ingresos"/"Inversión"), por subcadena y sin distinguir mayúsculas, tildes, diéresis ni espacios repetidos. La ñ es una letra propia ("ano" no encuentra "año"). No busca importes ni fechas. Desde 2 caracteres. No hace peticiones al escribir y funciona sin conexión con la copia del año.
- Ignora el filtro de categorías, sin borrarlo.
- "N resultados en <año>" y su suma si todos son del mismo tipo. Agrupados por mes, del más reciente al más antiguo, cada uno con su suma (mismo criterio); los movimientos sin día, al final de su mes. Lo encontrado en el concepto va resaltado.
- El selector de abajo muestra solo el año y sus flechas cambian el año en el que se busca; "Año actual" como en la vista Año.
- Tocar un resultado cierra la búsqueda y abre Movimientos en su mes con el filtro en "Todos". La ✕ borra el texto y vuelve a la vista, mes, año y filtro de antes.
- Al salir de Registros y volver, sigue abierta con su texto, pero sobre el año actual (y la ✕ deja el mes actual). No se recuerda al cerrar la app.
```

**10b. `.claude/knowledge/architecture.md`**

- En la tabla "Pantalla Registros", después de la fila de `GraficoAnual.vue`, añadir:

```markdown
| [src/components/registros/BarraBusqueda.vue](../../src/components/registros/BarraBusqueda.vue) | Campo de búsqueda y ✕, en el sitio de la cabecera |
| [src/components/registros/ResultadosBusqueda.vue](../../src/components/registros/ResultadosBusqueda.vue) | Resultados por mes con la coincidencia resaltada |
```

- En la misma tabla, después de la fila de `useResumenAnio.ts`, añadir:

```markdown
| [src/composables/useBusqueda.ts](../../src/composables/useBusqueda.ts) | Modo búsqueda: texto y resultados del año |
```

- En la tabla "Común", después de la fila de `src/calculos.ts`, añadir:

```markdown
| [src/busqueda.ts](../../src/busqueda.ts) | Funciones puras de la búsqueda: normalizar, coincidir, partir para resaltar y agrupar por mes |
```

- En la fila de `src/formato.ts`, sustituir `` `importeCorto()` ("1,5k", barras del año) `` por `` `importeCorto()` ("1,5k", barras del año) y `eurosDeMovimiento()` (filas, "+" en ingresos) ``.
- En la receta "Añadir una vista a Registros", sustituir el punto 3 por:

```markdown
3. Si no es una vista del mes, revisar ahí las condiciones `vista === 'anio'` (tarjetas y computed `soloAnio`, que gobierna flechas, selector y botón de abajo; la búsqueda también lo activa).
```

**10c. `.claude/knowledge/decisions.md`**

Antes de la línea `## 2026-12-22 · Vista anual con gráfico propio`, añadir:

```markdown
## 2026-12-22 · Búsqueda en el año, aparte del filtro
- **Decisión**: modo búsqueda desde una lupa en la cabecera, que sustituye todo lo de debajo. Busca en el año mostrado e **ignora el filtro de categorías** (no lo aplica ni lo borra). Comparación sin mayúsculas ni diacríticos (NFD), **salvo la ñ, que se conserva como letra propia**. Desde 2 caracteres. La ✕ vuelve al mes y año desde los que se abrió.
- **Motivo**: el propio texto permite buscar por categoría, y un filtro que no se ve confundiría; no ocupa sitio mientras no se usa; escribir sin tildes en el móvil es lo habitual, pero en español la ñ es otra letra ("ano" no es "año").
- **Descartado**: intersección con el filtro (RF4.7); campo fijo encima de la lista; tratar la ñ como n; `v-html` para resaltar (inyección); `v-model` en el campo (con el teclado de Android no actualiza hasta terminar la palabra); un año propio para la búsqueda (duplicaría la descarga).

```

**10d. `.claude/requirements/mejoras-diarias.md`**

En "## Lista de tareas", sustituir las líneas bajo `### 4. Búsqueda en el año` (las nueve casillas) por:

```markdown
- [x] Decidir dónde va el buscador y si oculta el selector de mes: lupa en la cabecera; el selector muestra solo el año
- [x] Decidir si busca solo concepto y categoría: sí
- [x] Añadir la normalización (mayúsculas y tildes; la ñ se conserva) para la búsqueda
- [x] Añadir el botón de lupa y el campo de búsqueda en Registros
- [x] Mostrar los resultados agrupados por mes, con el día en cada fila
- [x] Decidir cómo convive con el filtro de categorías: la búsqueda lo ignora (sustituye a RF4.7 y CA4.4)
- [x] Mostrar el número de resultados y la suma solo si es de un único tipo
- [ ] Probar sin conexión con la copia del año, y el teclado abierto en Android
- [x] Actualizar `features.md`
```

No tocar el resto del documento.

### 11. Build

Ejecutar `npm run build`. Resultado esperado: termina sin errores de tipos ni de Vite. Si falla, revisar que los fragmentos se han copiado tal cual; no cambiar el diseño.

## Verificación final

- `npm run build` sin errores.
- `git status` muestra modificados: `RegistrosView.vue`, `ListaMovimientos.vue`, `SelectorMes.vue`, `useRegistros.ts`, `formato.ts`, `icons.ts`, los tres documentos de knowledge y `mejoras-diarias.md`; nuevos: `busqueda.ts`, `useBusqueda.ts`, `BarraBusqueda.vue`, `ResultadosBusqueda.vue` y este plan.
- Requisitos: entrada y cierre (pasos 5, 8), qué busca y normalización (1), filtro ignorado (2, 8), resultados y resaltado (1, 6), tocar resultado (8e), sin resultados / sin datos / ayuda (6), persistencia (2, 8), sin peticiones al escribir (2).

### Comprobaciones manuales en el navegador (las hace el hilo principal, no el worker)

**Preparar datos.** ATENCIÓN: el `localStorage` de `localhost:5173` puede tener el token real del usuario. Usar un perfil limpio o guardar y restaurar. No guardar ningún movimiento desde Nuevo. En la consola:

```js
const claves = ['api-cuentas-token', 'api-cuentas-catalogo', 'api-cuentas-registros-2026', 'api-cuentas-registros-2025', 'api-cuentas-registros-2024']
sessionStorage.setItem('respaldo', JSON.stringify(claves.map(k => [k, localStorage.getItem(k)])))
claves.forEach(k => localStorage.removeItem(k))
const m = (mes, tipoGasto, dia, concepto, cantidad, fila) => ({ mes, tipoGasto, dia, concepto, cantidad, fila })
localStorage.setItem('api-cuentas-token', 'prueba')
localStorage.setItem('api-cuentas-registros-2026', JSON.stringify([
  m('ENE', 'Resumen ingresos', 3, 'Nómina', 2000, 7),
  m('FEB', 'VIAJES', 2, '12', 30, 8),
  m('MAR', 'OCIO', null, 'cine', 9, 6),
  m('ABR', 'CATEGORIA VIEJA', 7, '', 5, 9),
  m('JUN', 'Resumen inversión', 1, 'Fondo indexado', 100, 10),
  m('JUL', 'OCIO', 4, '<b>hola</b>', 1, 11),
  m('AGO', 'OCIO', 8, 'Abono del an\u0303o', 15, 12),
  m('NOV', 'VIDA DIARIA', 10, 'Piña y  melón', 4, 5),
  m('DIC', 'COMIDA', 2, 'Cafe\u0301 en grano', 6, 4),
  m('DIC', 'COMIDA', 5, 'Cafetería Ñandú', 12.5, 3),
  m('DIC', 'TRANSPORTE', 18, 'Gasolina', 40, 1),
  m('DIC', 'COMIDAS FUERA', 20, 'Café con Ana', 3.2, 2)
]))
localStorage.setItem('api-cuentas-registros-2025', JSON.stringify([m('DIC', 'COMIDA', 30, 'Café navideño', 7, 1)]))
location.reload()
```

Aparecerá el aviso ámbar (token falso): es lo esperado y las copias se conservan.

| # | Acción | Resultado esperado |
|---|---|---|
| 1 | Entrar en Registros y pulsar la lupa | Campo con foco, ✕, "Escribe al menos 2 caracteres para buscar en 2026", abajo "2026" sin botón "Año actual". Sin tarjetas, balance, vistas ni filtro |
| 2 | Escribir `c` | Sigue el texto de ayuda |
| 3 | `cafe` (y `  CAFÉ  `) | "3 resultados en 2026 · 21,70 €"; Diciembre con suma 21,70 €; orden 20, 5, 2; resaltado "Café", "Café" (incluida la tilde descompuesta) y "Cafe" de "Cafetería" |
| 4 | `ñan` y luego `nan` | `ñan`: 1 resultado, "Cafetería Ñandú", resaltado exactamente "Ñan". `nan`: "Ningún movimiento de 2026 contiene «nan»" |
| 5 | `ano` | "Ningún movimiento de 2026 contiene «ano»" (no encuentra "año") |
| 6 | `año` y `AÑO` | 1 resultado, "Abono del año", resaltado exactamente "año" (la ñ viene descompuesta en los datos) |
| 7 | `pina y melon` y luego `piña y melon` | El primero, sin resultados. El segundo, 1 resultado con todo "Piña y melón" resaltado |
| 8 | `comer fuera` | 1 resultado (por categoría), "Café con Ana", 3,20 €, sin resaltado |
| 9 | `comida` | "2 resultados en 2026 · 18,50 €" |
| 10 | `in` | "4 resultados en 2026" sin suma; grupos Diciembre, Junio, Marzo, Enero, cada uno con su suma ("Piña" no sale) |
| 11 | `ingreso` | 1 resultado, "+2.000,00 €" en verde |
| 12 | `12` | 1 resultado "12", 30,00 € |
| 13 | `vieja` | Título "CATEGORIA VIEJA" con "VIEJA" resaltado, icono genérico, 5,00 € |
| 14 | `cine` | Detalle "Sin día · Ocio" |
| 15 | `<b>` | Se ve literalmente "<b>hola</b>", sin negrita de HTML |
| 16 | `zzz` | "Ningún movimiento de 2026 contiene «zzz»" |
| 17 | `cafe` y flecha año anterior | "1 resultado en 2025 · 7,00 €", "Café navideño"; aparece "Año actual" |
| 18 | Otra flecha atrás (2024) | "No hay datos de 2024" (tras "Cargando…") y aviso ámbar |
| 19 | ✕ | Vuelve a Movimientos, Diciembre 2026, sin texto; al reabrir la lupa el campo está vacío |
| 20 | Ir a Marzo, poner filtro Ocio, lupa, `cafe` | 3 resultados (el filtro se ignora). Cambiar a 2025 y ✕: Marzo 2026 con filtro Ocio |
| 21 | Desde la vista Año, lupa, año anterior, ✕ | Vista Año de 2026 |
| 22 | Desglose, lupa, `cine`, tocar el resultado | Movimientos, Marzo 2026, filtro "Todos", scroll arriba |
| 23 | Lupa, flecha a 2025, `cafe`, tocar el resultado | Movimientos, Diciembre 2025 |
| 24 | Lupa, `cafe`, ir a Nuevo y volver | Sigue abierta con "cafe", sobre 2026, sin foco automático. ✕: Diciembre 2026 |
| 25 | Arrastrar con el ratón sobre el campo | No cambia de pantalla. Arrastrar sobre un resultado sí, y no lo abre |
| 26 | Enter en el campo | Pierde el foco, resultados intactos |
| 27 | A 360×667, con `in`, hacer scroll | La barra de búsqueda queda arriba y el selector de año abajo; sin scroll horizontal |
| 28 | Pestaña de red mientras se escribe | Ninguna petición |

**Restaurar** al terminar:

```js
JSON.parse(sessionStorage.getItem('respaldo')).forEach(([k, v]) => v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v))
location.reload()
```

## Riesgos

- **Teclado de Android** (solo comprobable en el móvil): por defecto Chrome superpone el teclado y el selector de año queda debajo. Si en la PWA redimensiona la ventana, el selector y la barra de pantallas restan alto a los resultados; la tecla "Buscar" del teclado lo esconde.
- **ñ como letra propia**: un concepto escrito sin ñ en la hoja ("Cumpleanos") no se encuentra buscando "cumpleaños".
- **Muchos resultados** (cientos): se pintan todos, sin paginar. Si el móvil va lento al escribir, se trata aparte.
- **Volver a entrar en Registros** con la búsqueda abierta la pasa al año actual, aunque se estuviera buscando en otro (regla existente de "al entrar, mes actual").
- El nombre visible de la categoría depende del catálogo descargado (p. ej. la reserva dice "Comer fuera"): se busca por lo que se ve en ese momento.
