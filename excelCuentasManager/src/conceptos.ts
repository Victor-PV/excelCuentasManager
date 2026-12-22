// Conceptos ya usados en este dispositivo, para el desplegable del campo Concepto (pantalla Nuevo).
// Se guardan en localStorage (formato en .claude/knowledge/contracts.md). Sin Vue: cada función lee
// lo guardado en ese momento. Si localStorage falla, simplemente no hay sugerencias.
import { normalizar } from './busqueda'
import { esObjeto, type Catalogo } from './catalogo'
import { infoTipo } from './categorias'
import { MESES } from './config'
import { tipos, type Tipo } from './formulario'
import type { Movimiento } from './registros'

const CLAVE_CONCEPTOS = 'api-cuentas-conceptos'
const CLAVE_RELLENADOS = 'api-cuentas-conceptos-rellenados' // el relleno desde la hoja se hace una vez
const MAXIMO_CONCEPTOS = 500
const MAXIMO_SUGERENCIAS = 5

/** Un concepto de la lista. Dos son el mismo si coinciden al pasarlos por normalizar(). */
export interface Concepto {
  /** El último texto escrito. */
  texto: string
  /** El último "tipoGasto" con el que se usó. */
  tipoGasto: string
  veces: number
  /** Último uso, en milisegundos (Date.now()). */
  ultimo: number
}

function esConcepto(x: unknown): x is Concepto {
  return esObjeto(x)
    && typeof x.texto === 'string' && x.texto !== ''
    && typeof x.tipoGasto === 'string'
    && typeof x.veces === 'number' && Number.isFinite(x.veces)
    && typeof x.ultimo === 'number' && Number.isFinite(x.ultimo)
}

/** La lista guardada. Nunca lanza: lo que no sea válido se ignora. */
export function leerConceptos(): Concepto[] {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(CLAVE_CONCEPTOS) ?? '[]')
    return Array.isArray(data) ? data.filter(esConcepto) : []
  } catch {
    return []
  }
}

// Al pasarse del máximo se quitan los que llevan más tiempo sin usarse.
// false si el navegador no deja escribir
function guardar(lista: Concepto[]): boolean {
  const recortada = lista.length > MAXIMO_CONCEPTOS
    ? [...lista].sort((a, b) => b.ultimo - a.ultimo).slice(0, MAXIMO_CONCEPTOS)
    : lista
  try {
    localStorage.setItem(CLAVE_CONCEPTOS, JSON.stringify(recortada))
    return true
  } catch {
    return false
  }
}

/** Apunta un uso: se llama una vez por movimiento guardado cuyo concepto escribió el usuario. */
export function anotarConcepto(texto: string, tipoGasto: string): void {
  const limpio = texto.trim()
  const clave = normalizar(limpio)
  if (!clave) return
  const lista = leerConceptos()
  const previo = lista.find(c => normalizar(c.texto) === clave)
  const nuevo = { texto: limpio, tipoGasto, veces: (previo?.veces ?? 0) + 1, ultimo: Date.now() }
  guardar([nuevo, ...lista.filter(c => c !== previo)])
}

/** Quita un concepto de la lista (la ✕ del desplegable). */
export function borrarConcepto(texto: string): void {
  const clave = normalizar(texto)
  guardar(leerConceptos().filter(c => normalizar(c.texto) !== clave))
}

// El concepto que pone la app cuando se deja vacío (ver conceptoPorDefecto en MainForm.vue)
function nombrePorDefecto(tipoGasto: string, catalogo: Catalogo): string {
  const { clase, label } = infoTipo(tipoGasto, catalogo)
  return clase === 'gasto' ? label : tipos.find(t => t.id === clase)!.label
}

function yaRellenado(): boolean {
  try {
    return localStorage.getItem(CLAVE_RELLENADOS) !== null
  } catch {
    return true
  }
}

/**
 * Relleno inicial con los movimientos de la hoja. Solo actúa una vez: deja una marca al terminar.
 * No borra ni repite lo que ya hubiera: de un concepto ya apuntado se conservan texto, categoría y
 * fecha, y "veces" es el mayor de los dos recuentos (sumarlos contaría doble).
 * @param anios movimientos descargados correctamente, todos los años de una vez
 * @param catalogo catálogo en uso, para no añadir los nombres por defecto
 */
export function rellenarConceptos(anios: { anio: number; movimientos: Movimiento[] }[], catalogo: Catalogo): void {
  if (yaRellenado()) return
  const ahora = Date.now()
  const hoja = new Map<string, Concepto>() // por concepto normalizado
  for (const { anio, movimientos } of anios) {
    for (const m of movimientos) {
      const texto = m.concepto.trim()
      const clave = normalizar(texto)
      if (!clave || clave === normalizar(nombrePorDefecto(m.tipoGasto, catalogo))) continue
      // Un movimiento apuntado con fecha futura no debe contar como más reciente que hoy
      const fecha = Math.min(new Date(anio, MESES.indexOf(m.mes), m.dia ?? 1).getTime(), ahora)
      const previo = hoja.get(clave)
      const veces = (previo?.veces ?? 0) + 1
      if (previo && previo.ultimo > fecha) previo.veces = veces
      else hoja.set(clave, { texto, tipoGasto: m.tipoGasto, veces, ultimo: fecha })
    }
  }
  const propios = leerConceptos().map(c => {
    const clave = normalizar(c.texto)
    const deLaHoja = hoja.get(clave)
    hoja.delete(clave)
    return deLaHoja ? { ...c, veces: Math.max(c.veces, deLaHoja.veces) } : c
  })
  if (!guardar([...propios, ...hoja.values()])) return
  try {
    localStorage.setItem(CLAVE_RELLENADOS, '1')
  } catch {
    // Sin marca se repetirá otra vez, sin duplicar nada
  }
}

/**
 * Lo que ofrece el desplegable: del tipo elegido, los que contienen lo escrito, primero los más
 * usados y a igualdad el más reciente. Una categoría que ya no está en el catálogo cuenta como gasto.
 * @param consulta lo escrito, ya pasado por normalizar()
 */
export function sugerir(lista: Concepto[], consulta: string, tipo: Tipo, catalogo: Catalogo): Concepto[] {
  return lista
    .filter(c => infoTipo(c.tipoGasto, catalogo).clase === tipo && normalizar(c.texto).includes(consulta))
    .sort((a, b) => b.veces - a.veces || b.ultimo - a.ultimo)
    .slice(0, MAXIMO_SUGERENCIAS)
}
