# Plan: Vista anual con gráfico de gasto por mes

Requisitos: .claude/requirements/mejoras-diarias.md, sección 7 (SOLO la mejora 7). Manda la subsección "Decisiones para implementar (2026-12-22)".

Todas las rutas son relativas a `D:\Desarrollo\excelCuentasManager\excelCuentasManager`.

## Solución elegida

Una tercera vista "Año" en Registros con:

- **Cifras del año** arriba, ocupando el hueco de las tarjetas del mes y de la línea de balance: tres tarjetas (Gastado, Media al mes, Ahorrado) y una línea "Mes más caro". Tienen la misma forma y altura que las del mes, así que el selector de vista no se mueve de sitio al cambiar de vista.
- **Selector** Movimientos / Desglose / Año (generado desde una lista; la pastilla se ajusta sola al número de vistas).
- **Gráfico** de 12 columnas con CSS propio. Cada columna entera es un botón.
- El selector de abajo muestra solo el año y sus flechas cambian de año. El botón flotante pasa a ser "Año actual".

Las cuentas van en una función pura (`resumirAnio`, en `calculos.ts`), las aplica un composable nuevo (`useResumenAnio.ts`) y `RegistrosView.vue` hace de intermediario entre la vista (`useResumenMes`) y el mes (`useRegistros`). Los composables no se llaman entre sí.

Alternativas descartadas:
- Barras horizontales (12 filas de 44 px): no caben en 667 px de alto.
- SVG: para 12 rectángulos, botones con CSS son más simples y ya son accesibles.
- Librería de gráficos: añade peso y una dependencia.
- Calcular el año dentro de `useResumenMes.ts`: ese composable es del mes.
- `data-no-deslizar` en el gráfico: ver "Gesto de deslizar".

### Reglas cerradas

| Caso | Resultado |
|---|---|
| Mes futuro (posterior al de hoy) | Columna sin barra ni importe, atenuada y desactivada. Aunque la hoja tenga movimientos ahí, no cuentan en ninguna cifra del año |
| Mes pasado o en curso sin ningún movimiento | Sin barra, "—" ("sin datos"). La columna se puede tocar |
| Mes con movimientos pero sin gastos | Barra mínima de 2 px y "0 €" |
| Gasto del mes negativo (devoluciones) | Barra mínima de 2 px y el importe con signo |
| Escala | La barra más alta (180 px) es el mes con más gasto del año. Si ningún mes tiene gasto positivo, todas son mínimas (no se divide entre 0) |
| Gasto de un mes | El mes completo, incluidos los movimientos sin día. Coincide con la tarjeta "Gastos" de ese mes |
| Gastado | Suma de los gastos de los meses no futuros |
| Media al mes | Gastado / número de meses no futuros con algún movimiento (el mes en curso incluido). Sin meses con datos: "—" |
| Ahorrado | Ingresos − gastos de los meses no futuros. La inversión no resta. Verde si > 0, rojo si < 0 |
| Ahorrado sin ningún ingreso | Se muestra igual (negativo), con el subtítulo "sin ingresos" |
| Mes más caro | El de más gasto positivo; en empate, el primero. Si ninguno: "—" |
| Sin datos del año (`movimientos === null`) | Tarjetas con "—", sin línea de mes más caro, texto "Cargando…" o "No hay datos de <año>" en lugar del gráfico |
| Flechas en la vista Año | Cambian el año; el número de mes se conserva (si se estaba en marzo de 2026, Movimientos pasa a marzo de 2025) |
| Tocar una columna | Movimientos de ese mes del año mostrado, con el filtro en "Todos" (selección vacía): se quiere ver el mes entero |
| Botón flotante en Movimientos y Desglose | Como hoy: "Mes actual", visible si el mes guardado no es el de hoy |
| Botón flotante en Año | "Año actual", visible solo si el año mostrado no es el de hoy (el mes da igual) |
| Al pulsar el botón flotante | En las dos vistas hace lo mismo (`irAMesActual`): va al mes y año de hoy y no cambia de vista |

### Gesto de deslizar

El gráfico **no** lleva `data-no-deslizar`. En `useDeslizar.ts`, un toque sin arrastre (menos de 10 px) se queda en modo `pendiente` y no cambia de pantalla; el clic llega al botón. El gráfico no tiene desplazamiento horizontal propio, así que no compite con el gesto. Marcarlo quitaría el deslizamiento de vuelta a Nuevo en gran parte de la vista, al revés que en la lista y las tarjetas. No toques `useDeslizar.ts`.

### Tamaños (360 × 667)

12 columnas en 344 px (el gráfico sobresale 8 px por cada lado) con 2 px de separación: unos 26 px por columna. Por eso el importe va abreviado y sin "€" ("312", "1,5k", "12k"); el título "Gasto por mes (€)" da la unidad. La cifra exacta se ve al tocar (las tarjetas del mes) y en el `aria-label`. La columna mide 220 px de alto, muy por encima de los 44 px. Bajo el gráfico quedan 56 px libres para que el botón flotante "Año actual" no lo tape.

## Contratos que no se pueden romper

- No se añade ninguna petición de red ni se cambia ninguna. `registros.ts`, `catalogo.ts` y `config.ts` no se tocan.
- No se toca el `POST` ni su payload.
- Valores de `mes`: `ENE`…`DIC`, siempre desde la constante `MESES` de `src/config.ts`.
- Claves de `localStorage` sin cambios: `api-cuentas-token`, `api-cuentas-catalogo`, `api-cuentas-registros-<anio>`.
- Un `tipoGasto` desconocido cuenta como gasto (lo hace `infoTipo`).

## No tocar

