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

/**
 * Motivo de un envío rechazado, para la tarjeta de error. El Apps Script no responde siempre igual:
 * - `{ ok: false, error }` si el token es incorrecto o no encuentra dónde escribir;
 * - `{ status: 'error', messsage }` (con tres "s", errata del script) si falla por dentro, p. ej.
 *   si no existe la pestaña del año;
 * - `{ message }` por si algún día se unifica con el GET.
 * Se acepta cualquiera y se quita el "Error: " que añade el script delante. Nunca devuelve
 * "undefined": si no hay motivo, lo dice.
 */
export function motivoDeError(json: unknown): string {
  if (typeof json === 'object' && json !== null) {
    const r = json as Record<string, unknown>
    const motivo = [r.error, r.messsage, r.message].find(m => typeof m === 'string' && m.trim() !== '')
    if (typeof motivo === 'string') return motivo.replace(/^Error:\s*/, '').trim()
  }
  return 'El servidor no ha dicho por qué'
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
      let res: Response
      try {
        // Sin cabecera Content-Type a propósito: el cuerpo viaja como text/plain y así el navegador
        // no hace la petición previa (preflight) de CORS, que Apps Script no admite
        res = await fetch(ENDPOINT, { method: 'POST', body: JSON.stringify(payload) })
      } catch {
        // fetch solo falla así si la petición no llega (sin red, servidor caído). Puede que se
        // haya guardado igualmente si se cortó a la vuelta: conviene mirar Registros
        resultado.mostrarResultado(false, 'No hay conexión o el servidor no responde')
        return
      }
      let json: unknown
      try {
        json = await res.json()
      } catch {
        resultado.mostrarResultado(false, 'Respuesta no válida del servidor')
        return
      }

      const r = typeof json === 'object' && json !== null ? (json as Record<string, unknown>) : null
      if (r?.ok === true) {
        // El servidor repite lo que ha guardado; lo que falte se queda con lo enviado
        if (r.tipoGasto) resultado.resultTipoGasto.value = String(r.tipoGasto).replace(/#/g, '').trim()
        if (r.cantidad != null) resultado.resultCantidad.value = String(r.cantidad)
        if (r.concepto) resultado.resultConcepto.value = String(r.concepto)
        resultado.mostrarResultado(true, typeof r.message === 'string' ? r.message : 'Guardado')
        alGuardar()
      } else {
        resultado.mostrarResultado(false, motivoDeError(json))
      }
    } catch (error) {
      // Red de seguridad: un fallo inesperado del propio código no debe dejar la pantalla colgada
      resultado.mostrarResultado(false, error instanceof Error ? error.message : 'Error inesperado')
    } finally {
      loading.value = false
    }
  }

  return { loading, pendiente, pedirConfirmacion, confirmarEnvio }
}
