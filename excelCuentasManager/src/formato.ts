// Formato de importes de toda la app: "1.450,00" y "1.450,00 €".
//
// No se usa Intl.NumberFormat('es-ES') tal cual porque en español solo separa los miles a partir
// de cinco cifras ("1450,00 €" pero "14.500,00 €"), y en una app de cuentas, con importes uno
// debajo de otro, se lee peor. La opción que lo arreglaría (useGrouping: 'always') no está en los
// tipos de ES2020 que usa el proyecto ni en navegadores algo antiguos, así que se formatea aquí:
// el resultado es el mismo en cualquier móvil.

/**
 * Importe sin símbolo, con punto de miles y dos decimales: 1450 → "1.450,00", -3.5 → "-3,50".
 * Redondea a céntimos; un valor que redondea a 0 sale sin signo ("0,00").
 */
export function importe(n: number): string {
  const centimos = Math.round(Math.abs(n) * 100)
  const entero = Math.floor(centimos / 100).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')
  const decimales = (centimos % 100).toString().padStart(2, '0')
  const signo = n < 0 && centimos !== 0 ? '-' : ''
  return `${signo}${entero},${decimales}`
}

/**
 * Importe con el símbolo del euro detrás, separado por un espacio que no se parte de línea
 * (como hace Intl en español): 1450 → "1.450,00 €".
 */
export function euros(n: number): string {
  return `${importe(n)}\u00a0€`
}