- `src/config.ts`, `src/catalogo.ts`, `src/categorias.ts`, `src/registros.ts`, `src/icons.ts`, `src/style.css`.
- `src/composables/useDeslizar.ts`, `src/App.vue`, `src/main.ts`, `src/components/MainForm.vue`, `src/components/nuevo/*`, `vite.config.ts`.
- `ListaMovimientos.vue`, `FiltroTipos.vue`, `PanelFiltro.vue`, `DesgloseGastos.vue`, `LineaBalance.vue`, `src/estilos/registros.css`, `src/estilos/tonos.css`.
- `.claude/knowledge/contracts.md`.
- Nada de búsqueda (mejora 4) ni de las mejoras 1, 5 y 6.
- No hacer commit, no cambiar de rama, no ejecutar `npm run deploy`.
- No parar ni arrancar el servidor de desarrollo (ya corre en el puerto 5173).

## Pasos

Entre los pasos 1 y 10 el proyecto puede no compilar. Ejecuta `npm run build` solo en la verificación final.

### 1. `src/calculos.ts` — resumen del año

1a. Sustituye las tres primeras líneas (dos de comentario y el import):

```ts
// Cuentas de la pantalla Registros: balance, % de ahorro y comparación con el mes anterior.
// Son funciones puras: no leen estado, ni la red, ni localStorage.
import type { Clase } from './categorias'
```

por:

```ts
// Cuentas de la pantalla Registros: balance, % de ahorro, comparación con el mes anterior y
// resumen del año. Son funciones puras: no leen estado, ni la red, ni localStorage.
import type { Clase } from './categorias'
import { MESES } from './config'
import { sumar } from './registros'
```

1b. Añade al final del archivo:

```ts

/** Un movimiento reducido a lo que hace falta para las cuentas del año. */
export interface MovimientoAnual {
  mes: string
  clase: Clase
  cantidad: number
}

/** Un mes en la vista Año. */
export interface MesDelAnio {
  /** 0-11 */
  mes: number
  /** Aún no ha llegado: no se muestra nada. */
  futuro: boolean
  /** Gasto del mes; null si es futuro o no tiene ningún movimiento ("sin datos"). */
  gastos: number | null
}

/** Las cifras de la vista Año. */
export interface ResumenAnual {
  /** Siempre 12, de enero a diciembre. */
  meses: MesDelAnio[]
  gastado: number
  /** Gasto medio de los meses con datos; null si no hay ninguno. */
  media: number | null
  mesesConDatos: number
  /** Ingresos − gastos. La inversión no resta: cuenta como ahorro. */
  ahorrado: number
  hayIngresos: boolean
  /** El de más gasto (en empate, el primero); null si ningún mes tiene gasto. */
  mesMasCaro: { mes: number; gastos: number } | null
}

/**
 * Cuentas de un año. Los meses posteriores al de hoy no cuentan en ninguna cifra, aunque la hoja
 * ya tenga algo apuntado en ellos: así las cifras cuadran con las barras.
 * @param movimientos movimientos del año
 * @param anio año de esos movimientos
 */
export function resumirAnio(movimientos: MovimientoAnual[], anio: number, hoy: Date): ResumenAnual {
  const meses: MesDelAnio[] = []
  const contados: MovimientoAnual[] = []
  MESES.forEach((abreviatura, mes) => {
    const futuro = diaDeCorte(anio, mes, hoy) === null
    const delMes = futuro ? [] : movimientos.filter(m => m.mes === abreviatura)
    contados.push(...delMes)
    // Un mes sin nada apuntado no es un mes de 0 €: se distingue con null
    meses.push({ mes, futuro, gastos: delMes.length ? sumar(delMes.filter(m => m.clase === 'gasto')) : null })
  })

  const gastado = sumar(contados.filter(m => m.clase === 'gasto'))
  const ingresos = contados.filter(m => m.clase === 'ingreso')
  const mesesConDatos = meses.filter(m => m.gastos !== null).length

  let mesMasCaro: ResumenAnual['mesMasCaro'] = null
  for (const m of meses) {
    if (m.gastos !== null && m.gastos > 0 && (mesMasCaro === null || m.gastos > mesMasCaro.gastos)) {
      mesMasCaro = { mes: m.mes, gastos: m.gastos }
    }
  }

  return {
    meses,
    gastado,
    media: mesesConDatos ? Math.round((gastado * 100) / mesesConDatos) / 100 : null,
    mesesConDatos,
    ahorrado: calcularBalance(sumar(ingresos), gastado, 0),
    hayIngresos: ingresos.length > 0,
    mesMasCaro
  }
}
```

- Comprobación: el archivo exporta `resumirAnio`, `MovimientoAnual`, `MesDelAnio` y `ResumenAnual`; las funciones anteriores no cambian.

### 2. `src/formato.ts` — importe corto

Añade al final del archivo:

```ts

/**
 * Importe abreviado y sin céntimos para las barras del año, donde cada mes tiene unos 26 px:
 * 312,40 → "312", 1450 → "1,5k", 12300 → "12k". Lo que redondea a 0 sale como "0 €".
 */
export function importeCorto(n: number): string {
  const entero = Math.round(Math.abs(n))
  if (entero === 0) return '0 €'
  const signo = n < 0 ? '-' : ''
  if (entero < 1000) return `${signo}${entero}`
  // Con un decimal solo hasta "9,9k": a partir de ahí no cabe
  const decimasDeMil = Math.round(entero / 100)
  if (decimasDeMil < 100) return `${signo}${String(decimasDeMil / 10).replace('.', ',')}k`
  const miles = Math.round(entero / 1000)
  if (miles < 1000) return `${signo}${miles}k`
  return `${signo}${String(Math.round(entero / 100000) / 10).replace('.', ',')}M`
}
```

- Comprobación: la función está exportada y no se ha cambiado `importe` ni `euros`.

### 3. Crear `src/composables/useResumenAnio.ts`

Contenido completo:

