// Estado de la pantalla Registros: mes mostrado y movimientos del año (copia guardada y
// descarga). La petición y la validación están en registros.ts.
import { computed, ref, shallowRef, watch } from 'vue'
import { catalogoActual, type FalloCatalogo } from '../catalogo'
import { rellenarConceptos } from '../conceptos'
import { CLAVE_TOKEN, ENDPOINT } from '../config'
import { descargarRegistros, leerRegistrosGuardados, type Movimiento } from '../registros'

/**
 * Mes mostrado y datos de su año. Cada vez que se entra en la pantalla se vuelve al mes actual y
 * se pide el año de nuevo (así se ve lo editado a mano en la hoja). Cambiar de mes dentro del
 * mismo año no hace peticiones, salvo al mostrar enero: puede pedirse el año anterior para
 * comparar con su diciembre.
 * Efectos: lee el token y las copias de localStorage; hace GET a la red. Usa watch, así que debe
 * llamarse dentro de <script setup>.
 * @param activa devuelve true cuando la pantalla Registros está a la vista
 * @returns `anio`, `mes` (0-11), `hayToken`, `movimientos` (null = no hay datos del año),
 * `cargando`, `aviso` (texto o null), `descargar`, `mover(paso)`, `moverAnio(paso)`,
 * `verMes(numero)`, `volverA(anio, mes)`, `enMesActual`, `irAMesActual`,
 * `anterior` (movimientos del año anterior, solo válido en enero; null = no hay) y
 * `anteriorPendiente` (true mientras se está pidiendo)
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

  // Años que el servidor ha dicho que no puede dar (p. ej. no existe la pestaña)
  const rechazados = new Set<number>()

  // Relleno inicial de las sugerencias de concepto (conceptos.ts, que lo hace una sola vez). Usa solo
  // lo descargado, nunca las copias guardadas, y solo el año actual; en enero, también el anterior.
  // En enero espera a tener los dos (o a que el anterior no exista): si este falla por red, no se
  // rellena nada y se intenta en la siguiente entrada
  function rellenarSugerencias() {
    const hoy = new Date()
    const actual = hoy.getFullYear()
    const delActual = memoria.get(actual)
    if (!delActual) return
    const anios = [{ anio: actual, movimientos: delActual }]
    if (hoy.getMonth() === 0) {
      const delPrevio = memoria.get(actual - 1)
      if (delPrevio) anios.push({ anio: actual - 1, movimientos: delPrevio })
      else if (!rechazados.has(actual - 1)) return
    }
    rellenarConceptos(anios, catalogoActual.value)
  }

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
    if (resultado.ok) {
      memoria.set(pedido, resultado.movimientos)
      rellenarSugerencias() // aunque ya se muestre otro año: los datos son buenos
    }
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

  // ---- Año anterior: solo para comparar enero con diciembre ----
  const anterior = shallowRef<Movimiento[] | null>(null)
  const anteriorPendiente = ref(false)
  const yaPedidos = new Set<number>() // años pedidos así en esta entrada a la pantalla
  const enCamino = new Set<number>() // años cuya petición no ha respondido todavía

  // Si se muestra enero: lo de la sesión; si no, la copia guardada y además se pide
  function prepararAnterior() {
    if (mes.value !== 0) return
    const previo = anio.value - 1
    const enMemoria = memoria.get(previo)
    anterior.value = enMemoria ?? leerRegistrosGuardados(previo)
    if (!enMemoria) pedirAnterior(previo)
    anteriorPendiente.value = enCamino.has(previo)
  }

  // En segundo plano y sin aviso si falla: sin datos, simplemente no hay comparación
  async function pedirAnterior(previo: number) {
    const token = localStorage.getItem(CLAVE_TOKEN) ?? ''
    if (!token || yaPedidos.has(previo) || enCamino.has(previo)) return
    yaPedidos.add(previo)
    enCamino.add(previo)
    rechazados.delete(previo) // se vuelve a preguntar

    const resultado = await descargarRegistros(ENDPOINT, token, previo)
    enCamino.delete(previo)
    if (resultado.ok) memoria.set(previo, resultado.movimientos)
    else if (resultado.motivo === 'servidor') rechazados.add(previo)
    rellenarSugerencias()
    // Ya se muestra otro año: pintar esta respuesta compararía con un año equivocado
    if (previo !== anio.value - 1) return

    anteriorPendiente.value = false
    if (resultado.ok) anterior.value = resultado.movimientos
  }

  // Cambia el mes mostrado; devuelve true si además cambia el año
  function irA(nuevoAnio: number, nuevoMes: number): boolean {
    mes.value = nuevoMes
    const cambiaAnio = nuevoAnio !== anio.value
    if (cambiaAnio) {
      anio.value = nuevoAnio
      peticion++ // se descarta la respuesta pendiente del año anterior
      cargando.value = false
      fallo.value = null
      movimientos.value = memoria.get(nuevoAnio) ?? leerRegistrosGuardados(nuevoAnio)
    }
    prepararAnterior()
    return cambiaAnio
  }

  function mover(paso: number) {
    const fecha = new Date(anio.value, mes.value + paso, 1) // Date ajusta el año al pasar de diciembre o enero
    if (irA(fecha.getFullYear(), fecha.getMonth())) descargar()
  }

  // Vista Año: cambia de año conservando el mes
  function moverAnio(paso: number) {
    if (irA(anio.value + paso, mes.value)) descargar()
  }

  // Ir a un mes (0-11) del año mostrado; los datos ya están, no hay petición del año
  function verMes(numero: number) {
    irA(anio.value, numero)
  }

  // Ir a un mes (0-11) de cualquier año: lo usa la búsqueda al cerrarse para volver a donde estaba
  function volverA(nuevoAnio: number, nuevoMes: number) {
    if (irA(nuevoAnio, nuevoMes)) descargar()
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
    yaPedidos.clear() // en cada entrada se puede volver a pedir el año anterior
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

  return { anio, mes, hayToken, movimientos, cargando, aviso, descargar, mover, moverAnio, verMes, volverA, enMesActual, irAMesActual, anterior, anteriorPendiente }
}
