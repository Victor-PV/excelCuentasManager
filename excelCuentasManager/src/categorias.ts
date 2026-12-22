// Cómo se muestra cada "tipoGasto" (nombre, icono y clase: gasto, ingreso o inversión).
// Lo comparten las pantallas Nuevo y Registros. Los datos vienen de catalogo.ts.
import type { Catalogo } from './catalogo'
import type { IconName } from './icons'

// Icono según el "value"; los que no estén aquí usan el genérico
const ICONOS = new Map<string, IconName>([
  ['COMIDA', 'cart'],
  ['VIDA DIARIA', 'sun'],
  ['COMIDAS FUERA', 'cutlery'],
  ['TRANSPORTE', 'bus'],
  ['HOGAR', 'home'],
  ['MENSUALIDADES', 'repeat'],
  ['OCIO', 'gamepad'],
  ['CAPRICHOS', 'star'],
  ['CACHARROS', 'plug'],
  ['SANIDAD', 'health'],
  ['ROPA', 'shirt'],
  ['VIAJES', 'suitcase'],
  ['REGALOS', 'gift'],
  ['FORMACION', 'graduacion'],
  ['OTROS', 'box']
])

/**
 * Icono de una categoría de gasto.
 * @param value texto "tipoGasto" de la categoría
 * @returns el icono asignado, o el genérico `tag` si no tiene uno propio
 */
export function iconoGasto(value: string): IconName {
  return ICONOS.get(value) ?? 'tag'
}

/** Los tres grandes tipos de movimiento, sin tilde porque se usan en el código. */
export type Clase = 'gasto' | 'ingreso' | 'inversion'

/** Lo necesario para pintar un "tipoGasto". */
export interface InfoTipo {
  label: string
  icon: IconName
  clase: Clase
}

/**
 * Nombre, icono y clase de un "tipoGasto".
 * Uno que no esté en el catálogo (una categoría antigua o escrita a mano en la hoja) se trata
 * como gasto, con su propio texto y el icono genérico.
 * @param value texto "tipoGasto"
 * @param catalogo catálogo en uso
 */
export function infoTipo(value: string, catalogo: Catalogo): InfoTipo {
  if (value === catalogo.ingreso) return { label: 'Ingresos', icon: 'ingreso', clase: 'ingreso' }
  if (value === catalogo.inversion) return { label: 'Inversión', icon: 'inversion', clase: 'inversion' }
  const gasto = catalogo.gastos.find(g => g.value === value)
  if (!gasto) return { label: value, icon: 'tag', clase: 'gasto' }
  return { label: gasto.print, icon: iconoGasto(value), clase: 'gasto' }
}

/** Valor especial del filtro de Registros: "todas las categorías de gasto". No es un "tipoGasto" real. */
export const FILTRO_GASTOS = '*gastos'
