// Datos de la tarjeta de resultado (éxito o error) de un envío. El diálogo de confirmación
// muestra los mismos datos, así que también salen de aquí.
import { computed, ref } from 'vue'
import { importe } from '../formato'

/** Cómo ha acabado: guardado en la hoja, error, o guardado solo en el móvil. */
export type EstadoResultado = 'ok' | 'err' | 'movil'

/**
 * Estado de la tarjeta de resultado.
 * Efectos: las tarjetas que no son de error programan un temporizador para cerrarse a los 6 s.
 * @returns las refs que pinta la interfaz, `cantidadGuardada` (con formato), `cerrarResultado`
 * y `mostrarResultado(estado, mensaje, conDatos)`
 */
export function useResultado() {
  const showResult = ref(false)
  const resultEstado = ref<EstadoResultado>('err')
  const resultConDatos = ref(false) // si la tarjeta muestra los datos del movimiento
  const result = ref('')
  const resultFecha = ref('')
  const resultTipoGasto = ref('')
  const resultCantidad = ref('')
  const resultConcepto = ref('')
  let resultTimer: ReturnType<typeof setTimeout> | null = null

  // "1450.5" → "1.450,50"; si el servidor devuelve otra cosa, se muestra tal cual
  const cantidadGuardada = computed(() => {
    const n = Number(resultCantidad.value)
    return Number.isFinite(n) ? importe(n) : resultCantidad.value
  })

  function cerrarResultado() {
    if (resultTimer) clearTimeout(resultTimer)
    showResult.value = false
  }

  // El error se queda hasta que se cierre o se vuelva a enviar; lo demás se cierra solo
  function mostrarResultado(estado: EstadoResultado, mensaje: string, conDatos = true) {
    resultConDatos.value = conDatos
    resultEstado.value = estado
    result.value = mensaje
    showResult.value = true
    // Se anula el temporizador anterior para que no cierre antes de tiempo la tarjeta nueva
    if (resultTimer) clearTimeout(resultTimer)
    if (estado !== 'err') resultTimer = setTimeout(cerrarResultado, 6000)
  }

  return {
    showResult, resultEstado, resultConDatos, result, resultFecha, resultTipoGasto, resultCantidad, resultConcepto,
    cantidadGuardada, cerrarResultado, mostrarResultado
  }
}
