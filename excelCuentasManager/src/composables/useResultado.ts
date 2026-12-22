// Datos de la tarjeta de resultado (éxito o error) de un envío. El diálogo de confirmación
// muestra los mismos datos, así que también salen de aquí.
import { computed, ref } from 'vue'

/**
 * Estado de la tarjeta de resultado.
 * Efectos: la tarjeta de éxito programa un temporizador para cerrarse sola a los 6 s.
 * @returns las refs que pinta la interfaz, `cantidadGuardada` (con formato), `cerrarResultado`
 * y `mostrarResultado(ok, mensaje, conDatos)`
 */
export function useResultado() {
  const showResult = ref(false)
  const resultOk = ref(false)
  const resultConDatos = ref(false) // si la tarjeta muestra los datos del movimiento
  const result = ref('')
  const resultFecha = ref('')
  const resultTipoGasto = ref('')
  const resultCantidad = ref('')
  const resultConcepto = ref('')
  let resultTimer: ReturnType<typeof setTimeout> | null = null

  // "12.5" → "12,50"; si el servidor devuelve otra cosa, se muestra tal cual
  const cantidadGuardada = computed(() => {
    const n = Number(resultCantidad.value)
    return Number.isFinite(n)
      ? n.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
      : resultCantidad.value
  })

  function cerrarResultado() {
    if (resultTimer) clearTimeout(resultTimer)
    showResult.value = false
  }

  // El éxito se cierra solo; el error se queda hasta que se cierre o se vuelva a enviar
  function mostrarResultado(ok: boolean, mensaje: string, conDatos = true) {
    resultConDatos.value = conDatos
    resultOk.value = ok
    result.value = mensaje
    showResult.value = true
    // Se anula el temporizador anterior para que no cierre antes de tiempo la tarjeta nueva
    if (resultTimer) clearTimeout(resultTimer)
    if (ok) resultTimer = setTimeout(cerrarResultado, 6000)
  }

  return {
    showResult, resultOk, resultConDatos, result, resultFecha, resultTipoGasto, resultCantidad, resultConcepto,
    cantidadGuardada, cerrarResultado, mostrarResultado
  }
}
