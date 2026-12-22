// Estado de la pantalla Registros: mes mostrado y movimientos del año (copia guardada y
// descarga). La petición y la validación están en registros.ts.
import { computed, ref, shallowRef, watch } from 'vue'
import type { FalloCatalogo } from '../catalogo'
import { CLAVE_TOKEN, ENDPOINT } from '../config'
import { descargarRegistros, leerRegistrosGuardados, type Movimiento } from '../registros'

/**
 * Mes mostrado y datos de su año. Cada vez que se entra en la pantalla se vuelve al mes actual y
 * se pide el año de nuevo (así se ve lo editado a mano en la hoja). Cambiar de mes dentro del
 * mismo año no hace peticiones.
 * Efectos: lee el token y las copias de localStorage; hace GET a la red. Usa watch, así que debe
 * llamarse dentro de <script setup>.
 * @param activa devuelve true cuando la pantalla Registros está a la vista
 * @returns `anio`, `mes` (0-11), `hayToken`, `movimientos` (null = no hay datos del año),
 * `cargando`, `aviso` (texto o null), `descargar`, `mover(paso)`, `enMesActual`, `irAMesActual`
 */
export function useRegistros(activa: () => boolean) {
  // ---- Mes mostrado ----
  const inicio = new Date()
  const anio = ref(inicio.getFullYear())
  const mes = ref(inicio.getMonth()) // 0-11

  // ---- Datos del año mostrado ----
  const hayToken = ref(!!localStorage.getItem(CLAVE_TOKEN))
  // shallowRef: la lista se cambia entera, no hace falta vigilar cada movimiento
  const movimientos = shallowRef<Movimiento[] | null>(leerRegistrosGuardados(anio.value))
  const cargando = ref(false)
  const fallo = ref<FalloCatalogo | null>(null)

  const memoria = new Map<number, Movimiento[]>() // lo descargado en esta sesión
  let peticion = 0 // número de la última petición; las respuestas de números anteriores no se pintan

  // Mientras llega la respuesta se sigue viendo la copia
  async function descargar() {
    // El token se lee cada vez: se puede haber guardado en Ajustes después de crear la pantalla
    const token = localStorage.getItem(CLAVE_TOKEN) ?? ''
    hayToken.value = token !== ''
    if (!token) return

    const pedido = anio.value
    const id = ++peticion
    cargando.value = true

    const resultado = await descargarRegistros(ENDPOINT, token, pedido)
    if (resultado.ok) memoria.set(pedido, resultado.movimientos)
    // Ya hay una petición más nueva o se muestra otro año: pintar esta respuesta enseñaría
    // datos de un año equivocado
    if (id !== peticion) return

    cargando.value = false
    if (resultado.ok) {
      movimientos.value = resultado.movimientos
      fallo.value = null
    } else {
      fallo.value = resultado
    }
  }

  // Cambia el mes mostrado; devuelve true si además cambia el año
  function irA(nuevoAnio: number, nuevoMes: number): boolean {
    mes.value = nuevoMes
    if (nuevoAnio === anio.value) return false
    anio.value = nuevoAnio
    peticion++ // se descarta la respuesta pendiente del año anterior
    cargando.value = false
    fallo.value = null
    movimientos.value = memoria.get(nuevoAnio) ?? leerRegistrosGuardados(nuevoAnio)
    return true
  }

  function mover(paso: number) {
    const fecha = new Date(anio.value, mes.value + paso, 1) // Date ajusta el año al pasar de diciembre o enero
    if (irA(fecha.getFullYear(), fecha.getMonth())) descargar()
  }

  // Para el botón flotante "Mes actual", que solo se ve si se está en otro mes
  const enMesActual = computed(() => {
    const hoy = new Date()
    return anio.value === hoy.getFullYear() && mes.value === hoy.getMonth()
  })

  function irAMesActual() {
    const hoy = new Date()
    if (irA(hoy.getFullYear(), hoy.getMonth())) descargar()
  }

  // Cada vez que se entra en la pantalla: mes actual y se vuelve a pedir el año
  watch(activa, esActiva => {
    if (!esActiva) return
    const hoy = new Date()
    irA(hoy.getFullYear(), hoy.getMonth())
    descargar()
  })

  const aviso = computed(() => {
    const f = fallo.value
    if (!f) return null
    if (f.motivo === 'red') return 'Movimientos sin actualizar: no hay conexión'
    if (f.motivo === 'servidor') return `Movimientos sin actualizar: ${f.mensaje}`
    return 'Movimientos sin actualizar: respuesta no válida del servidor'
  })

  return { anio, mes, hayToken, movimientos, cargando, aviso, descargar, mover, enMesActual, irAMesActual }
}
