// Cuentas de la pantalla Registros: balance, % de ahorro y comparación con el mes anterior.
// Son funciones puras: no leen estado, ni la red, ni localStorage.
import type { Clase } from './categorias'

/** Color de una comparación: verde (bueno), rojo (malo) o gris (neutro). */
export type Tono = 'bueno' | 'malo' | 'neutro'

/** Texto de una comparación con el mes anterior y su color. */
export interface Comparacion {
  texto: string
  tono: Tono
}

const NOMBRES_MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']

/**
 * Nombre de un mes en minúscula.
 * @param mes 0-11
 */
export function nombreMes(mes: number): string {
  return NOMBRES_MES[mes] ?? ''
}

/** Balance = ingresos − gastos − inversión. Se resta en céntimos para no arrastrar decimales. */
export function calcularBalance(ingresos: number, gastos: number, inversion: number): number {
  return (Math.round(ingresos * 100) - Math.round(gastos * 100) - Math.round(inversion * 100)) / 100
}

/**
 * % de ahorro = (ingresos − gastos) / ingresos. La inversión no resta: cuenta como ahorro.
 * @returns el porcentaje entero (negativo si se gasta más de lo que entra), o null sin ingresos
 */
export function porcentajeAhorro(ingresos: number, gastos: number): number | null {
  if (ingresos <= 0) return null
  return Math.round(((ingresos - gastos) / ingresos) * 100)
}

/**
 * Hasta qué día se compara el mes mostrado con el anterior. El mes en curso está a medias, así
 * que se compara solo hasta hoy; uno cerrado, entero.
 * @param mes 0-11
 * @returns el día de hoy (mes en curso), Infinity (mes cerrado) o null (mes futuro: no se compara)
 */
export function diaDeCorte(anio: number, mes: number, hoy: Date): number | null {
  const mesesDeDistancia = (anio - hoy.getFullYear()) * 12 + mes - hoy.getMonth()
  if (mesesDeDistancia > 0) return null
  return mesesDeDistancia === 0 ? hoy.getDate() : Infinity
}

/**
 * Movimientos hasta un día del mes, incluido. Los que no tienen día cuentan siempre: ya están
 * apuntados y forman parte del total del mes.
 */
export function hastaDia<T extends { dia: number | null }>(lista: T[], corte: number): T[] {
  return lista.filter(m => m.dia === null || m.dia <= corte)
}

/**
 * Variación de un total frente al del mes anterior. En gastos subir es malo; en ingresos, bueno;
 * la inversión es neutra.
 * @returns p. ej. { texto: '▼ 13 %', tono: 'bueno' }, o null si el anterior es 0 o menos
 */
export function variacion(actual: number, anterior: number, clase: Clase): Comparacion | null {
  if (anterior <= 0) return null
  const porcentaje = Math.round(((actual - anterior) / anterior) * 100)
  if (porcentaje === 0) return { texto: '= 0 %', tono: 'neutro' }
  const sube = porcentaje > 0
  const texto = `${sube ? '▲' : '▼'} ${Math.abs(porcentaje)} %`
  if (clase === 'inversion') return { texto, tono: 'neutro' }
  // Es bueno que suban los ingresos y que bajen los gastos
  return { texto, tono: sube === (clase === 'ingreso') ? 'bueno' : 'malo' }
}
