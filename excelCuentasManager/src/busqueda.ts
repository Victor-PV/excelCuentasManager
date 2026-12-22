// Búsqueda por texto en los movimientos: normalizar, comprobar si un movimiento coincide, partir
// un texto para resaltar la coincidencia y agrupar por mes. Son funciones puras.
import { MESES } from './config'
import { sumar, type MovimientoVista } from './registros'

/** Con menos caracteres saldría casi todo: no se busca. */
export const MINIMO_LETRAS = 2

// Tildes, diéresis, cedilla... una vez separadas de su letra con NFD
const MARCAS = /[\u0300-\u036f]/g

const ENIE = '\u00f1' // ñ: en español es una letra, no una n con tilde
const VIRGULILLA = '\u0303' // la marca de la ñ cuando viene separada de la n

// Texto preparado para comparar y, para cada uno de sus caracteres, el tramo del original del
// que sale. Hace falta porque al quitar tildes la longitud puede cambiar ("é" puede venir como
// uno o dos caracteres) y los índices de un texto no valen en el otro
function normalizarConMapa(original: string) {
  let texto = ''
  const inicios: number[] = []
  const finales: number[] = []
  let posicion = 0
  for (const letra of original) {
    const fin = posicion + letra.length
    const minuscula = letra.toLowerCase()
    // La ñ se deja entera: al descomponerla con NFD se quedaría en n
    const limpia = /\s/.test(letra) ? ' '
      : minuscula === ENIE ? ENIE
      : minuscula.normalize('NFD').replace(MARCAS, '')
    if (minuscula === VIRGULILLA && texto.endsWith('n')) {
      // ñ escrita como n + virgulilla: se junta en una sola letra
      texto = `${texto.slice(0, -1)}${ENIE}`
      finales[finales.length - 1] = fin
    } else if (limpia === '' || (limpia === ' ' && texto.endsWith(' '))) {
      // Una tilde suelta o un espacio repetido: forma parte del carácter anterior
      if (finales.length) finales[finales.length - 1] = fin
    } else {
      for (let i = 0; i < limpia.length; i++) {
        inicios.push(posicion)
        finales.push(fin)
      }
      texto += limpia
    }
    posicion = fin
  }
  return { texto, inicios, finales }
}

/** Sin mayúsculas, sin tildes ni diéresis (la ñ se conserva) y sin espacios de sobra. */
export function normalizar(texto: string): string {
  return normalizarConMapa(texto).texto.trim()
}

/**
 * Si el concepto o el nombre visible de la categoría contienen lo buscado.
 * @param consulta texto buscado, ya pasado por normalizar()
 */
export function coincide(movimiento: { concepto: string; label: string }, consulta: string): boolean {
  return normalizar(movimiento.concepto).includes(consulta) || normalizar(movimiento.label).includes(consulta)
}

/**
 * Parte un texto en [antes, coincidencia, después] para resaltarlo, conservando sus tildes y
 * mayúsculas. Solo la primera aparición.
 * @param consulta texto buscado, ya pasado por normalizar()
 * @returns [texto, '', ''] si no aparece
 */
export function partirCoincidencia(texto: string, consulta: string): [string, string, string] {
  const limpio = normalizarConMapa(texto)
  const i = consulta ? limpio.texto.indexOf(consulta) : -1
  if (i === -1) return [texto, '', '']
  const desde = limpio.inicios[i] ?? 0
  const hasta = limpio.finales[i + consulta.length - 1] ?? texto.length
  return [texto.slice(0, desde), texto.slice(desde, hasta), texto.slice(hasta)]
}

/** Suma solo si todos son del mismo tipo; si no (o no hay ninguno), null: no tendría sentido. */
export function sumaSiUnTipo(lista: MovimientoVista[]): number | null {
  return new Set(lista.map(m => m.clase)).size === 1 ? sumar(lista) : null
}

/** Los resultados de un mes. */
export interface GrupoMes {
  /** 0-11 */
  mes: number
  movimientos: MovimientoVista[]
  /** null si el mes mezcla tipos. */
  suma: number | null
}

// Para que los movimientos sin día queden al final del mes
const SIN_DIA = -Number.MAX_SAFE_INTEGER

/**
 * Agrupa por mes, de diciembre a enero, solo los meses con algo. Dentro del mes, lo más reciente
 * arriba (en un mismo día, al revés que en la hoja, como en la lista del mes) y sin día al final.
 */
export function agruparPorMes(lista: MovimientoVista[]): GrupoMes[] {
  return MESES.map((abreviatura, mes) => {
    const movimientos = lista
      .filter(m => m.mes === abreviatura)
      .reverse()
      .sort((a, b) => (b.dia ?? SIN_DIA) - (a.dia ?? SIN_DIA))
    return { mes, movimientos, suma: sumaSiUnTipo(movimientos) }
  })
    .filter(g => g.movimientos.length > 0)
    .reverse()
}
