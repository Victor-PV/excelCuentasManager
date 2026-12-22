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
