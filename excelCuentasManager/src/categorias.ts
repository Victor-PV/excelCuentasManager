// Nombre, icono y clase de cada "tipoGasto", compartidos por Nuevo y Registros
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

export function iconoGasto(value: string): IconName {
  return ICONOS.get(value) ?? 'tag'
}

export type Clase = 'gasto' | 'ingreso' | 'inversion'

export interface InfoTipo {
  label: string
  icon: IconName
  clase: Clase
}

// Un "tipoGasto" que no está en el catálogo es un gasto, con su texto y el icono genérico
export function infoTipo(value: string, catalogo: Catalogo): InfoTipo {
  if (value === catalogo.ingreso) return { label: 'Ingresos', icon: 'ingreso', clase: 'ingreso' }
  if (value === catalogo.inversion) return { label: 'Inversión', icon: 'inversion', clase: 'inversion' }
  const gasto = catalogo.gastos.find(g => g.value === value)
  if (!gasto) return { label: value, icon: 'tag', clase: 'gasto' }
  return { label: gasto.print, icon: iconoGasto(value), clase: 'gasto' }
}

// Valor especial del filtro: "todas las categorías de gasto"
export const FILTRO_GASTOS = '*gastos'
