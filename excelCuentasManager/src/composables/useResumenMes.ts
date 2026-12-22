// Cálculos de la pantalla Registros sobre el mes mostrado: totales, filtro y desglose. No pide
// nada a la red: trabaja con los movimientos del año ya cargados.
import { computed, ref, type Ref } from 'vue'
import { catalogoActual } from '../catalogo'
import { FILTRO_GASTOS, infoTipo, type Clase } from '../categorias'
import { MESES } from '../config'
import { sumar, type Movimiento, type MovimientoVista, type ResumenCategoria } from '../registros'

/** Pestaña visible bajo las tarjetas. */
export type Vista = 'movimientos' | 'desglose'

/**
 * Resumen, filtro y desglose del mes. La vista y el filtro se mantienen al cambiar de mes.
 * @param movimientos movimientos del año, o null si no hay datos
 * @param mes mes mostrado (0-11)
 * @returns `tarjetas`, `totalGastos`, `vista`, `seleccion` (vacía = "Todos"), `filtrarPor(value)`,
 * `filtrados`, `sumaFiltrada`, `otrasOpciones` y `categoriasDelMes`
 */
export function useResumenMes(movimientos: Ref<Movimiento[] | null>, mes: Ref<number>) {
  const delMes = computed<MovimientoVista[]>(() =>
    (movimientos.value ?? [])
      .filter(m => m.mes === MESES[mes.value])
      .map(m => ({ ...m, ...infoTipo(m.tipoGasto, catalogoActual.value), clave: `${m.mes}-${m.tipoGasto}-${m.fila}` }))
  )

  const totalDe = (clase: Clase) => sumar(delMes.value.filter(m => m.clase === clase))
  const totalGastos = computed(() => totalDe('gasto'))

  // "filtro" es lo que se marca en el filtro al tocar la tarjeta
  const tarjetas = computed(() => [
    { label: 'Gastos', filtro: FILTRO_GASTOS, total: totalGastos.value },
    { label: 'Ingresos', filtro: catalogoActual.value.ingreso, total: totalDe('ingreso') },
    { label: 'Invertido', filtro: catalogoActual.value.inversion, total: totalDe('inversion') }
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
        return [{ value, label: primero.label, icon: primero.icon, total: sumar(lista), numero: lista.length }]
      })
      .sort((a, b) => posicion(a.value) - posicion(b.value))
  })

  return { tarjetas, totalGastos, vista, seleccion, filtrarPor, filtrados, sumaFiltrada, otrasOpciones, categoriasDelMes }
}