```ts
// Cifras de la vista Año de Registros. No pide nada a la red: usa los movimientos del año ya
// cargados (o su copia guardada). Las cuentas están en calculos.ts.
import { computed, type Ref } from 'vue'
import { resumirAnio } from '../calculos'
import { catalogoActual } from '../catalogo'
import { infoTipo } from '../categorias'
import type { Movimiento } from '../registros'

/**
 * Resumen del año mostrado.
 * @param movimientos movimientos del año, o null si no hay datos (se resume como año vacío; quien
 * pinta debe distinguirlo)
 * @param anio año mostrado
 */
export function useResumenAnio(movimientos: Ref<Movimiento[] | null>, anio: Ref<number>) {
  return computed(() => resumirAnio(
    (movimientos.value ?? []).map(m => ({ ...m, clase: infoTipo(m.tipoGasto, catalogoActual.value).clase })),
    anio.value,
    new Date()
  ))
}
```

### 4. `src/composables/useResumenMes.ts` — tercera vista

4a. Sustituye:

```ts
/** Pestaña visible bajo las tarjetas. */
export type Vista = 'movimientos' | 'desglose'
```

por:

```ts
/**
 * Pestaña visible en Registros. "movimientos" y "desglose" son del mes; "anio" es el año entero
 * (sus cifras salen de useResumenAnio.ts).
 */
export type Vista = 'movimientos' | 'desglose' | 'anio'
```

No cambies nada más de este archivo.

### 5. `src/composables/useRegistros.ts` — ir a un mes y cambiar de año

5a. En el JSDoc de `useRegistros`, sustituye las tres líneas:

```ts
 * @returns `anio`, `mes` (0-11), `hayToken`, `movimientos` (null = no hay datos del año),
 * `cargando`, `aviso` (texto o null), `descargar`, `mover(paso)`, `enMesActual`, `irAMesActual`,
 * `anterior` (movimientos del año anterior, solo válido en enero; null = no hay) y
```

por:

```ts
 * @returns `anio`, `mes` (0-11), `hayToken`, `movimientos` (null = no hay datos del año),
 * `cargando`, `aviso` (texto o null), `descargar`, `mover(paso)`, `moverAnio(paso)`,
 * `verMes(numero)`, `enMesActual`, `irAMesActual`,
 * `anterior` (movimientos del año anterior, solo válido en enero; null = no hay) y
```

5b. Justo después de la función `mover` (la que termina con `if (irA(fecha.getFullYear(), fecha.getMonth())) descargar()` y su `}`), añade:

```ts

  // Vista Año: cambia de año conservando el mes
  function moverAnio(paso: number) {
    if (irA(anio.value + paso, mes.value)) descargar()
  }

  // Ir a un mes (0-11) del año mostrado; los datos ya están, no hay petición del año
  function verMes(numero: number) {
    irA(anio.value, numero)
  }
```

5c. Sustituye la línea del `return` final:

```ts
  return { anio, mes, hayToken, movimientos, cargando, aviso, descargar, mover, enMesActual, irAMesActual, anterior, anteriorPendiente }
```

por:

```ts
  return { anio, mes, hayToken, movimientos, cargando, aviso, descargar, mover, moverAnio, verMes, enMesActual, irAMesActual, anterior, anteriorPendiente }
```

### 6. Estilos de tarjetas compartidos

6a. Crea `src/estilos/tarjetas-resumen.css` con este contenido:

```css
/* Las tres tarjetas de cifras de Registros: las del mes y las del año. Comparten tamaño para que
   el selector de vista no se mueva al cambiar de una a otra. Se carga con <style scoped src>. */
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
  /* Los botones ya traen estos dos; las tarjetas del año no son botones */
  line-height: normal;
  text-align: center;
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

/* "sin datos de …" puede ocupar dos líneas */
.tarjeta-cambio {
  font-size: 0.65rem;
  line-height: 1.25;
  text-align: center;
}
```

6b. En `src/components/registros/TarjetasResumen.vue`, sustituye TODO lo que hay desde la línea `<style scoped src="../../estilos/registros.css"></style>` hasta el final del archivo por:

```vue
<style scoped src="../../estilos/registros.css"></style>

<style scoped src="../../estilos/tonos.css"></style>

<style scoped src="../../estilos/tarjetas-resumen.css"></style>
```

El `<script>` y el `<template>` de ese archivo no cambian.

- Comprobación: en `TarjetasResumen.vue` ya no queda ningún bloque `<style scoped>` con CSS dentro.

### 7. Crear `src/components/registros/CifrasAnio.vue`

Contenido completo:

