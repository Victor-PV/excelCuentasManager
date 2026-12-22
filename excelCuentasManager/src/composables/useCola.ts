// Estado de la cola sin conexión y sus reintentos. El estado está a nivel de módulo: hay uno solo,
// compartido por las pantallas y la barra inferior. La cola guardada está en cola.ts y el POST en envio.ts.
//
// El formulario guarda aquí cada movimiento ANTES de enviarlo, por si se cierra la app a mitad.
// Se reintenta al abrir la app, al volver a ella, al volver la red, después de un envío correcto y
// con los botones de la pantalla Pendientes ("Reintentar todo" o "Reintentar" en un rechazado). Con la
// app cerrada no se envía nada. Nunca hay dos tandas a la vez.
// Límite conocido: con la app abierta en dos pestañas, cada una puede enviar el mismo pendiente.
import { computed, ref, shallowRef } from 'vue'
import { catalogoActual } from '../catalogo'
import { infoTipo, type InfoTipo } from '../categorias'
import {
  anadirACola,
  anotarFallo,
  CLAVE_COLA,
  leerCola,
  marcarRechazado,
  quitarDeCola,
  type DatosMovimiento,
  type MovimientoEnCola
} from '../cola'
import { CLAVE_TOKEN } from '../config'
import { enviarMovimiento } from '../envio'

/** Movimiento de la cola listo para pintar. */
export type MovimientoEnColaVista = MovimientoEnCola & InfoTipo & { enviando: boolean }

// Los que está enviando ahora el formulario: ni las tandas los cogen ni la interfaz los enseña.
// Solo en memoria: si se cierra la app, al abrirla son pendientes normales
const enDirecto = new Set<string>()

const cola = shallowRef<MovimientoEnCola[]>(leerCola())
const enviando = ref(false) // hay una tanda en marcha
const enviandoId = ref<string | null>(null) // el que está enviando la tanda; no se guarda
const enLinea = ref(navigator.onLine)
const ultimoFallo = ref<string | null>(null) // por qué se paró la última tanda
const tandasConEnvios = ref(0) // sube al acabar una tanda que ha guardado algo (lo vigila Registros)

const movimientosEnCola = computed<MovimientoEnColaVista[]>(() =>
  cola.value.map(m => ({
    ...m,
    ...infoTipo(m.tipoGasto, catalogoActual.value),
    enviando: m.id === enviandoId.value
  }))
)

function releer() {
  cola.value = leerCola().filter(m => !enDirecto.has(m.id))
}

/**
 * Guarda en la cola un movimiento que se va a enviar desde el formulario. Quien llama debe acabar
 * siempre con `soltar(id)`.
 * @returns su `id`, o null si no se ha podido guardar en el móvil
 */
export function guardarAntesDeEnviar(datos: DatosMovimiento): string | null {
  const id = anadirACola(datos)
  if (id) enDirecto.add(id)
  return id
}

/** El servidor ha respondido (guardado o rechazado): ese movimiento ya no va en la cola. */
export function retirarDeCola(id: string): void {
  quitarDeCola(id)
  releer()
}

/** El formulario ha terminado con él. Si sigue en la cola, desde ahora es un pendiente más. */
export function soltar(id: string): void {
  enDirecto.delete(id)
  enLinea.value = navigator.onLine
  releer()
}

// El catálogo puede haber cambiado desde que se apuntó
function tipoValido(value: string): boolean {
  const c = catalogoActual.value
  return value === c.ingreso || value === c.inversion || c.gastos.some(g => g.value === value)
}

