# Plan: Balance del mes, % de ahorro y comparación con el mes anterior

Requisitos: .claude/requirements/mejoras-diarias.md (SOLO las mejoras 2 y 3)

## Solución elegida

- Las cuentas (balance, % de ahorro, variación, recorte hasta el mismo día) van en funciones puras en un módulo nuevo, `src/calculos.ts`.
- `useResumenMes.ts` las aplica al mes mostrado y entrega a los componentes los textos ya preparados.
- `useRegistros.ts` consigue los datos del año anterior cuando se muestra enero (memoria de sesión, copia, petición en segundo plano).
- Un componente nuevo, `LineaBalance.vue`, pinta la línea de balance. Las tarjetas y el desglose ganan una línea y un chip.

Reglas cerradas que implementa este plan:

| Caso | Resultado |
|---|---|
| Balance | ingresos − gastos − inversión, del mes completo |
| % de ahorro | (ingresos − gastos) / ingresos, entero. Ingresos <= 0: "sin ingresos este mes" |
| Mes en curso | del día 1 al de hoy en los dos meses |
| Mes cerrado | mes completo contra mes completo |
| Mes futuro | sin comparación (no está ni en curso ni cerrado; daría "▼ 100 %") |
| Movimiento sin día | cuenta SIEMPRE, en los dos meses |
| Mes anterior a 0 o sin datos | tarjeta: "sin datos de noviembre" (en enero, "sin datos de diciembre 2025") |
| Desglose: categoría sin gasto el mes anterior | chip "nuevo" |
| Desglose: mes anterior sin ningún gasto | sin chips (ya lo dice la tarjeta) |
| Variación que redondea a 0 | "= 0 %" en gris |

Por qué los movimientos sin día cuentan siempre: son apuntes que ya están escritos en la hoja y forman parte del total de la tarjeta. Contarlos en los dos meses mantiene la comparación equilibrada. Descartado: excluirlos (la comparación ignoraría dinero que la tarjeta sí muestra).

Alternativas descartadas:
- Calcular dentro de los componentes: mezcla la lógica con la pintura y va contra la arquitectura actual.
- Un composable aparte para el año anterior: duplicaría la memoria de sesión que ya tiene `useRegistros.ts`.
- Pedir solo `mes=DIC` del año anterior: la copia de ese año quedaría incompleta.

## Contratos que no se pueden romper

- La petición `records` se hace con la función existente `descargarRegistros`, siempre sin `mes`. No se crea ninguna petición nueva ni se cambian parámetros.
- No se toca el `POST` ni su payload.
- Valores de `mes`: `ENE`…`DIC`, de la constante `MESES` de `src/config.ts`.
- Claves de `localStorage` sin cambios: `api-cuentas-token`, `api-cuentas-catalogo`, `api-cuentas-registros-<anio>`.
- El `value` del filtro de cada tarjeta no cambia. Las tarjetas siguen siendo botones.

## No tocar

- `src/config.ts`, `src/catalogo.ts`, `src/categorias.ts`.
- `src/components/MainForm.vue`, `src/components/nuevo/*`, `src/App.vue`, `src/main.ts`, `vite.config.ts`.
- `FiltroTipos.vue`, `PanelFiltro.vue`, `ListaMovimientos.vue`, `SelectorMes.vue`, `SelectorVista.vue`.
- `.claude/knowledge/contracts.md` (no hay cambio de contrato).
- Nada de las mejoras 1, 4, 5, 6 y 7.
- No hacer commit, no cambiar de rama, no ejecutar `npm run deploy`.
- No parar ni arrancar el servidor de desarrollo (ya corre en el puerto 5173).

## Pasos

Entre los pasos 1 y 7 el proyecto puede no compilar. No ejecutes `npm run build` hasta la verificación final. Las rutas son relativas a `D:\Desarrollo\excelCuentasManager\excelCuentasManager`.

### 1. Crear `src/calculos.ts`

Contenido completo:

```ts
// Cuentas de la pantalla Registros: balance, % de ahorro y comparación con el mes anterior.
// Son funciones puras: no leen estado, ni la red, ni localStorage.
import type { Clase } from './categorias'

/** Color de una comparación: verde (bueno), rojo (malo) o gris (neutro). */
export type Tono = 'bueno' | 'malo' | 'neutro'

/** Texto de una comparación con el mes anterior y su color. */
export interface Comparacion {
  texto: string
  tono: Tono
}

const NOMBRES_MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']

/**
 * Nombre de un mes en minúscula.
 * @param mes 0-11
 */
export function nombreMes(mes: number): string {
  return NOMBRES_MES[mes] ?? ''
}

/** Balance = ingresos − gastos − inversión. Se resta en céntimos para no arrastrar decimales. */
export function calcularBalance(ingresos: number, gastos: number, inversion: number): number {
  return (Math.round(ingresos * 100) - Math.round(gastos * 100) - Math.round(inversion * 100)) / 100
}

/**
 * % de ahorro = (ingresos − gastos) / ingresos. La inversión no resta: cuenta como ahorro.
 * @returns el porcentaje entero (negativo si se gasta más de lo que entra), o null sin ingresos
 */
export function porcentajeAhorro(ingresos: number, gastos: number): number | null {
  if (ingresos <= 0) return null
  return Math.round(((ingresos - gastos) / ingresos) * 100)
}

/**
 * Hasta qué día se compara el mes mostrado con el anterior. El mes en curso está a medias, así
 * que se compara solo hasta hoy; uno cerrado, entero.
 * @param mes 0-11
 * @returns el día de hoy (mes en curso), Infinity (mes cerrado) o null (mes futuro: no se compara)
 */
export function diaDeCorte(anio: number, mes: number, hoy: Date): number | null {
  const mesesDeDistancia = (anio - hoy.getFullYear()) * 12 + mes - hoy.getMonth()
  if (mesesDeDistancia > 0) return null
  return mesesDeDistancia === 0 ? hoy.getDate() : Infinity
}

/**
 * Movimientos hasta un día del mes, incluido. Los que no tienen día cuentan siempre: ya están
 * apuntados y forman parte del total del mes.
 */
export function hastaDia<T extends { dia: number | null }>(lista: T[], corte: number): T[] {
  return lista.filter(m => m.dia === null || m.dia <= corte)
}

/**
 * Variación de un total frente al del mes anterior. En gastos subir es malo; en ingresos, bueno;
 * la inversión es neutra.
 * @returns p. ej. { texto: '▼ 13 %', tono: 'bueno' }, o null si el anterior es 0 o menos
 */
export function variacion(actual: number, anterior: number, clase: Clase): Comparacion | null {
  if (anterior <= 0) return null
  const porcentaje = Math.round(((actual - anterior) / anterior) * 100)
  if (porcentaje === 0) return { texto: '= 0 %', tono: 'neutro' }
  const sube = porcentaje > 0
  const texto = `${sube ? '▲' : '▼'} ${Math.abs(porcentaje)} %`
  if (clase === 'inversion') return { texto, tono: 'neutro' }
  // Es bueno que suban los ingresos y que bajen los gastos
  return { texto, tono: sube === (clase === 'ingreso') ? 'bueno' : 'malo' }
}
```

- Comprobación: el archivo existe y exporta `Tono`, `Comparacion`, `nombreMes`, `calcularBalance`, `porcentajeAhorro`, `diaDeCorte`, `hastaDia`, `variacion`.

### 2. `src/registros.ts`: añadir la comparación a la categoría

2a. Sustituir

```ts
import { esObjeto, type FalloCatalogo } from './catalogo'
```

por

```ts
import type { Comparacion } from './calculos'
import { esObjeto, type FalloCatalogo } from './catalogo'
```

2b. Sustituir

```ts
  total: number
  numero: number
}
```

por

```ts
  total: number
  numero: number
  /** Frente al mes anterior; null si no hay con qué comparar. */
  comparacion: Comparacion | null
}
```

- Comprobación: `ResumenCategoria` tiene 6 campos.

### 3. `src/composables/useRegistros.ts`: datos del año anterior en enero

3a. Sustituir

```ts
/**
 * Mes mostrado y datos de su año. Cada vez que se entra en la pantalla se vuelve al mes actual y
 * se pide el año de nuevo (así se ve lo editado a mano en la hoja). Cambiar de mes dentro del
 * mismo año no hace peticiones.
```

por

```ts
/**
 * Mes mostrado y datos de su año. Cada vez que se entra en la pantalla se vuelve al mes actual y
 * se pide el año de nuevo (así se ve lo editado a mano en la hoja). Cambiar de mes dentro del
 * mismo año no hace peticiones, salvo al mostrar enero: puede pedirse el año anterior para
 * comparar con su diciembre.
```

3b. Sustituir

```ts
 * `cargando`, `aviso` (texto o null), `descargar`, `mover(paso)`, `enMesActual`, `irAMesActual`
 */
```

por

```ts
 * `cargando`, `aviso` (texto o null), `descargar`, `mover(paso)`, `enMesActual`, `irAMesActual`,
 * `anterior` (movimientos del año anterior, solo válido en enero; null = no hay) y
 * `anteriorPendiente` (true mientras se está pidiendo)
 */
```

3c. Sustituir

```ts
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
```

por