```vue
<script setup lang="ts">
// Cifras del año (Gastado, Media al mes, Ahorrado y Mes más caro). Ocupan el sitio de las
// tarjetas del mes y de la línea de balance. Solo informan: no se tocan.
import { computed } from 'vue'
import { nombreMes, type ResumenAnual } from '../../calculos'
import { euros } from '../../formato'

const props = defineProps<{
  resumen: ResumenAnual
  anio: number
  /** true si no hay datos del año: se muestra "—". */
  sinDatos: boolean
}>()

const media = computed(() => (props.resumen.media === null ? '—' : euros(props.resumen.media)))

const detalleMedia = computed(() => {
  const n = props.resumen.mesesConDatos
  if (n === 0) return 'sin datos'
  return n === 1 ? 'de 1 mes' : `de ${n} meses`
})

const tonoAhorrado = computed(() => {
  if (props.sinDatos || props.resumen.ahorrado === 0) return ''
  return props.resumen.ahorrado < 0 ? 'malo' : 'bueno'
})
</script>

<template>
  <div class="tarjetas">
    <div class="tarjeta">
      <span class="tarjeta-label">Gastado</span>
      <span class="tarjeta-total">{{ sinDatos ? '—' : euros(resumen.gastado) }}</span>
      <span v-if="!sinDatos" class="tarjeta-cambio neutro">en {{ anio }}</span>
    </div>
    <div class="tarjeta">
      <span class="tarjeta-label">Media al mes</span>
      <span class="tarjeta-total">{{ sinDatos ? '—' : media }}</span>
      <span v-if="!sinDatos" class="tarjeta-cambio neutro">{{ detalleMedia }}</span>
    </div>
    <div class="tarjeta">
      <span class="tarjeta-label">Ahorrado</span>
      <span class="tarjeta-total" :class="tonoAhorrado">{{ sinDatos ? '—' : euros(resumen.ahorrado) }}</span>
      <span v-if="!sinDatos" class="tarjeta-cambio neutro">{{ resumen.hayIngresos ? 'ingresos − gastos' : 'sin ingresos' }}</span>
    </div>
  </div>

  <p v-if="!sinDatos" class="caro">
    <span>Mes más caro: {{ resumen.mesMasCaro ? nombreMes(resumen.mesMasCaro.mes) : '—' }}</span>
    <span v-if="resumen.mesMasCaro">{{ euros(resumen.mesMasCaro.gastos) }}</span>
  </p>
</template>

<style scoped src="../../estilos/tonos.css"></style>

<style scoped src="../../estilos/tarjetas-resumen.css"></style>

<style scoped>
.caro {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  margin: 6px 2px 0;
  font-size: 0.72rem;
  line-height: 18px;
  color: var(--muted);
}
</style>
```

### 8. Crear `src/components/registros/GraficoAnual.vue`

Contenido completo:

```vue
<script setup lang="ts">
// Gráfico de gasto por mes de la vista Año: 12 columnas, cada una un botón que lleva a ese mes.
// Sin librerías. No lleva data-no-deslizar: un toque sin arrastre no cambia de pantalla
// (useDeslizar.ts) y así se puede deslizar sobre él como en el resto de Registros.
import { computed } from 'vue'
import { nombreMes, type MesDelAnio } from '../../calculos'
import { MESES } from '../../config'
import { euros, importeCorto } from '../../formato'

const ALTO_BARRA = 180 // px de la barra del mes con más gasto

const props = defineProps<{
  /** Los 12 meses del año. */
  meses: MesDelAnio[]
  anio: number
}>()
const emit = defineEmits<{
  /** Se ha tocado un mes (0-11). */
  elegir: [mes: number]
}>()

// "Marzo: 312,40 €": lo que lee un lector de pantalla, con la cifra exacta
function etiqueta(m: MesDelAnio, actual: boolean): string {
  const nombre = nombreMes(m.mes)
  const titulo = `${nombre.charAt(0).toUpperCase()}${nombre.slice(1)}`
  if (m.futuro) return `${titulo}: mes futuro`
  const valor = m.gastos === null ? 'sin datos' : euros(m.gastos)
  return `${titulo}: ${valor}${actual ? ', mes en curso' : ''}`
}

const columnas = computed(() => {
  const hoy = new Date()
  // El 0 evita un máximo negativo (y que Math.max de una lista vacía dé -Infinity)
  const maximo = Math.max(0, ...props.meses.map(m => m.gastos ?? 0))
  return props.meses.map(m => {
    const actual = props.anio === hoy.getFullYear() && m.mes === hoy.getMonth()
    return {
      mes: m.mes,
      futuro: m.futuro,
      actual,
      texto: m.futuro ? '' : m.gastos === null ? '—' : importeCorto(m.gastos),
      // null = sin barra. A 0 se ve igualmente una línea (min-height)
      alto: m.gastos === null ? null : maximo > 0 ? Math.round((Math.max(0, m.gastos) / maximo) * ALTO_BARRA) : 0,
      etiqueta: etiqueta(m, actual)
    }
  })
})
</script>

<template>
  <div class="grafico">
    <p class="titulo">Gasto por mes (€)</p>
    <div class="barras">
      <button
        v-for="c in columnas"
        :key="c.mes"
        type="button"
        class="columna"
        :class="{ actual: c.actual }"
        :disabled="c.futuro"
        :aria-label="c.etiqueta"
        :aria-current="c.actual ? 'date' : undefined"
        @click="emit('elegir', c.mes)"
      >
        <span class="valor">{{ c.texto }}</span>
        <span v-if="c.alto !== null" class="barra" :style="{ height: `${c.alto}px` }"></span>
        <span class="nombre-mes">{{ MESES[c.mes] }}</span>
      </button>
    </div>
  </div>
</template>

<style scoped src="../../estilos/registros.css"></style>

<style scoped>
/* El hueco de abajo es para que el botón flotante "Año actual" no tape las columnas */
.grafico {
  margin-top: 12px;
  padding-bottom: 56px;
}

.titulo {
  margin: 0;
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--muted);
}

/* Sobresale 8 px por cada lado: a 360 px de ancho cada mes queda en unos 26 px */
.barras {
  display: flex;
  gap: 2px;
  height: 220px;
  margin: 8px -8px 0;
}

.columna {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  align-items: center;
  gap: 4px;
  padding: 0;
  border: none;
  background: none;
}

.valor,
.nombre-mes {
  font-size: 0.62rem;
  white-space: nowrap;
}

.valor {
  line-height: 14px;
}

.nombre-mes {
  line-height: 16px;
  color: var(--muted);
}

.barra {
  flex-shrink: 0;
  width: 70%;
  min-height: 2px;
  border-radius: 4px 4px 0 0;
  background: #9fc7d2;
}

.columna.actual .barra {
  background: var(--brand);
}

.columna.actual .valor,
.columna.actual .nombre-mes {
  color: var(--brand);
  font-weight: 700;
}

.columna:disabled .nombre-mes {
  opacity: 0.4;
}
</style>
```

### 9. Sustituir `src/components/registros/SelectorVista.vue`

