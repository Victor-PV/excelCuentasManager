// Cálculos de la pantalla Registros sobre el mes mostrado: totales, balance, comparación con el
// mes anterior, filtro y desglose. No pide nada a la red: trabaja con los movimientos ya cargados.
import { computed, ref, type Ref } from 'vue'
import { calcularBalance, diaDeCorte, hastaDia, nombreMes, porcentajeAhorro, variacion, type Comparacion } from '../calculos'
import { catalogoActual } from '../catalogo'
import { FILTRO_GASTOS, infoTipo, type Clase } from '../categorias'
import { MESES } from '../config'
import { sumar, type Movimiento, type MovimientoVista, type ResumenCategoria } from '../registros'

/**
 * Pestaña visible en Registros. "movimientos" y "desglose" son del mes; "anio" es el año entero
 * (sus cifras salen de useResumenAnio.ts).
 */
export type Vista = 'movimientos' | 'desglose' | 'anio'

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
    const actual = sumaDeClase(p.actual, clase)
    const cambio = variacion(actual, sumaDeClase(p.previo, clase), clase)
    if (!cambio) {
      // El mes anterior no tiene nada de esta clase. Solo es "sin datos" si no tiene ningún
      // movimiento; si los tiene, esta clase estaba a 0: "nuevo" si ahora hay algo, nada si tampoco
      if (p.previo.length === 0) {
        const cual = mes.value === 0 ? `${mesPrevio} ${anio.value - 1}` : mesPrevio
        return { texto: `sin datos de ${cual}`, tono: 'neutro' }
      }
      return actual > 0 ? { texto: `nuevo vs ${mesPrevio.slice(0, 3)}`, tono: 'neutro' } : null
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