```ts
  // ---- Año anterior: solo para comparar enero con diciembre ----
  const anterior = shallowRef<Movimiento[] | null>(null)
  const anteriorPendiente = ref(false)
  const yaPedidos = new Set<number>() // años pedidos así en esta entrada a la pantalla
  const enCamino = new Set<number>() // años cuya petición no ha respondido todavía

  // Si se muestra enero: lo de la sesión; si no, la copia guardada y además se pide
  function prepararAnterior() {
    if (mes.value !== 0) return
    const previo = anio.value - 1
    const enMemoria = memoria.get(previo)
    anterior.value = enMemoria ?? leerRegistrosGuardados(previo)
    if (!enMemoria) pedirAnterior(previo)
    anteriorPendiente.value = enCamino.has(previo)
  }

  // En segundo plano y sin aviso si falla: sin datos, simplemente no hay comparación
  async function pedirAnterior(previo: number) {
    const token = localStorage.getItem(CLAVE_TOKEN) ?? ''
    if (!token || yaPedidos.has(previo) || enCamino.has(previo)) return
    yaPedidos.add(previo)
    enCamino.add(previo)

    const resultado = await descargarRegistros(ENDPOINT, token, previo)
    enCamino.delete(previo)
    if (resultado.ok) memoria.set(previo, resultado.movimientos)
    // Ya se muestra otro año: pintar esta respuesta compararía con un año equivocado
    if (previo !== anio.value - 1) return

    anteriorPendiente.value = false
    if (resultado.ok) anterior.value = resultado.movimientos
  }

  // Cambia el mes mostrado; devuelve true si además cambia el año
  function irA(nuevoAnio: number, nuevoMes: number): boolean {
    mes.value = nuevoMes
    const cambiaAnio = nuevoAnio !== anio.value
    if (cambiaAnio) {
      anio.value = nuevoAnio
      peticion++ // se descarta la respuesta pendiente del año anterior
      cargando.value = false
      fallo.value = null
      movimientos.value = memoria.get(nuevoAnio) ?? leerRegistrosGuardados(nuevoAnio)
    }
    prepararAnterior()
    return cambiaAnio
  }
```

3d. Sustituir

```ts
    if (!esActiva) return
    const hoy = new Date()
```

por

```ts
    if (!esActiva) return
    yaPedidos.clear() // en cada entrada se puede volver a pedir el año anterior
    const hoy = new Date()
```

3e. Sustituir

```ts
  return { anio, mes, hayToken, movimientos, cargando, aviso, descargar, mover, enMesActual, irAMesActual }
```

por

```ts
  return { anio, mes, hayToken, movimientos, cargando, aviso, descargar, mover, enMesActual, irAMesActual, anterior, anteriorPendiente }
```

- Comprobación: `prepararAnterior()` se llama una sola vez, al final de `irA`. `irA` ya no tiene `return false`.

### 4. `src/composables/useResumenMes.ts`: sustituir TODO el contenido