Contenido completo del archivo:

```vue
<script setup lang="ts">
// Selector de vista (Movimientos / Desglose / Año), con pastilla deslizante. Los botones salen de
// la lista VISTAS y la pastilla se ajusta sola a cuántos haya.
import { computed } from 'vue'
import type { Vista } from '../../composables/useResumenMes'

const VISTAS: { id: Vista; texto: string }[] = [
  { id: 'movimientos', texto: 'Movimientos' },
  { id: 'desglose', texto: 'Desglose' },
  { id: 'anio', texto: 'Año' }
]

const vista = defineModel<Vista>({ required: true }) // v-model: pestaña visible

// Posición de la pastilla (0 = la primera)
const posicion = computed(() => VISTAS.findIndex(v => v.id === vista.value))
</script>

<template>
  <div class="vistas" :style="{ '--numero': VISTAS.length, '--posicion': posicion }">
    <button
      v-for="v in VISTAS"
      :key="v.id"
      type="button"
      :class="{ on: vista === v.id }"
      :aria-pressed="vista === v.id"
      @click="vista = v.id"
    >{{ v.texto }}</button>
  </div>
</template>

<style scoped src="../../estilos/registros.css"></style>

<style scoped>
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
  width: calc((100% - 6px) / var(--numero));
  border-radius: 10px;
  background: #ffffff;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.12);
  transform: translateX(calc(var(--posicion) * 100%));
  transition: transform 0.25s ease;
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

@media (prefers-reduced-motion: reduce) {
  .vistas::before {
    transition: none;
  }
}
</style>
```

### 10. `SelectorMes.vue` y `RegistrosView.vue`

10a. En `src/components/registros/SelectorMes.vue`, cambia cinco cosas (los estilos no cambian):

Comentario de cabecera: sustituye

```ts
// Selector de mes (‹ Mes Año ›) fijo abajo, sobre la barra de pantallas, para usarlo con el
// pulgar. Incluye el botón flotante "Mes actual". No cambia el mes: avisa a RegistrosView.
```

por

```ts
// Selector de mes (‹ Mes Año ›) fijo abajo, sobre la barra de pantallas, para usarlo con el
// pulgar; en la vista Año es de año (‹ Año ›). Incluye el botón flotante "Mes actual" ("Año
// actual" en la vista Año). No cambia nada: avisa a RegistrosView.
```

Props: sustituye

```ts
  /** Si es false se muestra el botón "Mes actual". */
  enMesActual: boolean
}>()
const emit = defineEmits<{
  /** Avanzar (1) o retroceder (-1) un mes. */
  mover: [paso: number]
```

por

```ts
  /** Si es false se muestra el botón para volver a hoy. Con soloAnio se refiere al año. */
  enMesActual: boolean
  /** true en la vista Año: se muestra solo el año y las flechas son de año. */
  soloAnio: boolean
}>()
const emit = defineEmits<{
  /** Avanzar (1) o retroceder (-1) un mes, o un año si soloAnio. */
  mover: [paso: number]
```

Botón flotante: sustituye la línea

```vue
        <AppIcon name="calendar" />Mes actual
```

por

```vue
        <AppIcon name="calendar" />{{ soloAnio ? 'Año actual' : 'Mes actual' }}
```

Plantilla: sustituye las tres líneas

```vue
    <button type="button" class="icon-btn" aria-label="Mes anterior" @click="emit('mover', -1)"><AppIcon name="chevronLeft" /></button>
    <span aria-live="polite">{{ NOMBRES_MES[mes] }} {{ anio }}</span>
    <button type="button" class="icon-btn" aria-label="Mes siguiente" @click="emit('mover', 1)"><AppIcon name="chevronRight" /></button>
```

por

```vue
    <button type="button" class="icon-btn" :aria-label="soloAnio ? 'Año anterior' : 'Mes anterior'" @click="emit('mover', -1)"><AppIcon name="chevronLeft" /></button>
    <span aria-live="polite">{{ soloAnio ? anio : `${NOMBRES_MES[mes]} ${anio}` }}</span>
    <button type="button" class="icon-btn" :aria-label="soloAnio ? 'Año siguiente' : 'Mes siguiente'" @click="emit('mover', 1)"><AppIcon name="chevronRight" /></button>
```

10b. En `src/components/RegistrosView.vue`, sustituye desde la primera línea hasta la línea `</template>` que cierra la plantilla (la que va justo antes de `<style scoped src="../estilos/registros.css"></style>`) por el siguiente código. Los dos bloques `<style>` no cambian.

