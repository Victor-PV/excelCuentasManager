// Envío de un movimiento a la hoja en dos tiempos: primero se pide confirmación (no se envía
// nada) y, al confirmar, se hace el POST. El formulario valida y monta los datos antes de
// llamar aquí. El formato de lo que se envía está en .claude/knowledge/contracts.md.
import { ref } from 'vue'
import { ENDPOINT } from '../config'
import type { useResultado } from './useResultado'

/** Lo que se envía al Apps Script. No cambiar nombres ni tipos sin cambiar también el script. */
export interface MovimientoEnvio {
  token: string
  anio: number
  mes: string | undefined
  dia: number
  tipoGasto: string
  concepto: string
  cantidad: number
}

interface Opciones {
  /** Tarjeta de resultado donde se vuelca lo enviado y la respuesta. */
  resultado: ReturnType<typeof useResultado>
  /** Abre el diálogo de confirmación. */
  abrirDialogo: () => void
  /** Cierra el diálogo de confirmación. */
  cerrarDialogo: () => void
  /** Se llama solo cuando el servidor confirma que ha guardado. */
  alGuardar: () => void
}

/**
 * Confirmación y envío de un movimiento.
 * @returns `loading` (envío en curso), `pendiente` (movimiento sin confirmar),
 * `pedirConfirmacion(payload, fecha)` y `confirmarEnvio()`, que hace el POST a la red
 */
export function useEnvio({ resultado, abrirDialogo, cerrarDialogo, alGuardar }: Opciones) {
  const loading = ref(false)
  // Movimiento a la espera de que se confirme en el diálogo
  const pendiente = ref<MovimientoEnvio | null>(null)

  function pedirConfirmacion(payload: MovimientoEnvio, fecha: Date) {
    resultado.cerrarResultado()
    // La tarjeta parte de lo enviado; si va bien, se sustituye por lo que devuelva el servidor.
    // La fecha es siempre la elegida en el formulario
    resultado.resultFecha.value = fecha.toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' })
    resultado.resultTipoGasto.value = payload.tipoGasto
    resultado.resultCantidad.value = String(payload.cantidad)
    resultado.resultConcepto.value = payload.concepto

    pendiente.value = payload
    abrirDialogo()
  }

  async function confirmarEnvio() {
    const payload = pendiente.value
    if (!payload) return
    pendiente.value = null // evita un segundo envío con un doble toque
    cerrarDialogo()

    loading.value = true
    try {
      // Sin cabecera Content-Type a propósito: el cuerpo viaja como text/plain y así el navegador
      // no hace la petición previa (preflight) de CORS, que Apps Script no admite
      const res = await fetch(ENDPOINT, { method: 'POST', body: JSON.stringify(payload) })
      const json = await res.json()

      if (json.ok) {
        // El servidor repite lo que ha guardado; lo que falte se queda con lo enviado
        if (json.tipoGasto) resultado.resultTipoGasto.value = String(json.tipoGasto).replace(/#/g, '').trim()
        if (json.cantidad != null) resultado.resultCantidad.value = String(json.cantidad)
        if (json.concepto) resultado.resultConcepto.value = String(json.concepto)
        resultado.mostrarResultado(true, json.message ?? 'Guardado')
        alGuardar()
      } else {
        resultado.mostrarResultado(false, String(json.error))
      }
    } catch (error) {
      resultado.mostrarResultado(false, (error as Error).message)
    } finally {
      loading.value = false
    }
  }

  return { loading, pendiente, pedirConfirmacion, confirmarEnvio }
}
