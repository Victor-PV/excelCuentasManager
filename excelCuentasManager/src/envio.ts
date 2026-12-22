// El envío por red de un movimiento. Es el ÚNICO sitio que hace el POST: lo usan el envío normal
// (composables/useEnvio.ts) y la cola sin conexión (composables/useCola.ts). El formato de lo que
// se envía está en .claude/knowledge/contracts.md.
import type { CausaFallo } from './cola'
import { ENDPOINT } from './config'

/** Lo que se envía al Apps Script. No cambiar nombres ni tipos sin cambiar también el script. */
export interface MovimientoEnvio {
  token: string
  anio: number
  mes: string
  dia: number
  tipoGasto: string
  concepto: string
  cantidad: number
}

/**
 * Motivo de un envío rechazado, para la tarjeta de error. El Apps Script no responde siempre igual:
 * - `{ ok: false, error }` si el token es incorrecto o no encuentra dónde escribir;
 * - `{ status: 'error', messsage }` (con tres "s": errata ya corregida en el script, se sigue
 *   aceptando por si se despliega una versión antigua) si falla por dentro, p. ej.
 *   si no existe la pestaña del año;
 * - `{ message }`: lo que manda ahora el script en ese caso, con la errata corregida (y lo que usa
 *   el GET para sus errores).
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

/**
 * Qué ha pasado con un envío:
 * - `ok`: guardado; `respuesta` es el JSON del servidor.
 * - `rechazado`: el servidor ha respondido que no lo guarda. Reintentar solo no sirve.
 * - `fallo`: no ha llegado respuesta o no es JSON. Se puede reintentar (puede que sí se guardara:
 *   no se controlan duplicados, ver decisions.md).
 */
export type ResultadoEnvio =
  | { tipo: 'ok'; respuesta: Record<string, unknown> }
  | { tipo: 'rechazado'; motivo: string }
  | { tipo: 'fallo'; motivo: string; causa: CausaFallo }

// Sin límite, una petición colgada (mala cobertura) dejaría parada la fila de envíos
const ESPERA_MAXIMA = 60_000

// AbortError solo lo provoca el corte por espera máxima: la petición salió y no se contestó a tiempo
const esCorte = (error: unknown) => error instanceof DOMException && error.name === 'AbortError'

async function hacerPost(payload: MovimientoEnvio): Promise<ResultadoEnvio> {
  const corte = new AbortController()
  const temporizador = setTimeout(() => corte.abort(), ESPERA_MAXIMA)
  try {
    let res: Response
    try {
      // Sin cabecera Content-Type a propósito: el cuerpo viaja como text/plain y así el navegador
      // no hace la petición previa (preflight) de CORS, que Apps Script no admite
      res = await fetch(ENDPOINT, { method: 'POST', body: JSON.stringify(payload), signal: corte.signal })
    } catch (error) {
      return {
        tipo: 'fallo',
        motivo: 'No hay conexión o el servidor no responde',
        causa: esCorte(error) ? 'sin-respuesta' : 'sin-conexion'
      }
    }
    let json: unknown
    try {
      json = await res.json()
    } catch (error) {
      // El corte también puede llegar a mitad de la respuesta
      return {
        tipo: 'fallo',
        motivo: 'Respuesta no válida del servidor',
        causa: esCorte(error) ? 'sin-respuesta' : 'respuesta-no-valida'
      }
    }
    const r = typeof json === 'object' && json !== null ? (json as Record<string, unknown>) : null
    if (r?.ok === true) return { tipo: 'ok', respuesta: r }
    return { tipo: 'rechazado', motivo: motivoDeError(json) }
  } finally {
    clearTimeout(temporizador)
  }
}

// El último envío de la fila. El script no usa LockService: dos POST a la vez podrían escribir en la
// misma fila de la hoja, así que cada uno espera a que termine el anterior
let turno: Promise<unknown> = Promise.resolve()

/**
 * Envía un movimiento cuando le toque (nunca hay dos envíos a la vez en la app).
 * Efectos: un POST a la red.
 */
export function enviarMovimiento(payload: MovimientoEnvio): Promise<ResultadoEnvio> {
  const resultado = turno.then(() => hacerPost(payload))
  turno = resultado.catch(() => undefined) // un fallo inesperado no debe atascar la fila
  return resultado
}