```vue
<script setup lang="ts">
// Pantalla "Registros": consulta (solo lectura) de los movimientos guardados. Este componente
// une las piezas: los datos vienen de composables/useRegistros.ts, los cálculos del mes de
// composables/useResumenMes.ts, los del año de composables/useResumenAnio.ts y cada bloque está
// en components/registros/. También coordina la vista (useResumenMes) con el mes mostrado
// (useRegistros), que no se conocen entre sí.
import { computed } from 'vue'
import AppIcon from './AppIcon.vue'
import AvisoFallo from './AvisoFallo.vue'
import CifrasAnio from './registros/CifrasAnio.vue'
import DesgloseGastos from './registros/DesgloseGastos.vue'
import FiltroTipos from './registros/FiltroTipos.vue'
import GraficoAnual from './registros/GraficoAnual.vue'
import LineaBalance from './registros/LineaBalance.vue'
import ListaMovimientos from './registros/ListaMovimientos.vue'
import SelectorMes from './registros/SelectorMes.vue'
import SelectorVista from './registros/SelectorVista.vue'
import TarjetasResumen from './registros/TarjetasResumen.vue'
import { useRegistros } from '../composables/useRegistros'
import { useResumenAnio } from '../composables/useResumenAnio'
import { useResumenMes } from '../composables/useResumenMes'

const props = defineProps<{
  /** true cuando esta pantalla está a la vista (siempre existe, solo se oculta). */
  activa: boolean
}>()
const emit = defineEmits<{
  /** El usuario pide ir a Ajustes porque no hay token. */
  ajustes: []
}>()

const { anio, mes, hayToken, movimientos, cargando, aviso, descargar, mover, moverAnio, verMes, enMesActual, irAMesActual, anterior, anteriorPendiente } =
  useRegistros(() => props.activa)

const { tarjetas, balance, ahorro, totalGastos, vista, seleccion, filtrarPor, filtrados, sumaFiltrada, otrasOpciones, categoriasDelMes } =
  useResumenMes(movimientos, mes, anio, anterior, anteriorPendiente)

const resumenAnio = useResumenAnio(movimientos, anio)

// Para el botón flotante: en la vista Año el mes da igual, solo cuenta el año
const enPeriodoActual = computed(() =>
  vista.value === 'anio' ? anio.value === new Date().getFullYear() : enMesActual.value
)

// Las flechas de abajo cambian de año en la vista Año y de mes en las demás
function avanzar(paso: number) {
  if (vista.value === 'anio') moverAnio(paso)
  else mover(paso)
}

// Al tocar una barra del gráfico: ese mes entero (sin filtro), en Movimientos y desde arriba
function abrirMes(numero: number) {
  verMes(numero)
  seleccion.value = []
  vista.value = 'movimientos'
  window.scrollTo(0, 0)
}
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
      <AvisoFallo v-if="aviso" :mensaje="aviso" :cargando="cargando" @reintentar="descargar" />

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

      <!-- Abajo, fijo sobre la barra de pantallas: al alcance del pulgar -->
      <SelectorMes
        :anio="anio"
        :mes="mes"
        :en-mes-actual="enPeriodoActual"
        :solo-anio="vista === 'anio'"
        @mover="avanzar"
        @mes-actual="irAMesActual"
      />
    </template>
  </main>
</template>
```

- Comprobación: el archivo sigue teniendo después sus dos bloques `<style>` sin cambios.

### 11. Actualizar knowledge

Las líneas `Verificado:` de `features.md`, `architecture.md` y `README.md` ya dicen `2026-12-22` (hoy): se dejan como están.

#### 11a. `.claude/knowledge/features.md`

En "Consultar movimientos (Registros)":

- En el punto 1, justo después de la frase "Al entrar se sitúa en el mes actual; las flechas cambian de año sin límite.", inserta: " En la vista Año el selector muestra solo el año y las flechas cambian de año (se conserva el mes)."
- En el punto 1, al final (después de "(y pide ese año si había cambiado)."), añade: " En la vista Año el botón se llama \"Año actual\" y solo aparece si el año mostrado no es el de hoy; hace lo mismo." (Las comillas en el archivo son normales, sin barra invertida.)
- En el punto 2, sustituye "2. **Tres tarjetas** del mes: Gastos, Ingresos e Invertido." por "2. **Tres tarjetas** del mes (en Movimientos y Desglose): Gastos, Ingresos e Invertido."
- Sustituye la línea "3. **Selector** Movimientos / Desglose." por "3. **Selector** Movimientos / Desglose / Año."
- Añade después del punto 5 (Desglose):

```markdown
6. **Año**: ver "Vista Año".
```

Inserta justo antes de "## Catálogo de tipos y categorías":

```markdown
### Vista Año

- En lugar de las tarjetas del mes y la línea de balance: **Gastado** en el año, **Media al mes** (de los meses con algún movimiento, hasta el actual), **Ahorrado** (ingresos − gastos; la inversión cuenta como ahorro) y **Mes más caro**.
- Gráfico con el gasto de ENE a DIC, a escala del mes con más gasto. Importes abreviados ("312", "1,5k"). El mes en curso va en el color de marca.
- Mes sin ningún movimiento: "—" y sin barra. Mes con movimientos pero sin gastos: "0 €". Meses futuros: vacíos, no se pueden tocar y no cuentan en las cifras.
- Tocar un mes abre sus Movimientos con el filtro en "Todos".
- No hace peticiones propias: usa el año ya cargado, también sin conexión.
```

#### 11b. `.claude/knowledge/architecture.md`

En la tabla "Pantalla Registros":

- Sustituye la fila de `TarjetasResumen.vue` por:
  `| [src/components/registros/TarjetasResumen.vue](../../src/components/registros/TarjetasResumen.vue) | Tarjetas del mes: Gastos, Ingresos, Invertido |`
- Sustituye la fila de `SelectorVista.vue` por:
  `| [src/components/registros/SelectorVista.vue](../../src/components/registros/SelectorVista.vue) | Movimientos / Desglose / Año (lista `VISTAS`) |`
- Sustituye la fila de `SelectorMes.vue` por:
  `| [src/components/registros/SelectorMes.vue](../../src/components/registros/SelectorMes.vue) | Selector de mes (de año en la vista Año) y botón "Mes actual" / "Año actual" |`
- Añade antes de la fila de `useRegistros.ts`:

```markdown
| [src/components/registros/CifrasAnio.vue](../../src/components/registros/CifrasAnio.vue) | Gastado, media, ahorrado y mes más caro del año |
| [src/components/registros/GraficoAnual.vue](../../src/components/registros/GraficoAnual.vue) | Gráfico de gasto por mes; cada barra abre su mes |
```

- Añade al final de esa tabla:

```markdown
| [src/composables/useResumenAnio.ts](../../src/composables/useResumenAnio.ts) | Cifras de la vista Año |
```

En la tabla "Común":

