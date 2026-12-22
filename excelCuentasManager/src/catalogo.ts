// Catálogo de tipos y categorías. Lo sirve el Apps Script (GET first_load); se guarda en
// localStorage la última respuesta buena y hay una lista de reserva si no hay ninguna.
// Las pantallas leen `catalogoActual`; MainForm lo actualiza (composables/useCatalogoRemoto.ts).
import { shallowRef } from 'vue'

/** Una categoría tal como la envía el Apps Script. */
export interface Opcion {
  value: string // texto exacto que se envía como "tipoGasto"
  print: string // texto visible
}

/** Catálogo ya validado: "tipoGasto" de ingreso e inversión y categorías de gasto (nunca vacías). */
export interface Catalogo {
  ingreso: string
  inversion: string
  gastos: [Opcion, ...Opcion[]]
}

const CLAVE_CACHE = 'api-cuentas-catalogo'

/** Solo se usa si no hay copia guardada. La fuente principal es el backend. */
export const CATALOGO_RESERVA: Catalogo = {
  ingreso: 'Resumen ingresos',
  inversion: 'Resumen inversión',
  gastos: [
    { value: 'COMIDA', print: 'Comida' },
    { value: 'VIDA DIARIA', print: 'Vida diaria' },
    { value: 'COMIDAS FUERA', print: 'Comer fuera' },
    { value: 'TRANSPORTE', print: 'Transporte' },
    { value: 'HOGAR', print: 'Hogar' },
    { value: 'MENSUALIDADES', print: 'Mensualidades' },
    { value: 'OCIO', print: 'Ocio' },
    { value: 'CAPRICHOS', print: 'Caprichos' },
    { value: 'CACHARROS', print: 'Cacharros' },
    { value: 'SANIDAD', print: 'Sanidad' },
    { value: 'ROPA', print: 'Ropa' },
    { value: 'VIAJES', print: 'Viajes' },
    { value: 'REGALOS', print: 'Regalos' },
    { value: 'OTROS', print: 'Otros' }
  ]
}

/** Comprueba que un dato desconocido es un objeto (o array) y no null. También lo usa registros.ts. */
export function esObjeto(x: unknown): x is Record<string, unknown> {
  return typeof x === 'object' && x !== null
}

function esOpcion(x: unknown): x is Opcion {
  return esObjeto(x)
    && typeof x.value === 'string' && x.value !== ''
    && typeof x.print === 'string' && x.print !== ''
}

// Opciones del grupo con ese título, o null si falta, está vacío, mal formado o repite valores
function leerGrupo(data: unknown[], title: string): [Opcion, ...Opcion[]] | null {
  const grupo = data.find(g => esObjeto(g) && g.title === title)
  if (!esObjeto(grupo) || !Array.isArray(grupo.data)) return null
  const opciones: unknown[] = grupo.data
  if (!opciones.every(esOpcion)) return null
  if (new Set(opciones.map(o => o.value)).size !== opciones.length) return null
  const [primera, ...resto] = opciones
  return primera ? [primera, ...resto] : null
}

// Valida el "data" de la respuesta (o de la copia guardada)
function parsearCatalogo(data: unknown): Catalogo | null {
  if (!Array.isArray(data)) return null
  const gastos = leerGrupo(data, 'Gasto')
  const ingresos = leerGrupo(data, 'Ingresos')
  const ahorro = leerGrupo(data, 'Ahorro')
  if (!gastos || !ingresos || !ahorro) return null
  return { ingreso: ingresos[0].value, inversion: ahorro[0].value, gastos }
}

/**
 * Lee la última copia buena del catálogo (localStorage).
 * @returns el catálogo, o null si no hay copia o no es válida
 */
export function leerCatalogoGuardado(): Catalogo | null {
  try {
    return parsearCatalogo(JSON.parse(localStorage.getItem(CLAVE_CACHE) ?? 'null'))
  } catch {
    return null
  }
}

/**
 * Catálogo en uso, compartido por las dos pantallas. Al cargar la app sale de la copia guardada
 * o de la reserva. Es un shallowRef: para que la interfaz se entere hay que asignar `.value`
 * entero, no modificar lo de dentro.
 */
export const catalogoActual = shallowRef<Catalogo>(leerCatalogoGuardado() ?? CATALOGO_RESERVA)

// Por qué no se ha podido actualizar el catálogo
// - red: la petición no llegó (sin conexión, CORS…)
// - servidor: el doGet respondió { ok: false } (p. ej. token incorrecto); "mensaje" es su texto
// - formato: la respuesta no es JSON o no tiene la forma esperada
export type FalloCatalogo =
  | { motivo: 'red' }
  | { motivo: 'servidor'; mensaje: string }
  | { motivo: 'formato' }

/** Resultado de una descarga: el catálogo nuevo o el motivo del fallo. */
export type ResultadoCatalogo ={ ok: true; catalogo: Catalogo } | ({ ok: false } & FalloCatalogo)

/**
 * Pide el catálogo al Apps Script. Nunca lanza excepciones.
 * Efectos: un GET a la red (el token viaja en la URL) y, si la respuesta es válida, guarda la
 * copia en localStorage. Si falla, no toca la copia guardada.
 * @param endpoint URL del script
 * @param token token del usuario
 */
export async function descargarCatalogo(endpoint: string, token: string): Promise<ResultadoCatalogo> {
  const params = new URLSearchParams({ endpoint: 'first_load', token })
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
  if (json.ok !== true) {
    const mensaje = typeof json.message === 'string' ? json.message : 'Error desconocido'
    return { ok: false, motivo: 'servidor', mensaje }
  }

  const catalogo = parsearCatalogo(json.data)
  if (!catalogo) return { ok: false, motivo: 'formato' }
  try {
    localStorage.setItem(CLAVE_CACHE, JSON.stringify(json.data))
  } catch {
    // Sin espacio para la copia: se usa igualmente lo descargado
  }
  return { ok: true, catalogo }
}
