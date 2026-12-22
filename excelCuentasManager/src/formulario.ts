// Tipos y funciones puras del formulario de alta (pantalla Nuevo): tipo de movimiento, fecha
// elegida y cantidad escrita. No tocan la red ni localStorage.
import type { IconName } from './icons'

/** Tipo de movimiento elegido en el selector. */
export type Tipo = 'gasto' | 'ingreso' | 'inversion'

/** Opciones del selector de tipo. Las etiquetas son del cliente, no vienen del backend. */
export const tipos: { id: Tipo; label: string }[] = [
  { id: 'gasto', label: 'Gasto' },
  { id: 'ingreso', label: 'Ingreso' },
  { id: 'inversion', label: 'Inversión' }
]

/** Opción de fecha elegida. */
export type ModoFecha = 'hoy' | 'ayer' | 'otra'

/** Categoría de gasto lista para pintar. */
export interface CategoriaVista {
  value: string
  label: string
  icon: IconName
}

/** Fecha local en formato AAAA-MM-DD, el que usa <input type="date">. */
export function toInputDate(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}

/**
 * Fecha del movimiento según lo elegido.
 * El texto AAAA-MM-DD se trocea a mano: `new Date('AAAA-MM-DD')` lo interpretaría como UTC y
 * podría salir el día anterior.
 * @param modo Hoy, Ayer u Otra
 * @param fechaOtra valor del campo de fecha; solo se usa con "otra" y si no está vacío
 */
export function fechaSeleccionada(modo: ModoFecha, fechaOtra: string): Date {
  const d = new Date()
  if (modo === 'ayer') d.setDate(d.getDate() - 1)
  if (modo === 'otra' && fechaOtra) {
    const [y = d.getFullYear(), m = d.getMonth() + 1, day = d.getDate()] = fechaOtra.split('-').map(Number)
    return new Date(y, m - 1, day)
  }
  return d
}

/**
 * Convierte la cantidad escrita a número. Acepta coma o punto decimal.
 * @returns la cantidad redondeada a 2 decimales, o null si está vacía, no es un número o no es > 0
 */
export function parseCantidad(texto: string): number | null {
  const n = Number(texto.replace(',', '.').trim())
  return texto.trim() !== '' && Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : null
}
