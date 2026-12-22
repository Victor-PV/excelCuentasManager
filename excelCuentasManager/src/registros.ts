// Movimientos guardados en la hoja. Los sirve el Apps Script (GET records), un año entero cada
// vez, y se guarda una copia por año en localStorage para verlos al momento y sin conexión.
// También están aquí la suma y el formato de importes.
import type { Comparacion } from './calculos'
import { esObjeto, type FalloCatalogo } from './catalogo'
import type { InfoTipo } from './categorias'
import { MESES } from './config'
import type { IconName } from './icons'

/** Un movimiento tal como lo devuelve el script. "fila" es la fila de la hoja. */
export interface Movimiento {
  mes: string
  tipoGasto: string
  dia: number | null
  concepto: string
  cantidad: number
  fila: number
}

/** Movimiento listo para pintar: con nombre, icono, clase y una clave única para las listas. */
export type MovimientoVista =Movimiento & InfoTipo & { clave: string }

/** Total y número de movimientos de una categoría de gasto en el mes. */
export interface ResumenCategoria {
  value: string
  label: string
  icon: IconName
  total: number
  numero: number
  /** Frente al mes anterior; null si no hay con qué comparar. */
  comparacion: Comparacion | null
}

const claveCopia = (anio: number) => `api-cuentas-registros-${anio}`

function esMovimiento(x: unknown): x is Movimiento {
  return esObjeto(x)
    && typeof x.mes === 'string' && MESES.includes(x.mes)
    && typeof x.tipoGasto === 'string'
    && (x.dia === null || (typeof x.dia === 'number' && Number.isFinite(x.dia)))
    && typeof x.concepto === 'string'
    && typeof x.cantidad === 'number' && Number.isFinite(x.cantidad)
    && typeof x.fila === 'number'
}

// Valida los registros de la respuesta (o de la copia guardada)
function parsearMovimientos(x: unknown): Movimiento[] | null {
  if (!Array.isArray(x)) return null
  const lista: unknown[] = x
  return lista.every(esMovimiento) ? lista : null
}

/**
 * Lee la copia guardada de un año (localStorage).
 * @returns los movimientos, o null si no hay copia o no es válida
 */
export function leerRegistrosGuardados(anio: number): Movimiento[] | null {
  try {
    return parsearMovimientos(JSON.parse(localStorage.getItem(claveCopia(anio)) ?? 'null'))
  } catch {
    return null
  }
}

/** Resultado de una descarga: los movimientos o el motivo del fallo. */
export type ResultadoRegistros ={ ok: true; movimientos: Movimiento[] } | ({ ok: false } & FalloCatalogo)

/**
 * Pide al Apps Script todos los movimientos de un año. Nunca lanza excepciones.
 * Efectos: un GET a la red (el token viaja en la URL) y, si la respuesta es válida, guarda la
 * copia del año en localStorage. Si falla, no toca la copia guardada.
 */
export async function descargarRegistros(endpoint: string, token: string, anio: number): Promise<ResultadoRegistros> {
  const params = new URLSearchParams({ endpoint: 'records', anio: String(anio), token })
  let res: Response
  try {
    // Sin cabeceras, para evitar el preflight de CORS
    res = await fetch(`${endpoint}?${params}`)
  } catch {
    return { ok: false, motivo: 'red' }
  }

  let json: unknown
  try {
    json = await res.json()
  } catch {
    return { ok: false, motivo: 'formato' }
  }
  if (!esObjeto(json)) return { ok: false, motivo: 'formato' }
  if (json.ok === false) {
    const mensaje = typeof json.message === 'string' ? json.message : 'Error desconocido'
    return { ok: false, motivo: 'servidor', mensaje }
  }
  if (json.ok !== true || !esObjeto(json.data)) return { ok: false, motivo: 'formato' }

  const movimientos = parsearMovimientos(json.data.records)
  if (!movimientos) return { ok: false, motivo: 'formato' }
  try {
    localStorage.setItem(claveCopia(anio), JSON.stringify(movimientos))
  } catch {
    // Sin espacio para la copia: se usa igualmente lo descargado
  }
  return { ok: true, movimientos }
}

/** Suma las cantidades en céntimos para no arrastrar errores de decimales. */
export function sumar(lista: { cantidad: number }[]): number {
  return lista.reduce((total, m) => total + Math.round(m.cantidad * 100), 0) / 100
}

const formatoEuros = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' })

/** Importe con formato español, p. ej. "12,50 €". */
export function euros(n: number): string {
  return formatoEuros.format(n)
}
