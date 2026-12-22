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