- En la fila de `formato.ts`, sustituye "`importe()` (\"1.450,00\") y `euros()` (\"1.450,00 €\")" por "`importe()` (\"1.450,00\"), `euros()` (\"1.450,00 €\") e `importeCorto()` (\"1,5k\", barras del año)". (Las comillas en el archivo son normales, sin barra invertida.)
- Sustituye la fila de `calculos.ts` por:
  `| [src/calculos.ts](../../src/calculos.ts) | Funciones puras: balance, % de ahorro, variación, recorte hasta el mismo día y resumen del año |`
- Añade debajo de la fila de `tonos.css`:
  `| [src/estilos/tarjetas-resumen.css](../../src/estilos/tarjetas-resumen.css) | Tarjetas de cifras del mes y del año (mismo tamaño) |`

En "Recetas para cambios típicos", inserta antes de "### Cambiar colores":

```markdown
### Añadir una vista a Registros
1. Añadir su identificador al tipo `Vista` ([useResumenMes.ts](../../src/composables/useResumenMes.ts)) y a la lista `VISTAS` de [SelectorVista.vue](../../src/components/registros/SelectorVista.vue); la pastilla se ajusta sola.
2. Pintarla en [RegistrosView.vue](../../src/components/RegistrosView.vue) con su propio `v-else-if`.
3. Si no es una vista del mes, revisar ahí las condiciones `vista === 'anio'` (tarjetas, flechas, selector y botón de abajo).
```

#### 11c. `.claude/knowledge/decisions.md`

Inserta justo antes del primer encabezado `## ` (queda como la entrada más reciente):

```markdown
## 2026-12-22 · Vista anual con gráfico propio
- **Decisión**: tercera vista "Año" en Registros. Las cifras del año ocupan el sitio de las tarjetas del mes, con su mismo tamaño. Gráfico de 12 columnas con botones y CSS, solo gasto, a escala del mes con más gasto. Los meses futuros no cuentan en ninguna cifra; un mes sin movimientos se distingue de uno con 0 €. Importes abreviados y sin "€" en las barras. Las flechas cambian de año conservando el mes. Al tocar una barra, el filtro vuelve a "Todos". En la vista Año el botón flotante es "Año actual" y solo depende del año. El gráfico no lleva `data-no-deslizar`.
- **Motivo**: a 360 px cada mes tiene unos 26 px; que el selector de vista no se mueva al cambiar de vista; quien viene del año quiere ver el mes entero y un filtro antiguo, invisible desde el gráfico, confunde; un toque no cambia de pantalla y así se puede seguir deslizando sobre el gráfico.
- **Descartado**: librería de gráficos; SVG; barras horizontales (no caben en 667 px de alto); ingresos como segunda serie; conservar el filtro al tocar una barra.
```

#### 11d. `.claude/requirements/mejoras-diarias.md`

En "## Lista de tareas", apartado "### 7. Vista anual", sustituye las diez líneas por:

```markdown
- [x] Decidir librería o propia: propia, con botones y CSS
- [x] Decidir si se incluyen ingresos y ahorro en la gráfica: solo gasto (el ahorro del año va en las cifras de arriba)
- [x] Añadir la tercera pestaña "Año" en el selector de vista
- [x] Adaptar el selector de mes para que en la vista Año muestre solo el año
- [x] Dibujar las 12 barras con el gasto de cada mes, con su importe
- [x] Marcar el mes en curso y distinguir meses sin datos de 0
- [x] Tocar una barra y abrir Movimientos en ese mes
- [x] Marcar `data-no-deslizar` en la gráfica si el gesto interfiere: no hace falta, un toque no cambia de pantalla
- [ ] Probar con dedo en el OnePlus 10 Pro y sin conexión
- [x] Actualizar `features.md`
```

No marques nada de otros apartados.

## Verificación final

1. Ejecuta `npm run build` en `D:\Desarrollo\excelCuentasManager\excelCuentasManager`.
   - Resultado esperado: termina sin errores de `vue-tsc` ni de Vite.
2. `git status` (solo para revisar, sin commit) debe mostrar como modificados: `src/calculos.ts`, `src/formato.ts`, `src/composables/useRegistros.ts`, `src/composables/useResumenMes.ts`, `src/components/RegistrosView.vue`, `src/components/registros/{TarjetasResumen,SelectorVista,SelectorMes}.vue`, `features.md`, `architecture.md`, `decisions.md`, `mejoras-diarias.md`; y como nuevos: `src/composables/useResumenAnio.ts`, `src/estilos/tarjetas-resumen.css`, `src/components/registros/{CifrasAnio,GraficoAnual}.vue` y este plan.

Checklist de requisitos:

| Requisito | Paso |
|---|---|
| RF7.1 tercera vista "Año" | 4, 9, 10b |
| RF7.2 / CA7.1 doce barras con importe, igual que las tarjetas | 1, 2, 8 |
| RF7.3 / CA7.2 tocar lleva a Movimientos del mes | 5, 8, 10b |
| RF7.4 / CA7.3 / CA7.4 flechas de año, mes en curso, futuros | 1, 5, 8, 10 |
| RF7.5 solo gasto | 8 |
| RF7.6 sin datos distinto de 0 | 1, 8 |
| RF7.7 / CA7.5 sin peticiones nuevas, sin conexión | 3 |
| CA7.6 tocar no cambia de pantalla | 8 (sin cambios en `useDeslizar.ts`) |
| Cifras del año | 1, 7 |
| Tarjetas, balance y filtro ocultos en Año | 10b |
| Botón "Año actual" en la vista Año | 10a, 10b |

## Comprobaciones manuales (las hace el hilo principal, no el worker)

En http://localhost:5173/excelCuentasManager/ (o la URL que muestre Vite), a 360 × 667. Usar un perfil o ventana de incógnito para no tocar los datos reales. Con un token falso el servidor rechaza la descarga, se ve la franja ámbar y se usan las copias de prueba.