```ts
// Cálculos de la pantalla Registros sobre el mes mostrado: totales, balance, comparación con el
// mes anterior, filtro y desglose. No pide nada a la red: trabaja con los movimientos ya cargados.
import { computed, ref, type Ref } from 'vue'
import { calcularBalance, diaDeCorte, hastaDia, nombreMes, porcentajeAhorro, variacion, type Comparacion } from '../calculos'
import { catalogoActual } from '../catalogo'
import { FILTRO_GASTOS, infoTipo, type Clase } from '../categorias'
import { MESES } from '../config'
import { sumar, type Movimiento, type MovimientoVista, type ResumenCategoria } from '../registros'

/** Pestaña visible bajo las tarjetas. */
export type Vista = 'movimientos' | 'desglose'

/**
 * Resumen, filtro y desglose del mes. La vista y el filtro se mantienen al cambiar de mes.
 * El filtro no altera las tarjetas, el balance ni las comparaciones.
 * @param movimientos movimientos del año, o null si no hay datos
 * @param mes mes mostrado (0-11)
 * @param anio año mostrado
 * @param anterior movimientos del año anterior (solo se usa en enero), o null si no hay
 * @param anteriorPendiente true mientras se está pidiendo el año anterior
 * @returns `tarjetas`, `balance`, `ahorro` (% o null sin ingresos), `totalGastos`, `vista`,
 * `seleccion` (vacía = "Todos"), `filtrarPor(value)`, `filtrados`, `sumaFiltrada`,
 * `otrasOpciones` y `categoriasDelMes`
 */
export function useResumenMes(
  movimientos: Ref<Movimiento[] | null>,
  mes: Ref<number>,
  anio: Ref<number>,
  anterior: Ref<Movimiento[] | null>,
  anteriorPendiente: Ref<boolean>
) {
  // Los movimientos de un mes (0-11), listos para pintar
  const delMesDe = (lista: Movimiento[] | null, numero: number): MovimientoVista[] =>
    (lista ?? [])
      .filter(m => m.mes === MESES[numero])
      .map(m => ({ ...m, ...infoTipo(m.tipoGasto, catalogoActual.value), clave: `${m.mes}-${m.tipoGasto}-${m.fila}` }))

  const delMes = computed(() => delMesDe(movimientos.value, mes.value))

  const sumaDeClase = (lista: MovimientoVista[], clase: Clase) => sumar(lista.filter(m => m.clase === clase))
  const totalDe = (clase: Clase) => sumaDeClase(delMes.value, clase)
  const totalGastos = computed(() => totalDe('gasto'))

  const balance = computed(() => calcularBalance(totalDe('ingreso'), totalGastos.value, totalDe('inversion')))
  const ahorro = computed(() => porcentajeAhorro(totalDe('ingreso'), totalGastos.value))

  // ---- Comparación con el mes anterior ----
  // Los dos meses, recortados al mismo día. null = no se muestra nada (mes futuro, o enero
  // esperando la primera respuesta del año anterior)
  const periodos = computed(() => {
    const corte = diaDeCorte(anio.value, mes.value, new Date())
    if (corte === null) return null
    const esEnero = mes.value === 0
    // Enero se compara con diciembre, que está en los datos del año anterior
    const origen = esEnero ? anterior.value : movimientos.value
    if (esEnero && origen === null && anteriorPendiente.value) return null
    return {
      actual: hastaDia(delMes.value, corte),
      previo: hastaDia(delMesDe(origen, (mes.value + 11) % 12), corte)
    }
  })

  function compararTarjeta(clase: Clase): Comparacion | null {
    const p = periodos.value
    if (!p) return null
    const mesPrevio = nombreMes((mes.value + 11) % 12)
    const cambio = variacion(sumaDeClase(p.actual, clase), sumaDeClase(p.previo, clase), clase)
    if (!cambio) {
      const cual = mes.value === 0 ? `${mesPrevio} ${anio.value - 1}` : mesPrevio
      return { texto: `sin datos de ${cual}`, tono: 'neutro' }
    }
    return { texto: `${cambio.texto} vs ${mesPrevio.slice(0, 3)}`, tono: cambio.tono }
  }

  function compararCategoria(value: string): Comparacion | null {
    const p = periodos.value
    // Sin ningún gasto el mes anterior no hay chips: ya lo dice la tarjeta
    if (!p || sumaDeClase(p.previo, 'gasto') <= 0) return null
    const total = (lista: MovimientoVista[]) => sumar(lista.filter(m => m.tipoGasto === value))
    return variacion(total(p.actual), total(p.previo), 'gasto') ?? { texto: 'nuevo', tono: 'neutro' }
  }

  // "filtro" es lo que se marca en el filtro al tocar la tarjeta
  const tarjetas = computed(() => [
    { label: 'Gastos', filtro: FILTRO_GASTOS, total: totalGastos.value, comparacion: compararTarjeta('gasto') },
    { label: 'Ingresos', filtro: catalogoActual.value.ingreso, total: totalDe('ingreso'), comparacion: compararTarjeta('ingreso') },
    { label: 'Invertido', filtro: catalogoActual.value.inversion, total: totalDe('inversion'), comparacion: compararTarjeta('inversion') }
  ])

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

  // Solo hay suma si el filtro es de un único tipo; con "Todos" o mezcla, null (sumar gastos con
  // ingresos daría una cifra sin sentido)
  const sumaFiltrada = computed(() => {
    const clases = new Set(
      seleccion.value.map(v => v === FILTRO_GASTOS ? 'gasto' : infoTipo(v, catalogoActual.value).clase)
    )
    return clases.size === 1 ? sumar(filtrados.value) : null
  })

  // Ingresos e inversión para el filtro, solo si hay alguno en el mes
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
        return [{ value, label: primero.label, icon: primero.icon, total: sumar(lista), numero: lista.length, comparacion: compararCategoria(value) }]
      })
      .sort((a, b) => posicion(a.value) - posicion(b.value))
  })

  return { tarjetas, balance, ahorro, totalGastos, vista, seleccion, filtrarPor, filtrados, sumaFiltrada, otrasOpciones, categoriasDelMes }
}
```

- Comprobación: la función recibe 5 parámetros y devuelve también `balance` y `ahorro`.

### 5. Estilos y componentes

5a. Crear `src/estilos/tonos.css`:

```css
/* Colores de las cifras de Registros (balance y comparaciones). Se carga con <style scoped src>. */
.bueno {
  color: #2e7d32;
}

.malo {
  color: #c62828;
}

.neutro {
  color: var(--muted);
}
```

5b. Crear `src/components/registros/LineaBalance.vue`:

```vue
<script setup lang="ts">
// Línea bajo las tarjetas con el balance del mes y el % de ahorro. Solo informa: no se toca.
import { computed } from 'vue'
import { euros } from '../../registros'

const props = defineProps<{
  /** Ingresos − gastos − inversión del mes. */
  balance: number
  /** % de ahorro, o null si no hay ingresos. */
  ahorro: number | null
}>()

// euros() ya pone el signo menos; aquí se añade el más
const balanceConSigno = computed(() => (props.balance > 0 ? `+${euros(props.balance)}` : euros(props.balance)))
</script>

<template>
  <p class="balance">
    <span>Balance <span :class="balance < 0 ? 'malo' : 'bueno'">{{ balanceConSigno }}</span></span>
    <span v-if="ahorro === null">sin ingresos este mes</span>
    <span v-else>Ahorras el <span :class="ahorro < 0 ? 'malo' : 'bueno'">{{ ahorro }} %</span></span>
  </p>
</template>

<style scoped src="../../estilos/tonos.css"></style>

<style scoped>
.balance {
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

5c. `src/components/registros/TarjetasResumen.vue`:

Sustituir

```ts
// Las tres tarjetas del mes (Gastos, Ingresos, Invertido). Al tocar una se filtra la lista.
import { euros } from '../../registros'
```

por

```ts
// Las tres tarjetas del mes (Gastos, Ingresos, Invertido), con su comparación con el mes
// anterior. Al tocar una se filtra la lista.
import type { Comparacion } from '../../calculos'
import { euros } from '../../registros'
```

Sustituir

```ts
  tarjetas: { label: string; filtro: string; total: number }[]
```

por

```ts
  tarjetas: { label: string; filtro: string; total: number; comparacion: Comparacion | null }[]
```

Sustituir

```html
      <span class="tarjeta-total">{{ sinDatos ? '—' : euros(t.total) }}</span>
```

por

```html
      <span class="tarjeta-total">{{ sinDatos ? '—' : euros(t.total) }}</span>
      <span v-if="!sinDatos && t.comparacion" class="tarjeta-cambio" :class="t.comparacion.tono">{{ t.comparacion.texto }}</span>
```

Sustituir

```html
<style scoped src="../../estilos/registros.css"></style>
```

por

```html
<style scoped src="../../estilos/registros.css"></style>

<style scoped src="../../estilos/tonos.css"></style>
```

Sustituir

```css
  overflow-wrap: anywhere;
}
</style>
```

por

```css
  overflow-wrap: anywhere;
}

/* "sin datos de …" puede ocupar dos líneas */
.tarjeta-cambio {
  font-size: 0.65rem;
  line-height: 1.25;
  text-align: center;
}
</style>
```

5d. `src/components/registros/DesgloseGastos.vue`:

Sustituir

```ts
// Desglose de gastos del mes por categoría, de mayor a menor, con porcentaje y barra.
```

por

```ts
// Desglose de gastos del mes por categoría, de mayor a menor, con porcentaje, barra y un chip
// con la variación frente al mes anterior.
```

Sustituir

```html
        <span class="nombre">{{ f.label }}</span>
```

por

```html
        <span class="nombre">{{ f.label }}</span>
        <span v-if="f.comparacion" class="chip" :class="f.comparacion.tono">{{ f.comparacion.texto }}</span>
