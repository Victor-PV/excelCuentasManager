// Envío de un movimiento desde el formulario en dos tiempos: primero se pide confirmación (no se
// envía nada) y, al confirmar, se envía. El formulario valida y monta los datos antes de llamar
// aquí. El POST está en envio.ts. Antes de enviar, el movimiento se guarda en la cola del móvil
// (useCola.ts): si no hay red, o se cierra la app a mitad, se reintentará.
import { ref } from 'vue'
import { anotarFallo } from '../cola'
import { enviarMovimiento, type MovimientoEnvio } from '../envio'
import { guardarAntesDeEnviar, retirarDeCola, soltar, vaciarCola } from './useCola'
import type { useResultado } from './useResultado'

interface Opciones {
  /** Tarjeta de resultado donde se vuelca lo enviado y la respuesta. */
  resultado: ReturnType<typeof useResultado>
  /** Abre el diálogo de confirmación. */
  abrirDialogo: () => void
  /** Cierra el diálogo de confirmación. */
  cerrarDialogo: () => void
  /** Se llama cuando el movimiento ya está a salvo: en la hoja o en la cola del móvil. */
  alGuardar: () => void
}

/**
 * Confirmación y envío de un movimiento.
 * @returns `loading` (envío en curso), `pendiente` (movimiento sin confirmar),
 * `pedirConfirmacion(payload, fecha)` y `confirmarEnvio()`, que envía o deja en la cola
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

  // No se ha podido enviar. Si está en la cola, cuenta como guardado; si no se pudo escribir en
  // ella, el formulario se queda como está
  function sinEnviar(enCola: boolean) {
    if (enCola) {
      resultado.mostrarResultado('movil', 'Se enviará al volver la conexión')
      alGuardar()
    } else {
      resultado.mostrarResultado('err', 'No hay conexión y no se ha podido guardar en el móvil')
    }
  }

  async function confirmarEnvio() {
    const payload = pendiente.value
    if (!payload) return
    pendiente.value = null // evita un segundo envío con un doble toque
    cerrarDialogo()

    // Primero al móvil: si se cierra la app durante el envío, no se pierde
    const id = guardarAntesDeEnviar(payload)
    if (!navigator.onLine) {
      if (id) soltar(id)
      sinEnviar(id !== null)
      return
    }

    loading.value = true
    try {
      const envio = await enviarMovimiento(payload)
      if (envio.tipo === 'ok') {
        if (id) retirarDeCola(id)
        const r = envio.respuesta
        // El servidor repite lo que ha guardado; lo que falte se queda con lo enviado
        if (r.tipoGasto) resultado.resultTipoGasto.value = String(r.tipoGasto).replace(/#/g, '').trim()
        if (r.cantidad != null) resultado.resultCantidad.value = String(r.cantidad)
        if (r.concepto) resultado.resultConcepto.value = String(r.concepto)
        resultado.mostrarResultado('ok', typeof r.message === 'string' ? r.message : 'Guardado')
        alGuardar()
        vaciarCola() // hay red: se aprovecha para enviar lo que estuviera esperando
      } else if (envio.tipo === 'fallo') {
        if (id) anotarFallo(id, envio.causa) // soltar() (en el finally) relee la cola
        sinEnviar(id !== null)
      } else {
        // Rechazado: no se queda en la cola y el formulario conserva lo escrito para corregirlo
        // (p. ej. el token) y volver a pulsar Guardar
        if (id) retirarDeCola(id)
        resultado.mostrarResultado('err', envio.motivo)
      }
    } catch (error) {
      // Red de seguridad: un fallo inesperado del propio código no debe dejar la pantalla colgada
      resultado.mostrarResultado('err', error instanceof Error ? error.message : 'Error inesperado')
    } finally {
      if (id) soltar(id)
      loading.value = false
    }
  }

  return { loading, pendiente, pedirConfirmacion, confirmarEnvio }
}
