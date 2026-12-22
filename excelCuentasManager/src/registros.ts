// Movimientos de un año: los sirve el Apps Script (GET records) y se guarda una copia por año
import { esObjeto, type FalloCatalogo } from './catalogo'
import type { InfoTipo } from './categorias'
import { MESES } from './config'
import type { IconName } from './icons'

export interface Movimiento {
  mes: string
  tipoGasto: string
  dia: number | null
  concepto: string
  cantidad: number
  fila: number
}

export type MovimientoVista = Movimiento & InfoTipo & { clave: string }

export interface ResumenCategoria {
  value: string
  label: string
  icon: IconName
  total: number
  numero: number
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

export function leerRegistrosGuardados(anio: number): Movimiento[] | null {
  try {
    return parsearMovimientos(JSON.parse(localStorage.getItem(claveCopia(anio)) ?? 'null'))
  } catch {
    return null
  }
}

export type ResultadoRegistros = { ok: true; movimientos: Movimiento[] } | ({ ok: false } & FalloCatalogo)

// Si falla, no toca la copia guardada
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

// Suma en céntimos para no arrastrar decimales
export function sumar(lista: { cantidad: number }[]): number {
  return lista.reduce((total, m) => total + Math.round(m.cantidad * 100), 0) / 100
}

const formatoEuros = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' })

export function euros(n: number): string {
  return formatoEuros.format(n)
}