// Una pasada por la cola, de uno en uno y en orden de llegada. Devuelve true si ha guardado algo.
// La cola se relee en cada vuelta: puede haber entrado o salido algo mientras se enviaba.
// Con soloId se envía únicamente ese, esté pendiente o rechazado
async function recorrer(conRechazados: boolean, soloId?: string): Promise<boolean> {
  const vistos = new Set<string>()
  let enviados = false
  for (;;) {
    // El token de ahora, no el de cuando se apuntó. Sin token no se intenta
    const token = localStorage.getItem(CLAVE_TOKEN) ?? ''
    if (!token) return enviados
    const m = leerCola().find(
      x => !enDirecto.has(x.id) && !vistos.has(x.id) &&
        (soloId ? x.id === soloId : conRechazados || x.motivo === null)
    )
    if (!m) return enviados
    vistos.add(m.id)

    if (!tipoValido(m.tipoGasto)) {
      marcarRechazado(m.id, 'La categoría ya no existe')
      releer()
      continue
    }

    enviandoId.value = m.id
    const envio = await enviarMovimiento({
      token,
      anio: m.anio,
      mes: m.mes,
      dia: m.dia,
      tipoGasto: m.tipoGasto,
      concepto: m.concepto,
      cantidad: m.cantidad
    })
    enviandoId.value = null

    // Sin red: queda pendiente (aunque estuviera rechazado) y se para, para no desordenar
    if (envio.tipo === 'fallo') {
      ultimoFallo.value = envio.motivo
      anotarFallo(m.id, envio.causa)
      releer()
      return enviados
    }
    // Un rechazado se marca y se sigue con los demás
    if (envio.tipo === 'ok') {
      quitarDeCola(m.id)
      enviados = true
    } else {
      marcarRechazado(m.id, envio.motivo)
    }
    releer()
  }
}

let tanda: Promise<void> | null = null
let otraPasada = false // ha llegado un aviso de reintento durante la tanda
let otraConRechazados = false

// Arranca una tanda (quien llama ya ha comprobado que no hay otra). Con soloId, la primera pasada
// envía solo ese; las que se pidan mientras tanto son pasadas normales
function lanzarTanda(conRechazados: boolean, soloId?: string): Promise<void> {
  enviando.value = true
  tanda = (async () => {
    let enviados = false
    let rechazados = conRechazados
    let solo = soloId
    try {
      do {
        otraPasada = false
        otraConRechazados = false
        ultimoFallo.value = null
        if (await recorrer(rechazados, solo)) enviados = true
        rechazados = otraConRechazados
        solo = undefined
      } while (otraPasada)
    } catch {
      // Red de seguridad: lo que quede sigue en la cola
      ultimoFallo.value = 'Error inesperado'
    } finally {
      tanda = null
      enviando.value = false
      enviandoId.value = null
      releer()
      if (enviados) tandasConEnvios.value++
    }
  })()
  return tanda
}

/**
 * Envía lo que haya en la cola. Si ya hay una tanda en marcha, no empieza otra: hace una pasada más
 * al terminar (p. ej. "online" llega mientras falla la que lanzó "visibilitychange").
 * Efectos: POST a la red y escritura en localStorage. Nunca lanza.
 * @param manual true desde el botón: incluye los rechazados y lo intenta aunque no parezca haber red
 */
export function vaciarCola(manual = false): Promise<void> {
  if (tanda) {
    otraPasada = true
    if (manual) otraConRechazados = true
    return tanda
  }
  releer()
  if (!manual && !navigator.onLine) return Promise.resolve()
  if (!cola.value.some(m => manual || m.motivo === null)) return Promise.resolve()
  return lanzarTanda(manual)
}

// Reintento a mano de un solo movimiento. Con una tanda en marcha no hace nada: la interfaz tiene
// el botón deshabilitado mientras dura
function reintentarUno(id: string): Promise<void> {
  return tanda ?? lanzarTanda(false, id)
}

/** Engancha los reintentos automáticos. Se llama una sola vez, desde main.ts. */
export function iniciarCola() {
  window.addEventListener('online', () => {
    enLinea.value = navigator.onLine
    vaciarCola()
  })
  window.addEventListener('offline', () => {
    enLinea.value = navigator.onLine
  })
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return
    enLinea.value = navigator.onLine
    vaciarCola()
  })
  // Otra pestaña ha cambiado la cola
  window.addEventListener('storage', e => {
    if (e.key === CLAVE_COLA || e.key === null) releer()
  })
  vaciarCola()
}

/**
 * Lo que la interfaz necesita de la cola.
 * @returns `cola`, `movimientosEnCola` (con nombre e icono), `enviando`, `enLinea`, `ultimoFallo`,
 * `tandasConEnvios`, `reintentar()` (todo, a mano), `reintentarUno(id)` y `descartar(id)`
 */
export function useCola() {
  return {
    cola,
    movimientosEnCola,
    enviando,
    enLinea,
    ultimoFallo,
    tandasConEnvios,
    reintentar: () => vaciarCola(true),
    reintentarUno,
    descartar: retirarDeCola
  }
}
