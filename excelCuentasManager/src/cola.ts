// Cola de movimientos que aún no consta que estén en la hoja: el que se está enviando desde el
// formulario, los pendientes (sin conexión) y los rechazados al reintentarlos.
// Se guarda en localStorage (formato en .claude/knowledge/contracts.md). Sin Vue: cada función lee
// lo guardado en ese momento y lo reescribe, así no se pisa lo que haya cambiado otra pestaña.
// El token NO se guarda aquí: al reenviar se usa el que haya.
import { MESES } from './config'

/** Clave de localStorage de la cola. No renombrar: se perderían los movimientos sin enviar. */
export const CLAVE_COLA = 'api-cuentas-pendientes'

/** Los datos confirmados de un movimiento (lo que se envía, sin el token). */
export interface DatosMovimiento {
  anio: number
  mes: string
  dia: number
  tipoGasto: string
  concepto: string
  cantidad: number
}

/**
 * Por qué no se pudo enviar: la petición no llegó, se cortó esperando la respuesta, o llegó una
 * respuesta que no es JSON.
 */
export type CausaFallo = 'sin-conexion' | 'sin-respuesta' | 'respuesta-no-valida'

/** Un movimiento en la cola. */
export interface MovimientoEnCola extends DatosMovimiento {
  /** Solo para identificarlo dentro de la app; no se envía. */
  id: string
  /** null = pendiente de enviar; un texto = rechazado al reintentarlo, con ese motivo. */
  motivo: string | null
  /**
   * Último intento fallido de un pendiente. Falta si nunca se ha intentado y en las colas guardadas
   * antes de que existiera: en los dos casos cuenta como 'sin-conexion'. A propósito no se valida al
   * leer, para no perder un movimiento por este dato.
   */
  causa?: CausaFallo
}

function esMovimientoEnCola(x: unknown): x is MovimientoEnCola {
  if (typeof x !== 'object' || x === null) return false
  const m = x as Record<string, unknown>
  return typeof m.id === 'string' && m.id !== ''
    && typeof m.mes === 'string' && MESES.includes(m.mes)
    && typeof m.tipoGasto === 'string'
    && typeof m.concepto === 'string'
    && Number.isFinite(m.anio)
    && Number.isFinite(m.dia)
    && Number.isFinite(m.cantidad)
    && (m.motivo === null || typeof m.motivo === 'string')
}

/**
 * Lo guardado, en orden de llegada. Nunca lanza: lo que no sea válido se ignora.
 */
export function leerCola(): MovimientoEnCola[] {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(CLAVE_COLA) ?? '[]')
    return Array.isArray(data) ? data.filter(esMovimientoEnCola) : []
  } catch {
    return []
  }
}

// false si el navegador no deja escribir (sin espacio)
function escribirCola(lista: MovimientoEnCola[]): boolean {
  try {
    if (lista.length) localStorage.setItem(CLAVE_COLA, JSON.stringify(lista))
    else localStorage.removeItem(CLAVE_COLA)
    return true
  } catch {
    return false
  }
}

/**
 * Añade un movimiento pendiente al final de la cola.
 * @param datos se copian solo los campos de DatosMovimiento (el token, si viene, se descarta)
 * @returns su `id`, o null si no se ha podido guardar
 */
export function anadirACola(datos: DatosMovimiento): string | null {
  const nuevo: MovimientoEnCola = {
    // No se usa crypto.randomUUID porque no existe al abrir la app por http (pruebas en red local)
    id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    anio: datos.anio,
    mes: datos.mes,
    dia: datos.dia,
    tipoGasto: datos.tipoGasto,
    concepto: datos.concepto,
    cantidad: datos.cantidad,
    motivo: null
  }
  const id = nuevo.id
  // Si no pasa la validación se perdería al releer: mejor decir que no se ha guardado
  if (!esMovimientoEnCola(nuevo)) return null
  return escribirCola([...leerCola(), nuevo]) ? id : null
}

/** Quita un movimiento (enviado o descartado). */
export function quitarDeCola(id: string): void {
  escribirCola(leerCola().filter(m => m.id !== id))
}

/** Deja un movimiento como rechazado, con su motivo. */
export function marcarRechazado(id: string, motivo: string): void {
  escribirCola(leerCola().map(m => (m.id === id ? { ...m, motivo } : m)))
}

/** Deja un movimiento como pendiente (aunque estuviera rechazado), con la causa del fallo. */
export function anotarFallo(id: string, causa: CausaFallo): void {
  escribirCola(leerCola().map(m => (m.id === id ? { ...m, motivo: null, causa } : m)))
}