```

Sustituir

```html
<style scoped>
.desglose {
```

por

```html
<style scoped src="../../estilos/tonos.css"></style>

<style scoped>
.chip {
  flex-shrink: 0;
  padding: 0 6px;
  border-radius: 8px;
  background: #f0f2f5;
  font-size: 0.7rem;
  line-height: 16px;
  white-space: nowrap;
}

.chip.bueno {
  background: #e8f5e9;
}

.chip.malo {
  background: #fdecea;
}

.desglose {
```

- Comprobación: existen `tonos.css` y `LineaBalance.vue`; los dos componentes modificados cargan `tonos.css`.

### 6. `src/components/RegistrosView.vue`: unir las piezas

6a. Sustituir

```ts
import ListaMovimientos from './registros/ListaMovimientos.vue'
```

por

```ts
import LineaBalance from './registros/LineaBalance.vue'
import ListaMovimientos from './registros/ListaMovimientos.vue'
```

6b. Sustituir

```ts
const { anio, mes, hayToken, movimientos, cargando, aviso, descargar, mover, enMesActual, irAMesActual } =
  useRegistros(() => props.activa)

const { tarjetas, totalGastos, vista, seleccion, filtrarPor, filtrados, sumaFiltrada, otrasOpciones, categoriasDelMes } =
  useResumenMes(movimientos, mes)
```

por

```ts
const { anio, mes, hayToken, movimientos, cargando, aviso, descargar, mover, enMesActual, irAMesActual, anterior, anteriorPendiente } =
  useRegistros(() => props.activa)

const { tarjetas, balance, ahorro, totalGastos, vista, seleccion, filtrarPor, filtrados, sumaFiltrada, otrasOpciones, categoriasDelMes } =
  useResumenMes(movimientos, mes, anio, anterior, anteriorPendiente)
```

6c. Sustituir

```html
      <TarjetasResumen :tarjetas="tarjetas" :sin-datos="movimientos === null" @elegir="filtrarPor" />
```

por

```html
      <TarjetasResumen :tarjetas="tarjetas" :sin-datos="movimientos === null" @elegir="filtrarPor" />

      <LineaBalance v-if="movimientos !== null" :balance="balance" :ahorro="ahorro" />
```

- Comprobación: `LineaBalance` queda entre `TarjetasResumen` y `SelectorVista`, fuera de cualquier bloque por vista.

### 7. Actualizar knowledge

7a. `.claude/knowledge/features.md`, sección "Consultar movimientos (Registros)".

Sustituir la línea que empieza por `2. **Tres tarjetas** del mes` por:

```markdown
2. **Tres tarjetas** del mes: Gastos, Ingresos e Invertido. Al tocar una, se ve su lista filtrada. Bajo cada importe, la comparación con el mes anterior (ver "Comparación con el mes anterior").
   - Debajo, **una línea de balance** (no se toca), visible en Movimientos y Desglose: "Balance +380,00 €" (ingresos − gastos − inversión) y "Ahorras el 38 %" ((ingresos − gastos) / ingresos: la inversión cuenta como ahorro). Sin ingresos: "sin ingresos este mes". Cifras en verde, o en rojo si son negativas. El filtro no la cambia.
```

Sustituir `con importe, porcentaje y barra.` por `con importe, porcentaje, barra y un chip con la variación frente al mes anterior.`

Sustituir `Datos: se pide el año entero; cambiar de mes dentro del año no hace peticiones.` por `Datos: se pide el año entero; cambiar de mes dentro del año no hace peticiones (salvo al mostrar enero, ver abajo).`

Justo antes de la línea `## Catálogo de tipos y categorías`, insertar:

```markdown
### Comparación con el mes anterior

- En las tarjetas, p. ej. "▼ 13 % vs nov"; en cada fila del desglose, un chip "▼ 13 %". En gastos subir es rojo y bajar verde; en ingresos al revés; inversión en gris. Sin cambio: "= 0 %".
- **Mes en curso**: se compara del día 1 a hoy en los dos meses. **Meses cerrados**: mes completo. **Meses futuros**: no se compara. Los movimientos sin día cuentan siempre, en los dos meses.
- Si el mes anterior suma 0 o no hay datos, la tarjeta dice "sin datos de noviembre". En el desglose, una categoría sin gasto el mes anterior dice "nuevo"; si el mes anterior no tiene ningún gasto, no hay chips.
- **Enero** compara con diciembre del año anterior: lo descargado en la sesión; si no, la copia guardada, que además se refresca; si no hay nada, se pide ese año entero en segundo plano (como mucho una vez por año en cada entrada a la pantalla). Si falla o la pestaña no existe, "sin datos de diciembre 2025" y sin aviso.

```

7b. `.claude/knowledge/decisions.md`: insertar justo encima de la línea `## 2026-12-22 · Código repartido en componentes, composables y estilos compartidos`:

```markdown
## 2026-12-22 · Balance, % de ahorro y comparación con el mes anterior
- **Decisión**: una línea de texto bajo las tarjetas con el balance y el % de ahorro, contando la inversión como ahorro. Comparación en tarjetas y desglose; el mes en curso se compara hasta el mismo día, los cerrados enteros y los futuros no se comparan. Los movimientos sin día cuentan siempre. Enero pide el año anterior entero si hace falta.
- **Motivo**: comparar un mes a medias con uno entero daría bajadas sin sentido; los movimientos sin día ya forman parte del total del mes; pedir el año entero deja su copia completa.
- **Descartado**: bloque destacado, cuarta tarjeta, meter el % en la tarjeta de Ingresos o una barra en Desglose; excluir los movimientos sin día; pedir solo diciembre.

```

7c. `.claude/knowledge/architecture.md`:

En la tabla "Pantalla Registros":
- Debajo de la fila de `TarjetasResumen.vue`, añadir: `| [src/components/registros/LineaBalance.vue](../../src/components/registros/LineaBalance.vue) | Línea de balance y % de ahorro |`
- Sustituir `| Mes mostrado y descarga del año |` por `| Mes mostrado, descarga del año y del año anterior (para enero) |`
- Sustituir `| Totales, filtro y desglose |` por `| Totales, balance, comparación, filtro y desglose |`

En la tabla "Común", debajo de la fila de `src/registros.ts`, añadir:

```markdown
| [src/calculos.ts](../../src/calculos.ts) | Funciones puras: balance, % de ahorro, variación y recorte hasta el mismo día |
| [src/estilos/tonos.css](../../src/estilos/tonos.css) | Verde, rojo y gris de las cifras de Registros |
```

7d. Las líneas `Verificado:` de `features.md`, `architecture.md` y `README.md` deben quedar en `Verificado: ` seguido de la fecha del día (hoy, 2026-12-22, ya la tienen: no hay que cambiarlas).

7e. `.claude/requirements/mejoras-diarias.md`, sección "Lista de tareas": cambiar `- [ ]` por `- [x]` SOLO en estas líneas (identificadas por su comienzo):
- En "2. Balance y % de ahorro": "Decidir qué se muestra sin ingresos", "Añadir el cálculo del balance y del %", "Actualizar `features.md` (Registros) y `decisions.md`".
- En "3. Comparación con el mes anterior": "Decidir cómo comparar el mes en curso", "Decidir qué se muestra sin datos del mes anterior", "Calcular la variación", "Mostrarla en las tres tarjetas", "Mostrarla en las filas del desglose", "Actualizar `features.md` y `decisions.md`".

Las líneas "Probar…" y "Comprobar en 667 px" se quedan sin marcar.

## Verificación final

1. En `D:\Desarrollo\excelCuentasManager\excelCuentasManager`, ejecutar `npm run build`. Esperado: termina sin errores de tipos ni de Vite.
2. Ejecutar `git status`. Esperado, además de lo que ya hubiera sin commitear:
   - Modificados: `src/registros.ts`, `src/composables/useRegistros.ts`, `src/composables/useResumenMes.ts`, `src/components/RegistrosView.vue`, `src/components/registros/TarjetasResumen.vue`, `src/components/registros/DesgloseGastos.vue`, `.claude/knowledge/features.md`, `decisions.md`, `architecture.md`.
   - Nuevos: `src/calculos.ts`, `src/estilos/tonos.css`, `src/components/registros/LineaBalance.vue`.
3. Checklist:

| Requisito | Paso |
|---|---|
| RF2.1, RF2.2, RF2.3, RF2.4 | 1, 4, 5b |
| RF2.5, RF2.6 | 4 |
| RF2.7 | 5b, 6c |
| RF3.1, RF3.3, RF3.4 | 1, 4, 5c |
| RF3.2 | 2, 4, 5d |
| RF3.5 (enero) | 3, 4 |
| RF3.6 | 4 |
| Mes en curso hasta el mismo día | 1, 4 |

## Comprobaciones manuales (NO las hace el worker)

Con datos falsos, sin tocar la hoja real. Las cifras esperadas suponen que hoy es diciembre de 2026.

### Preparación

1. Abrir `http://localhost:5173/excelCuentasManager/`. Si no hay token guardado, en la consola: `localStorage.setItem('api-cuentas-token', 'prueba')`.
2. Recargar y, **sin entrar todavía en Registros**, pegar en la consola:

```js
const hoy = new Date().getDate()
let fila = 0
const m = (mes, tipoGasto, dia, cantidad) => ({ mes, tipoGasto, dia, concepto: 'prueba', cantidad, fila: ++fila })
const ING = 'Resumen ingresos', INV = 'Resumen inversión'
window.datos = {
  2025: [m('DIC', ING, 1, 1000), m('DIC', 'COMIDA', 1, 200)],
  2026: [
    m('ENE', ING, 10, 1000), m('ENE', 'COMIDA', 10, 300),
    m('JUN', ING, 1, 2000), m('JUN', 'COMIDA', 1, 1200), m('JUN', INV, 1, 300),
    m('AGO', ING, 1, 2000), m('AGO', 'COMIDA', 1, 2500),
    m('OCT', 'TRANSPORTE', 28, 2000),
    m('NOV', ING, 1, 2000), m('NOV', 'COMIDA', 1, 400), m('NOV', 'OCIO', 1, 600), m('NOV', INV, 1, 300),
    m('NOV', 'COMIDA', hoy + 1, 500),
    m('DIC', ING, 1, 1800), m('DIC', 'COMIDA', 1, 500), m('DIC', 'ROPA', 1, 620), m('DIC', INV, 1, 300)
  ],
  2027: [m('ENE', 'COMIDA', 1, 50)]
}
window.retraso = 0
window.sinRed = false
const real = window.fetch
window.fetch = async (url, opciones) => {
  const u = new URL(String(url), location.href)
  if (u.hostname !== 'script.google.com') return real(url, opciones)
  // Todo lo que no sea "records" se corta, incluido guardar: la hoja real no se toca
  if (u.searchParams.get('endpoint') !== 'records') throw new TypeError('bloqueado en pruebas')
  const anio = Number(u.searchParams.get('anio'))
  console.log('records', anio)
  if (anio === 2025) await new Promise(r => setTimeout(r, window.retraso))
  if (anio === 2025 && window.sinRed) throw new TypeError('sin red')
  const records = window.datos[anio]
  return new Response(JSON.stringify(records ? { ok: true, data: { anio, records } } : { ok: false, message: 'No existe la pestaña' }))
}
```

Cada recarga borra este código: hay que volver a pegarlo. Las copias de `localStorage` sí se conservan.

Nota sobre el formato: `es-ES` no pone punto de millar en cifras de cuatro dígitos ("2000,00 €"), igual que el resto de la app.

### Mes en curso, cerrados y balance

| Mes | Tarjetas (Gastos / Ingresos / Invertido) | Línea de balance |
|---|---|---|
| DIC 2026 | "▲ 12 % vs nov" rojo / "▼ 10 % vs nov" rojo / "= 0 % vs nov" gris | "+380,00 €" y "38 %" |
| NOV 2026 | "▼ 25 % vs oct" verde / "sin datos de octubre" / "sin datos de octubre" | "+200,00 €" y "25 %" |
| OCT 2026 | "sin datos de septiembre" en las tres | "-2000,00 €" rojo, "sin ingresos este mes" |
| SEP 2026 (vacío) | "▼ 100 % vs ago" verde / "▼ 100 % vs ago" rojo / "sin datos de agosto" | "0,00 €", "sin ingresos este mes" |
| AGO 2026 (gastos > ingresos) | — | "-500,00 €" rojo, "-25 %" rojo |
| JUN 2026 | — | "+500,00 €" y "40 %" |

- Desglose de DIC: Ropa con chip "nuevo" gris; Comida con "▲ 25 %" rojo.
- Desglose de NOV: chips "nuevo" en Comida y Ocio.
- Desglose de OCT: sin chips.
- En DIC, tocar la tarjeta Ingresos y cambiar el filtro: ni la línea de balance ni las comparaciones cambian.
- Sin día: en DIC ejecutar `datos[2026].push({ mes: 'NOV', tipoGasto: 'COMIDA', dia: null, concepto: 'sin día', cantidad: 120, fila: 999 })` y pulsar actualizar. Gastos pasa a "= 0 % vs nov" y el chip de Comida a "▼ 4 %" verde.
- Mes futuro: avanzar a ENE 2027. Hay línea de balance ("-50,00 €") y ninguna comparación.

### Enero (ENE 2026, contra diciembre de 2025)

Para cada caso: recargar, ejecutar en la consola lo que se indica antes de la recarga, volver a pegar la preparación y entrar en Registros.

1. **Sin copia y con respuesta lenta.** Antes de recargar: `localStorage.removeItem('api-cuentas-registros-2025')`. Tras pegar: `retraso = 4000`. Ir a ENE 2026. Esperado: primero sin línea de comparación en las tarjetas; a los 4 s, "▲ 50 % vs dic" rojo / "= 0 % vs dic" / "sin datos de diciembre 2025". Balance "+700,00 €" y "70 %". Chip de Comida "▲ 50 %". En consola, un solo `records 2025`.
2. **Una sola petición.** Continuando: ir a FEB y volver a ENE 2026. No aparece otro `records 2025`.
3. **Con copia y sin red.** Antes de recargar no borrar nada (queda la copia del caso 1). Tras pegar: `sinRed = true`. Ir a ENE 2026: se compara con la copia igual que en el caso 1, sin franja ámbar.
4. **Copia vieja que se refresca.** Tras recargar y pegar: `datos[2025][1].cantidad = 600; retraso = 4000`. Ir a ENE 2026: primero "▲ 50 %" en Gastos (copia) y a los 4 s "▼ 50 % vs dic" verde.
5. **Sin pestaña del año anterior.** Antes de recargar: `localStorage.removeItem('api-cuentas-registros-2025')`. Tras pegar: `delete datos[2025]`. Ir a ENE 2026: "sin datos de diciembre 2025" en las tres tarjetas, sin chips y sin franja ámbar.
6. **Sin copia y sin red.** Igual que el 5 pero con `sinRed = true` en vez de borrar `datos[2025]`. Mismo resultado.
7. **Respuesta tardía.** Sin copia de 2025 y con `retraso = 20000`: ir a ENE 2026 y pulsar 12 veces la flecha atrás, hasta ENE 2025, antes de 20 s. Al llegar las respuestas, ENE 2025 muestra los datos de 2025 (o "No hay movimientos") y sus tarjetas dicen "sin datos de diciembre 2024": nunca compara 2025 consigo mismo.

### Aspecto

- A 375 × 667 px y a 360 px de ancho: tarjetas, línea de balance, selector y filtro se ven sin solaparse; la línea de balance ocupa una sola línea; "sin datos de diciembre 2025" cabe en la tarjeta (en dos líneas); una fila del desglose con chip no se desborda.

### Limpieza

En la consola:

```js
['2025', '2026', '2027'].forEach(a => localStorage.removeItem('api-cuentas-registros-' + a))
```

Si se puso el token `prueba`, además `localStorage.removeItem('api-cuentas-token')`. Recargar. Las copias reales se vuelven a descargar al entrar en Registros.

## Riesgos

- **Gastos fijos apuntados tarde o temprano**: en el mes en curso, si el alquiler se apuntó el día 28 del mes anterior y este mes el día 1, la categoría puede salir como "nuevo" o con una subida grande hasta el día 28. Es consecuencia de comparar hasta el mismo día.
- **Movimientos sin día**: si el mes anterior tiene apuntes sin día que este mes todavía no se han hecho, saldrá una bajada.
- **Movimientos con fecha futura** en el mes en curso: cuentan en la tarjeta y en el balance, pero no en la comparación.
- **Copia incompleta del año anterior** (guardada antes de acabar diciembre): enero muestra una cifra provisional hasta que llega la respuesta nueva. Se detecta porque el porcentaje cambia solo.
- **Altura**: se añaden unos 40 px sobre la lista. Se detecta con la comprobación a 667 px.
