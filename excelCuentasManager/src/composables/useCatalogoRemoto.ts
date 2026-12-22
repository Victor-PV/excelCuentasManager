// Descarga del catálogo desde la pantalla Nuevo y aviso si falla. La petición y la validación
// están en catalogo.ts; aquí está el estado de la interfaz.
import { computed, onMounted, ref, type Ref } from 'vue'
import { descargarCatalogo, type Catalogo, type FalloCatalogo } from '../catalogo'
import { ENDPOINT } from '../config'

/**
 * Pide el catálogo al montar el componente y cada vez que se llame a `cargarCatalogo`.
 * Efectos: un GET a la red (solo si hay token) y la copia en localStorage (ver catalogo.ts).
 * Debe llamarse dentro de <script setup>, porque usa onMounted.
 * @param token token guardado
 * @param aplicar se llama con el catálogo nuevo cuando la descarga sale bien
 * @returns `avisoCatalogo` (texto del aviso o null), `cargandoCatalogo` y `cargarCatalogo`
 */
export function useCatalogoRemoto(token: Ref<string>, aplicar: (nuevo: Catalogo) => void) {
  // Aviso si no se ha podido actualizar el catálogo (se sigue con la copia o la reserva)
  const falloCatalogo = ref<FalloCatalogo | null>(null)
  const cargandoCatalogo = ref(false)
  const avisoCatalogo = computed(() => {
    const f = falloCatalogo.value
    if (!f) return null
    if (f.motivo === 'red') return 'Lista sin actualizar: no hay conexión'
    if (f.motivo === 'servidor') return `Lista sin actualizar: ${f.mensaje}`
    return 'Lista sin actualizar: respuesta no válida del servidor'
  })

  async function cargarCatalogo() {
    if (!token.value) {
      falloCatalogo.value = null
      return
    }
    cargandoCatalogo.value = true
    const resultado = await descargarCatalogo(ENDPOINT, token.value)
    cargandoCatalogo.value = false
    if (resultado.ok) {
      falloCatalogo.value = null
      aplicar(resultado.catalogo)
    } else {
      falloCatalogo.value = resultado
    }
  }
  onMounted(cargarCatalogo)

  return { avisoCatalogo, cargandoCatalogo, cargarCatalogo }
}