Preparación, en la consola (recarga la página al terminar):

```js
const m = (mes, tipoGasto, cantidad, fila, dia = 5) => ({ mes, tipoGasto, dia, concepto: 'Prueba', cantidad, fila })
const I = 'Resumen ingresos', V = 'Resumen inversión'
localStorage.setItem('api-cuentas-token', 'prueba')
localStorage.setItem('api-cuentas-registros-2026', JSON.stringify([
  m('ENE','COMIDA',100,1), m('ENE',I,2000,2),
  m('MAR','HOGAR',300,3), m('MAR','COMIDA',12.4,4), m('MAR',I,2000,5),
  m('ABR',I,2000,6), m('MAY','VIAJES',1450,7), m('JUN','HOGAR',999.6,8),
  m('JUL','OCIO',45,9), m('SEP','HOGAR',800,10), m('OCT','COMIDA',650.5,11),
  m('NOV','COMIDA',500,12),
  m('DIC','COMIDA',200,13), m('DIC','OCIO',50,14,null), m('DIC',I,1800,15), m('DIC',V,300,16)
]))
localStorage.setItem('api-cuentas-registros-2025', JSON.stringify([m('NOV','COMIDA',70,1), m('DIC','COMIDA',100,2)]))
localStorage.setItem('api-cuentas-registros-2027', JSON.stringify([m('MAR','COMIDA',999,1)]))
location.reload()
```

1. Registros → Año. Cifras: **Gastado 5.107,50 €** (en 2026), **Media al mes 510,75 €** (de 10 meses), **Ahorrado 2.692,50 €** en verde, **Mes más caro: mayo 1.450,00 €**.
2. Barras de ENE a DIC: `100`, `—`, `312`, `0 €`, `1,5k`, `1k`, `45`, `—`, `800`, `651`, `500`, `250`. MAY es la más alta, JUN aproximadamente dos tercios, ABR una línea; FEB y AGO sin barra. DIC en color de marca.
3. Sin scroll horizontal, los importes no se pisan. Con la franja ámbar puede haber un scroll vertical pequeño; sin ella no debe haberlo.
4. Cambiar entre Movimientos, Desglose y Año: el selector no salta (misma altura, como mucho unos píxeles; más si una tarjeta del mes dice "sin datos de …" en dos líneas) y la pastilla queda bajo la opción elegida en las tres.
5. En Año no se ven las tarjetas del mes, el balance ni el filtro. Abajo pone "2026", sin mes.
6. Filtro al tocar una barra: ir a Movimientos (diciembre), elegir "Ocio" en el filtro, volver a Año y tocar MAR. Se ve Movimientos, "Marzo 2026", filtro en **"Todos"**, "3 mov.", Gastos 312,40 €, Ingresos 2.000,00 €, botón "Mes actual" visible. La pantalla sigue en Registros.
7. Volver a Año: con marzo de 2026 guardado **no** hay botón flotante (el año es el actual). Pulsar ‹: "2025", aparece el botón **"Año actual"** y no tapa las columnas. Gastado 170,00 €, Media 85,00 € (de 2 meses), Ahorrado −170,00 € en rojo (sale como "-170,00 €", "sin ingresos"), Mes más caro diciembre 100,00 €. Ningún mes en color de marca.
8. Pasar a Movimientos: "Marzo 2025", "No hay movimientos" (el mes se conserva) y el botón dice "Mes actual". Volver a Año: dice "Año actual".
9. Pulsar "Año actual": vuelve a 2026 sin salir de la vista Año y el botón desaparece. Al pasar a Movimientos se ve "Diciembre 2026", sin botón. Volver a Año.
10. Pulsar › hasta 2027: doce columnas vacías, atenuadas y que no responden al toque; Gastado 0,00 €, Media "—" (sin datos), Ahorrado 0,00 € sin color (sin ingresos), Mes más caro "—". Los 999 € de marzo no cuentan. Botón "Año actual" visible.
11. Pulsar › hasta 2028 (sin copia): tarjetas con "—", "No hay datos de 2028"; las flechas y "Año actual" permiten volver.
12. En Año, clic o toque sobre una columna: no cambia de pantalla. Arrastrar claramente hacia la derecha sobre el gráfico: va a Nuevo (esperado). Volver a Registros: sigue en Año, en 2026.
13. Teclado: con Tab se llega a cada columna (se ve el foco) e Intro abre el mes. El `aria-label` de marzo es "Marzo: 312,40 €" y el de diciembre "Diciembre: 250,00 €, mes en curso".
14. En las vistas Movimientos y Desglose, las tarjetas del mes se ven igual que antes y filtran al tocarlas.
15. Al acabar: `localStorage.clear()` en la ventana de prueba (NUNCA en el navegador con el token real).

Pendiente para el usuario: probar con dedo en el OnePlus 10 Pro y sin conexión.

## Riesgos

- **Toque impreciso**: las columnas miden unos 26 px de ancho (12 meses a 360 px no dan para más). Si en el móvil se abre el mes vecino con frecuencia, habría que repensar el gráfico. Se detecta en la prueba con dedo.
- **Deslizamiento sin querer sobre el gráfico**: un toque muy arrastrado puede contar como gesto. Si molesta, basta con añadir `data-no-deslizar` al `div.grafico`.
- **Importes muy grandes** (100.000 € o más) pueden partir la cifra de una tarjeta en dos líneas. No se rompe nada.
- **Hoja con gastos apuntados en meses futuros** (p. ej. mensualidades por adelantado): no salen en la vista Año, pero sí en Movimientos al navegar a esos meses. Es lo que piden los requisitos.
- **Enero**: si el mes guardado es enero, cambiar de año en la vista Año puede lanzar en segundo plano la petición del año anterior que ya existe para la comparación. Es el comportamiento actual de `irA`, como mucho una por año en cada entrada.
