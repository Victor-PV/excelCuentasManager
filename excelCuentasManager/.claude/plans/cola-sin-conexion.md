# Plan: Guardar sin conexión (cola de envíos pendientes)

Requisitos: .claude/requirements/mejoras-diarias.md, sección "## 6". Manda la subsección "### Decisiones para implementar (2026-12-22)".

## Instrucciones para el worker

- Proyecto: `D:\Desarrollo\excelCuentasManager\excelCuentasManager` (rama `develop`). **No hacer commit ni cambiar de rama.** No parar el servidor de desarrollo (puerto 5173).
- Hay cambios sin commitear que **se conservan**: comentarios en `src/composables/useEnvio.ts` (ahora se mudan a `src/envio.ts`, copiados en el paso 1) y un párrafo de `.claude/knowledge/contracts.md` sobre la errata `messsage`.
- Sigue los pasos en orden. El build solo tiene que pasar al terminar el paso 12 (entre medias habrá errores de tipos esperados).

## Solución elegida

- `src/envio.ts` (sin Vue): **único sitio que hace el POST**. Clasifica en `ok` / `rechazado` / `fallo` y **pone los envíos en fila** (nunca dos a la vez, porque el script no tiene `LockService`). Corte a los 60 s para que una petición colgada no bloquee la cola.
- `src/cola.ts` (sin Vue): lee y escribe la cola en `localStorage`, validada. Cada cambio relee y reescribe (no hay copia en memoria que pueda pisar lo de otra pestaña). El token **no** se guarda en la cola.
- `src/composables/useCola.ts`: estado reactivo compartido (a nivel de módulo), reintentos y una sola tanda a la vez.
- **Al confirmar, el movimiento se guarda primero en la cola y después se envía.** Así no se pierde si se cierra la app durante "Enviando…".
- Interfaz: franja azul "N pendientes · Ver" en Nuevo y en Registros, diálogo con la cola, tarjeta azul "Guardado en el móvil" y un bloque aparte "Sin guardar en la hoja" encima de la lista de Movimientos.

Decisiones de detalle ya tomadas (no reabrir):

- Mientras dura el envío del formulario, su copia en la cola está marcada en memoria (`enDirecto`): las tandas no la cogen y la interfaz no la muestra (ni franja, ni diálogo, ni Registros).
- Si el servidor **rechaza** un envío normal, la copia se quita de la cola: tarjeta roja y el formulario **conserva** concepto y cantidad (como hoy).
- Solo queda como "No guardado" un movimiento que ya estaba en la cola y se rechaza al enviarlo desde ella.
- "Reintentar" (manual) envía pendientes **y** rechazados.
- En una tanda, un rechazado no para a los siguientes; un fallo de red o JSON sí para la tanda (se conserva el orden).
- Al enviar un pendiente no hay aviso nuevo: baja el contador y la franja desaparece.
- En Registros, los pendientes van en un bloque propio (no dentro de los días, para no mezclarse con sus totales) y el filtro no los oculta.

Alternativas descartadas:
- Meter los pendientes en `movimientos` del año con una marca: habría que excluirlos en cada cálculo.
- IndexedDB o Background Sync: innecesarios para unos pocos movimientos y con la app abierta.
- Dejar el POST dentro de `useEnvio.ts`: crearía un import circular entre `useEnvio` y `useCola`.

## Contratos que no se pueden romper

- El cuerpo del POST es exactamente `{ token, anio, mes, dia, tipoGasto, concepto, cantidad }`. **Nunca** viajan `id` ni `motivo`.
- El POST va **sin** cabecera `Content-Type`.
- Valores de `tipoGasto` y `mes` sin cambios.
- `localStorage['api-cuentas-token']` no se renombra.
- Clave nueva: `localStorage['api-cuentas-pendientes']`.
- Cada pantalla (`MainForm.vue`, `RegistrosView.vue`) sigue teniendo **un único elemento raíz** (`Transition` en App.vue).

## No tocar

`src/App.vue`, `src/catalogo.ts`, `src/categorias.ts`, `src/config.ts`, `src/registros.ts`, `src/calculos.ts`, `src/busqueda.ts`, `src/composables/useRegistros.ts`, `useResumenMes.ts`, `useResumenAnio.ts`, `useBusqueda.ts`, `useDeslizar.ts`, `useToken.ts`, `useCatalogoRemoto.ts`, `vite.config.ts`, `src/estilos/*`, `src/style.css`, `package.json`.

El gesto de deslizar no necesita cambios: `useDeslizar.ts` ya excluye todo `<dialog>`, y la franja y el bloque de pendientes no son desplazables ni tienen nada que arrastrar (no llevan `data-no-deslizar`).

## Pasos

### 1. Crear `src/envio.ts`

Contenido completo:

```ts
// El envío por red de un movimiento. Es el ÚNICO sitio que hace el POST: lo usan el envío normal
// (composables/useEnvio.ts) y la cola sin conexión (composables/useCola.ts). El formato de lo que
// se envía está en .claude/knowledge/contracts.md.
import { ENDPOINT } from './config'

/** Lo que se envía al Apps Script. No cambiar nombres ni tipos sin cambiar también el script. */
export interface MovimientoEnvio {
  token: string
  anio: number
  mes: string
  dia: number
  tipoGasto: string
  concepto: string
  cantidad: number
}

/**
 * Motivo de un envío rechazado, para la tarjeta de error. El Apps Script no responde siempre igual:
 * - `{ ok: false, error }` si el token es incorrecto o no encuentra dónde escribir;
 * - `{ status: 'error', messsage }` (con tres "s": errata ya corregida en el script, se sigue
 *   aceptando por si se despliega una versión antigua) si falla por dentro, p. ej.
 *   si no existe la pestaña del año;
 * - `{ message }`: lo que manda ahora el script en ese caso, con la errata corregida (y lo que usa
 *   el GET para sus errores).
 * Se acepta cualquiera y se quita el "Error: " que añade el script delante. Nunca devuelve
 * "undefined": si no hay motivo, lo dice.
 */
export function motivoDeError(json: unknown): string {
  if (typeof json === 'object' && json !== null) {
    const r = json as Record<string, unknown>
    const motivo = [r.error, r.messsage, r.message].find(m => typeof m === 'string' && m.trim() !== '')
    if (typeof motivo === 'string') return motivo.replace(/^Error:\s*/, '').trim()
  }
  return 'El servidor no ha dicho por qué'
}

/**
 * Qué ha pasado con un envío:
 * - `ok`: guardado; `respuesta` es el JSON del servidor.
 * - `rechazado`: el servidor ha respondido que no lo guarda. Reintentar solo no sirve.
 * - `fallo`: no ha llegado respuesta o no es JSON. Se puede reintentar (puede que sí se guardara:
 *   no se controlan duplicados, ver decisions.md).
 */
export type ResultadoEnvio =
  | { tipo: 'ok'; respuesta: Record<string, unknown> }
  | { tipo: 'rechazado'; motivo: string }
  | { tipo: 'fallo'; motivo: string }

// Sin límite, una petición colgada (mala cobertura) dejaría parada la fila de envíos
const ESPERA_MAXIMA = 60_000

async function hacerPost(payload: MovimientoEnvio): Promise<ResultadoEnvio> {
  const corte = new AbortController()
  const temporizador = setTimeout(() => corte.abort(), ESPERA_MAXIMA)
  try {
    let res: Response
    try {
      // Sin cabecera Content-Type a propósito: el cuerpo viaja como text/plain y así el navegador
      // no hace la petición previa (preflight) de CORS, que Apps Script no admite
      res = await fetch(ENDPOINT, { method: 'POST', body: JSON.stringify(payload), signal: corte.signal })
    } catch {
      return { tipo: 'fallo', motivo: 'No hay conexión o el servidor no responde' }
    }
    let json: unknown
    try {
      json = await res.json()
    } catch {
      return { tipo: 'fallo', motivo: 'Respuesta no válida del servidor' }
    }
    const r = typeof json === 'object' && json !== null ? (json as Record<string, unknown>) : null
    if (r?.ok === true) return { tipo: 'ok', respuesta: r }
    return { tipo: 'rechazado', motivo: motivoDeError(json) }
  } finally {
    clearTimeout(temporizador)
  }
}

// El último envío de la fila. El script no usa LockService: dos POST a la vez podrían escribir en la
// misma fila de la hoja, así que cada uno espera a que termine el anterior
let turno: Promise<unknown> = Promise.resolve()

/**
 * Envía un movimiento cuando le toque (nunca hay dos envíos a la vez en la app).
 * Efectos: un POST a la red.
 */
export function enviarMovimiento(payload: MovimientoEnvio): Promise<ResultadoEnvio> {
  const resultado = turno.then(() => hacerPost(payload))
  turno = resultado.catch(() => undefined) // un fallo inesperado no debe atascar la fila
  return resultado
}
```

- Comprobación: el archivo existe y no importa nada de `vue`.

### 2. Crear `src/cola.ts`

```ts
// Cola de movimientos que aún no consta que estén en la hoja: el que se está enviando desde el
// formulario, los pendientes (sin conexión) y los rechazados al reintentarlos.
// Se guarda en localStorage (formato en .claude/knowledge/contracts.md). Sin Vue: cada función lee
// lo guardado en ese momento y lo reescribe, así no se pisa lo que haya cambiado otra pestaña.
// El token NO se guarda aquí: al reenviar se usa el que haya.
import { MESES } from './config'

/** Clave de localStorage de la cola. No renombrar: se perderían los movimientos sin enviar. */
export const CLAVE_COLA = 'api-cuentas-pendientes'

/** Los datos confirmados de un movimiento (lo que se envía, sin el token). */
export interface DatosMovimiento {
  anio: number
  mes: string
  dia: number
  tipoGasto: string
  concepto: string
  cantidad: number
}

/** Un movimiento en la cola. */
export interface MovimientoEnCola extends DatosMovimiento {
  /** Solo para identificarlo dentro de la app; no se envía. */
  id: string
  /** null = pendiente de enviar; un texto = rechazado al reintentarlo, con ese motivo. */
  motivo: string | null
}

function esMovimientoEnCola(x: unknown): x is MovimientoEnCola {
  if (typeof x !== 'object' || x === null) return false
  const m = x as Record<string, unknown>
  return typeof m.id === 'string' && m.id !== ''
    && typeof m.mes === 'string' && MESES.includes(m.mes)
    && typeof m.tipoGasto === 'string'
    && typeof m.concepto === 'string'
    && Number.isFinite(m.anio)
    && Number.isFinite(m.dia)
    && Number.isFinite(m.cantidad)
    && (m.motivo === null || typeof m.motivo === 'string')
}

/**
 * Lo guardado, en orden de llegada. Nunca lanza: lo que no sea válido se ignora.
 */
export function leerCola(): MovimientoEnCola[] {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(CLAVE_COLA) ?? '[]')
    return Array.isArray(data) ? data.filter(esMovimientoEnCola) : []
  } catch {
    return []
  }
}

// false si el navegador no deja escribir (sin espacio)
function escribirCola(lista: MovimientoEnCola[]): boolean {
  try {
    if (lista.length) localStorage.setItem(CLAVE_COLA, JSON.stringify(lista))
    else localStorage.removeItem(CLAVE_COLA)
    return true
  } catch {
    return false
  }
}

/**
 * Añade un movimiento pendiente al final de la cola.
 * @param datos se copian solo los campos de DatosMovimiento (el token, si viene, se descarta)
 * @returns su `id`, o null si no se ha podido guardar
 */
export function anadirACola(datos: DatosMovimiento): string | null {
  const nuevo: MovimientoEnCola = {
    // No se usa crypto.randomUUID porque no existe al abrir la app por http (pruebas en red local)
    id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    anio: datos.anio,
    mes: datos.mes,
    dia: datos.dia,
    tipoGasto: datos.tipoGasto,
    concepto: datos.concepto,
    cantidad: datos.cantidad,
    motivo: null
  }
  const id = nuevo.id
  // Si no pasa la validación se perdería al releer: mejor decir que no se ha guardado
  if (!esMovimientoEnCola(nuevo)) return null
  return escribirCola([...leerCola(), nuevo]) ? id : null
}

/** Quita un movimiento (enviado o descartado). */
export function quitarDeCola(id: string): void {
  escribirCola(leerCola().filter(m => m.id !== id))
}

/** Deja un movimiento como rechazado, con su motivo. */
export function marcarRechazado(id: string, motivo: string): void {
  escribirCola(leerCola().map(m => (m.id === id ? { ...m, motivo } : m)))
}
```

- Comprobación: no importa nada de `vue`.

### 3. Crear `src/composables/useCola.ts`

```ts
// Estado de la cola sin conexión y sus reintentos. El estado está a nivel de módulo: hay uno solo,
// compartido por Nuevo y Registros. La cola guardada está en cola.ts y el POST en envio.ts.
//
// El formulario guarda aquí cada movimiento ANTES de enviarlo, por si se cierra la app a mitad.
// Se reintenta al abrir la app, al volver a ella, al volver la red, después de un envío correcto y
// con el botón "Reintentar". Con la app cerrada no se envía nada. Nunca hay dos tandas a la vez.
// Límite conocido: con la app abierta en dos pestañas, cada una puede enviar el mismo pendiente.
import { computed, ref, shallowRef } from 'vue'
import { catalogoActual } from '../catalogo'
import { infoTipo, type InfoTipo } from '../categorias'
import {
  anadirACola,
  CLAVE_COLA,
  leerCola,
  marcarRechazado,
  quitarDeCola,
  type DatosMovimiento,
  type MovimientoEnCola
} from '../cola'
import { CLAVE_TOKEN } from '../config'
import { enviarMovimiento } from '../envio'

/** Movimiento de la cola listo para pintar. */
export type MovimientoEnColaVista = MovimientoEnCola & InfoTipo & { enviando: boolean }

// Los que está enviando ahora el formulario: ni las tandas los cogen ni la interfaz los enseña.
// Solo en memoria: si se cierra la app, al abrirla son pendientes normales
const enDirecto = new Set<string>()

const cola = shallowRef<MovimientoEnCola[]>(leerCola())
const enviando = ref(false) // hay una tanda en marcha
const enviandoId = ref<string | null>(null) // el que está enviando la tanda; no se guarda
const enLinea = ref(navigator.onLine)
const ultimoFallo = ref<string | null>(null) // por qué se paró la última tanda
const tandasConEnvios = ref(0) // sube al acabar una tanda que ha guardado algo (lo vigila Registros)

const movimientosEnCola = computed<MovimientoEnColaVista[]>(() =>
  cola.value.map(m => ({
    ...m,
    ...infoTipo(m.tipoGasto, catalogoActual.value),
    enviando: m.id === enviandoId.value
  }))
)

function releer() {
  cola.value = leerCola().filter(m => !enDirecto.has(m.id))
}

/**
 * Guarda en la cola un movimiento que se va a enviar desde el formulario. Quien llama debe acabar
 * siempre con `soltar(id)`.
 * @returns su `id`, o null si no se ha podido guardar en el móvil
 */
export function guardarAntesDeEnviar(datos: DatosMovimiento): string | null {
  const id = anadirACola(datos)
  if (id) enDirecto.add(id)
  return id
}

/** El servidor ha respondido (guardado o rechazado): ese movimiento ya no va en la cola. */
export function retirarDeCola(id: string): void {
  quitarDeCola(id)
  releer()
}

/** El formulario ha terminado con él. Si sigue en la cola, desde ahora es un pendiente más. */
export function soltar(id: string): void {
  enDirecto.delete(id)
  enLinea.value = navigator.onLine
  releer()
}

// El catálogo puede haber cambiado desde que se apuntó
function tipoValido(value: string): boolean {
  const c = catalogoActual.value
  return value === c.ingreso || value === c.inversion || c.gastos.some(g => g.value === value)
}

// Una pasada por la cola, de uno en uno y en orden de llegada. Devuelve true si ha guardado algo.
// La cola se relee en cada vuelta: puede haber entrado o salido algo mientras se enviaba
async function recorrer(conRechazados: boolean): Promise<boolean> {
  const vistos = new Set<string>()
  let enviados = false
  for (;;) {
    // El token de ahora, no el de cuando se apuntó. Sin token no se intenta
    const token = localStorage.getItem(CLAVE_TOKEN) ?? ''
    if (!token) return enviados
    const m = leerCola().find(
      x => !enDirecto.has(x.id) && !vistos.has(x.id) && (conRechazados || x.motivo === null)
    )
    if (!m) return enviados
    vistos.add(m.id)

    if (!tipoValido(m.tipoGasto)) {
      marcarRechazado(m.id, 'La categoría ya no existe')
      releer()
      continue
    }

    enviandoId.value = m.id
    const envio = await enviarMovimiento({
      token,
      anio: m.anio,
      mes: m.mes,
      dia: m.dia,
      tipoGasto: m.tipoGasto,
      concepto: m.concepto,
      cantidad: m.cantidad
    })
    enviandoId.value = null

    // Sin red: se deja todo como está y se para, para no desordenar
    if (envio.tipo === 'fallo') {
      ultimoFallo.value = envio.motivo
      return enviados
    }
    // Un rechazado se marca y se sigue con los demás
    if (envio.tipo === 'ok') {
      quitarDeCola(m.id)
      enviados = true
    } else {
      marcarRechazado(m.id, envio.motivo)
    }
    releer()
  }
}

let tanda: Promise<void> | null = null
let otraPasada = false // ha llegado un aviso de reintento durante la tanda
let otraConRechazados = false

/**
 * Envía lo que haya en la cola. Si ya hay una tanda en marcha, no empieza otra: hace una pasada más
 * al terminar (p. ej. "online" llega mientras falla la que lanzó "visibilitychange").
 * Efectos: POST a la red y escritura en localStorage. Nunca lanza.
 * @param manual true desde el botón: incluye los rechazados y lo intenta aunque no parezca haber red
 */
export function vaciarCola(manual = false): Promise<void> {
  if (tanda) {
    otraPasada = true
    if (manual) otraConRechazados = true
    return tanda
  }
  releer()
  if (!manual && !navigator.onLine) return Promise.resolve()
  if (!cola.value.some(m => manual || m.motivo === null)) return Promise.resolve()

  enviando.value = true
  ultimoFallo.value = null
  tanda = (async () => {
    let enviados = false
    let conRechazados = manual
    try {
      do {
        otraPasada = false
        otraConRechazados = false
        if (await recorrer(conRechazados)) enviados = true
        conRechazados = otraConRechazados
      } while (otraPasada)
    } catch {
      // Red de seguridad: lo que quede sigue en la cola
      ultimoFallo.value = 'Error inesperado'
    } finally {
      tanda = null
      enviando.value = false
      enviandoId.value = null
      releer()
      if (enviados) tandasConEnvios.value++
    }
  })()
  return tanda
}

/** Engancha los reintentos automáticos. Se llama una sola vez, desde main.ts. */
export function iniciarCola() {
  window.addEventListener('online', () => {
    enLinea.value = navigator.onLine
    vaciarCola()
  })
  window.addEventListener('offline', () => {
    enLinea.value = navigator.onLine
  })
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return
    enLinea.value = navigator.onLine
    vaciarCola()
  })
  // Otra pestaña ha cambiado la cola
  window.addEventListener('storage', e => {
    if (e.key === CLAVE_COLA || e.key === null) releer()
  })
  vaciarCola()
}

/**
 * Lo que la interfaz necesita de la cola.
 * @returns `cola`, `movimientosEnCola` (con nombre e icono), `enviando`, `enLinea`, `ultimoFallo`,
 * `tandasConEnvios`, `reintentar()` (manual) y `descartar(id)`
 */
export function useCola() {
  return {
    cola,
    movimientosEnCola,
    enviando,
    enLinea,
    ultimoFallo,
    tandasConEnvios,
    reintentar: () => vaciarCola(true),
    descartar: retirarDeCola
  }
}
```

- Comprobación: `cola`, `enDirecto`, `enviando`, etc. están declarados **fuera** de cualquier función (estado único).

### 4. `src/main.ts`

a) Añadir el import debajo de `import App from './App.vue'`:

```ts
import { iniciarCola } from './composables/useCola'
```

b) Añadir al final, después de `createApp(App).mount('#app')`:

```ts
// Envía lo que quedara sin enviar y vuelve a intentarlo cuando vuelve la red o la app
iniciarCola()
```

### 5. `src/composables/useResultado.ts`

a) Antes del JSDoc de `useResultado`, añadir:

```ts
/** Cómo ha acabado: guardado en la hoja, error, o guardado solo en el móvil. */
export type EstadoResultado = 'ok' | 'err' | 'movil'
```

b) En el JSDoc, sustituir

```
 * Efectos: la tarjeta de éxito programa un temporizador para cerrarse sola a los 6 s.
 * @returns las refs que pinta la interfaz, `cantidadGuardada` (con formato), `cerrarResultado`
 * y `mostrarResultado(ok, mensaje, conDatos)`
```
por
```
 * Efectos: las tarjetas que no son de error programan un temporizador para cerrarse a los 6 s.
 * @returns las refs que pinta la interfaz, `cantidadGuardada` (con formato), `cerrarResultado`
 * y `mostrarResultado(estado, mensaje, conDatos)`
```

c) Sustituir `const resultOk = ref(false)` por `const resultEstado = ref<EstadoResultado>('err')`.

d) Sustituir la función `mostrarResultado` entera (con su comentario) por:

```ts
  // El error se queda hasta que se cierre o se vuelva a enviar; lo demás se cierra solo
  function mostrarResultado(estado: EstadoResultado, mensaje: string, conDatos = true) {
    resultConDatos.value = conDatos
    resultEstado.value = estado
    result.value = mensaje
    showResult.value = true
    // Se anula el temporizador anterior para que no cierre antes de tiempo la tarjeta nueva
    if (resultTimer) clearTimeout(resultTimer)
    if (estado !== 'err') resultTimer = setTimeout(cerrarResultado, 6000)
  }
```

e) En el `return`, sustituir `resultOk` por `resultEstado`.

### 6. `src/composables/useEnvio.ts` (sustituir el archivo entero)

```ts
// Envío de un movimiento desde el formulario en dos tiempos: primero se pide confirmación (no se
// envía nada) y, al confirmar, se envía. El formulario valida y monta los datos antes de llamar
// aquí. El POST está en envio.ts. Antes de enviar, el movimiento se guarda en la cola del móvil
// (useCola.ts): si no hay red, o se cierra la app a mitad, se reintentará.
import { ref } from 'vue'
import { enviarMovimiento, type MovimientoEnvio } from '../envio'
import { guardarAntesDeEnviar, retirarDeCola, soltar, vaciarCola } from './useCola'
import type { useResultado } from './useResultado'

interface Opciones {
  /** Tarjeta de resultado donde se vuelca lo enviado y la respuesta. */
  resultado: ReturnType<typeof useResultado>
  /** Abre el diálogo de confirmación. */
  abrirDialogo: () => void
  /** Cierra el diálogo de confirmación. */
  cerrarDialogo: () => void
  /** Se llama cuando el movimiento ya está a salvo: en la hoja o en la cola del móvil. */
  alGuardar: () => void
}

/**
 * Confirmación y envío de un movimiento.
 * @returns `loading` (envío en curso), `pendiente` (movimiento sin confirmar),
 * `pedirConfirmacion(payload, fecha)` y `confirmarEnvio()`, que envía o deja en la cola
 */
export function useEnvio({ resultado, abrirDialogo, cerrarDialogo, alGuardar }: Opciones) {
  const loading = ref(false)
  // Movimiento a la espera de que se confirme en el diálogo
  const pendiente = ref<MovimientoEnvio | null>(null)

  function pedirConfirmacion(payload: MovimientoEnvio, fecha: Date) {
    resultado.cerrarResultado()
    // La tarjeta parte de lo enviado; si va bien, se sustituye por lo que devuelva el servidor.
    // La fecha es siempre la elegida en el formulario
    resultado.resultFecha.value = fecha.toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' })
    resultado.resultTipoGasto.value = payload.tipoGasto
    resultado.resultCantidad.value = String(payload.cantidad)
    resultado.resultConcepto.value = payload.concepto

    pendiente.value = payload
    abrirDialogo()
  }

  // No se ha podido enviar. Si está en la cola, cuenta como guardado; si no se pudo escribir en
  // ella, el formulario se queda como está
  function sinEnviar(enCola: boolean) {
    if (enCola) {
      resultado.mostrarResultado('movil', 'Se enviará al volver la conexión')
      alGuardar()
    } else {
      resultado.mostrarResultado('err', 'No hay conexión y no se ha podido guardar en el móvil')
    }
  }

  async function confirmarEnvio() {
    const payload = pendiente.value
    if (!payload) return
    pendiente.value = null // evita un segundo envío con un doble toque
    cerrarDialogo()

    // Primero al móvil: si se cierra la app durante el envío, no se pierde
    const id = guardarAntesDeEnviar(payload)
    if (!navigator.onLine) {
      if (id) soltar(id)
      sinEnviar(id !== null)
      return
    }

    loading.value = true
    try {
      const envio = await enviarMovimiento(payload)
      if (envio.tipo === 'ok') {
        if (id) retirarDeCola(id)
        const r = envio.respuesta
        // El servidor repite lo que ha guardado; lo que falte se queda con lo enviado
        if (r.tipoGasto) resultado.resultTipoGasto.value = String(r.tipoGasto).replace(/#/g, '').trim()
        if (r.cantidad != null) resultado.resultCantidad.value = String(r.cantidad)
        if (r.concepto) resultado.resultConcepto.value = String(r.concepto)
        resultado.mostrarResultado('ok', typeof r.message === 'string' ? r.message : 'Guardado')
        alGuardar()
        vaciarCola() // hay red: se aprovecha para enviar lo que estuviera esperando
      } else if (envio.tipo === 'fallo') {
        sinEnviar(id !== null)
      } else {
        // Rechazado: no se queda en la cola y el formulario conserva lo escrito para corregirlo
        // (p. ej. el token) y volver a pulsar Guardar
        if (id) retirarDeCola(id)
        resultado.mostrarResultado('err', envio.motivo)
      }
    } catch (error) {
      // Red de seguridad: un fallo inesperado del propio código no debe dejar la pantalla colgada
      resultado.mostrarResultado('err', error instanceof Error ? error.message : 'Error inesperado')
    } finally {
      if (id) soltar(id)
      loading.value = false
    }
  }

  return { loading, pendiente, pedirConfirmacion, confirmarEnvio }
}
```

- Comprobación: ya no hay `fetch` ni `motivoDeError` en este archivo.

### 7. `src/icons.ts`

Sustituir la línea

```ts
  refresh: 'M19.5 12a7.5 7.5 0 1 1-2.2-5.3M19.5 3.5v4h-4'
```
por
```ts
  refresh: 'M19.5 12a7.5 7.5 0 1 1-2.2-5.3M19.5 3.5v4h-4',
  reloj: 'M12 4a8 8 0 1 0 0 16a8 8 0 1 0 0-16M12 8v4.5l3 2',
  movil: 'M8 3h8a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM11 18h2'
```

### 8. `src/components/nuevo/TarjetaResultado.vue`

a) Sustituir las dos primeras líneas del comentario del `<script>`:
```
// Tarjeta flotante con el resultado del envío (verde si se ha guardado, roja si no). No bloquea
// el formulario. Los datos y el cierre automático están en composables/useResultado.ts.
```
por
```
// Tarjeta flotante con el resultado del envío (verde si se ha guardado, roja si no, azul si se ha
// quedado en el móvil). No bloquea el formulario. Los datos y el cierre están en useResultado.ts.
```

b) Añadir import: `import type { EstadoResultado } from '../../composables/useResultado'` (debajo del import de `AppIcon`).

c) En `defineProps`, sustituir
```ts
  /** true = guardado; false = error. */
  ok: boolean
  /** Con éxito es el título; con error, el motivo. */
```
por
```ts
  /** Guardado en la hoja, error o guardado en el móvil. */
  estado: EstadoResultado
  /** Con éxito es el título; con error, el motivo; en el móvil, la explicación. */
```

d) En la plantilla, sustituir desde `<div v-if="visible"` hasta la línea `<span v-if="!ok" class="result-reason">{{ mensaje }}</span>` (incluida) por:

```html
    <div v-if="visible" class="result" :class="estado" :role="estado === 'err' ? 'alert' : 'status'">
      <span class="result-icon"><AppIcon :name="estado === 'ok' ? 'check' : estado === 'movil' ? 'movil' : 'alert'" /></span>
      <div class="result-body">
        <span class="result-title">{{ estado === 'ok' ? mensaje : estado === 'movil' ? 'Guardado en el móvil' : 'No se ha podido guardar' }}</span>
        <span v-if="estado !== 'ok'" class="result-reason">{{ mensaje }}</span>
```

e) En los estilos, justo después del bloque `.result.err { ... }`, añadir:

```css
.result.movil {
  --tono: var(--brand);
  --tono-fondo: rgba(185, 222, 236, 0.6);
  --tono-borde: #4f9db6;
  --tono-texto: #08394a;
}
```

### 9. Crear `src/components/cola/DialogoPendientes.vue`

```vue
<script setup lang="ts">
// Diálogo con los movimientos que no están en la hoja: reintentar todos o descartar uno (con
// confirmación en la propia fila). Se abre por ref con abrir(). El gesto de deslizar no empieza
// sobre un <dialog>.
import { ref } from 'vue'
import AppIcon from '../AppIcon.vue'
import { useCola } from '../../composables/useCola'
import { CLAVE_TOKEN, MESES } from '../../config'
import { eurosDeMovimiento } from '../../formato'

const { movimientosEnCola, enviando, ultimoFallo, reintentar, descartar } = useCola()

const dialogo = ref<HTMLDialogElement | null>(null)
const confirmando = ref<string | null>(null) // id que se ha pedido descartar
const sinToken = ref(false)

function abrir() {
  confirmando.value = null
  sinToken.value = false
  dialogo.value?.showModal()
}
defineExpose({ abrir })

function pulsarReintentar() {
  sinToken.value = !localStorage.getItem(CLAVE_TOKEN)
  if (!sinToken.value) reintentar()
}

function confirmarDescarte(id: string) {
  confirmando.value = null
  descartar(id)
}

// La fecha que se confirmó, p. ej. "18 dic 2026"
function fecha(m: { anio: number; mes: string; dia: number }): string {
  return new Date(m.anio, MESES.indexOf(m.mes), m.dia)
    .toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' })
}
</script>

<template>
  <dialog ref="dialogo" class="pendientes" aria-labelledby="pendientes-titulo">
    <h3 id="pendientes-titulo">Sin guardar en la hoja</h3>

    <p v-if="!movimientosEnCola.length" class="nada">No queda nada pendiente.</p>
    <ul v-else>
      <li v-for="m in movimientosEnCola" :key="m.id">
        <div class="fila">
          <span class="icono"><AppIcon :name="m.icon" /></span>
          <span class="textos">
            <span class="concepto">{{ m.concepto }}</span>
            <span class="detalle">{{ m.label }} · {{ fecha(m) }}</span>
          </span>
          <span class="importe">{{ eurosDeMovimiento(m) }}</span>
        </div>

        <div v-if="confirmando === m.id" class="acciones">
          <span class="estado malo">¿Descartar? No se guardará.</span>
          <button type="button" @click="confirmando = null">No</button>
          <button type="button" class="descartar" :disabled="m.enviando" @click="confirmarDescarte(m.id)">Sí</button>
        </div>
        <div v-else class="acciones">
          <span class="estado" :class="{ malo: m.motivo !== null && !m.enviando }">
            {{ m.enviando ? 'Enviando…' : m.motivo === null ? 'Pendiente' : `No guardado: ${m.motivo}` }}
          </span>
          <button type="button" class="descartar" :disabled="m.enviando" @click="confirmando = m.id">Descartar</button>
        </div>
      </li>
    </ul>

    <p v-if="sinToken" class="aviso" role="alert">Falta el token: guárdalo en Ajustes.</p>
    <p v-else-if="ultimoFallo && movimientosEnCola.length" class="aviso" role="status">No se ha podido enviar: {{ ultimoFallo }}</p>

    <div class="botones">
      <button type="button" class="btn-cerrar" @click="dialogo?.close()">Cerrar</button>
      <button
        v-if="movimientosEnCola.length"
        type="button"
        class="submit"
        :disabled="enviando"
        @click="pulsarReintentar"
      >{{ enviando ? 'Enviando…' : 'Reintentar' }}</button>
    </div>
  </dialog>
</template>

<style scoped src="../../estilos/botones.css"></style>

<style scoped>
.pendientes {
  width: min(448px, calc(100% - 32px));
  max-height: calc(var(--alto-ventana, 100vh) - 48px);
  box-sizing: border-box;
  padding: 20px;
  border: none;
  border-radius: 20px;
  background: #ffffff;
  color: var(--ink);
  text-align: left;
  box-shadow: 0 12px 32px rgba(26, 39, 68, 0.3);
}

.pendientes[open] {
  display: flex;
  flex-direction: column;
}

.pendientes::backdrop {
  background: rgba(26, 39, 68, 0.45);
}

h3 {
  margin: 0 0 8px;
  font-size: 1.1rem;
  font-weight: 600;
  color: var(--brand);
}

ul {
  list-style: none;
  margin: 0;
  padding: 0;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
}

li {
  padding: 8px 0;
  border-bottom: 1px solid #e3e6eb;
}

.fila,
.acciones {
  display: flex;
  align-items: center;
  gap: 10px;
}

.icono {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 36px;
  height: 36px;
  border-radius: 10px;
  background: var(--brand-soft);
  color: var(--brand);
  font-size: 1.25rem;
}

.textos {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  line-height: 1.3;
}

.concepto {
  overflow-wrap: anywhere;
}

.detalle {
  font-size: 0.75rem;
  color: var(--muted);
}

.importe {
  font-weight: 600;
  white-space: nowrap;
}

.estado {
  flex: 1;
  min-width: 0;
  font-size: 0.8rem;
  color: var(--muted);
  overflow-wrap: anywhere;
}

.estado.malo {
  color: #b3261e;
}

.acciones button {
  flex-shrink: 0;
  min-width: 44px;
  min-height: 44px;
  padding: 0 8px;
  border: none;
  background: none;
  font-size: 0.85rem;
  font-weight: 600;
  cursor: pointer;
}

.acciones button.descartar {
  color: #b3261e;
}

.acciones button:disabled,
.botones button:disabled {
  opacity: 0.4;
  cursor: default;
}

.nada {
  margin: 16px 0;
  color: var(--muted);
}

.aviso {
  margin: 10px 0 0;
  font-size: 0.8rem;
  color: #7a4b00;
}

.botones {
  display: flex;
  gap: 16px;
  margin-top: 16px;
}

.botones button {
  flex: 1;
}

.btn-cerrar {
  min-height: 52px;
  border: 1px solid var(--line);
  border-radius: 12px;
  background: #ffffff;
  font-size: 1rem;
  font-weight: 600;
  cursor: pointer;
}
</style>
```

### 10. Crear `src/components/cola/FranjaPendientes.vue`

```vue
<script setup lang="ts">
// Franja "N pendientes" con el botón "Ver". La usan Nuevo y Registros; solo se ve si hay algo en la
// cola. El diálogo queda fuera del v-if para que no desaparezca si la cola se vacía estando abierto.
import { computed, ref } from 'vue'
import DialogoPendientes from './DialogoPendientes.vue'
import { useCola } from '../../composables/useCola'

const { cola, enLinea } = useCola()
const dialogo = ref<InstanceType<typeof DialogoPendientes> | null>(null)

const texto = computed(() => {
  const pendientes = cola.value.filter(m => m.motivo === null).length
  const rechazados = cola.value.length - pendientes
  const partes: string[] = []
  if (!enLinea.value) partes.push('Sin conexión')
  if (pendientes) {
    partes.push(`${pendientes} ${pendientes === 1 ? 'pendiente' : 'pendientes'}${enLinea.value ? ' de enviar' : ''}`)
  }
  if (rechazados) partes.push(`${rechazados} no ${rechazados === 1 ? 'guardado' : 'guardados'}`)
  return partes.join(' · ')
})
</script>

<template>
  <div v-if="cola.length" class="franja-cola" role="status">
    <span>{{ texto }}</span>
    <button type="button" @click="dialogo?.abrir()">Ver</button>
  </div>
  <DialogoPendientes ref="dialogo" />
</template>

<style scoped>
.franja-cola {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin: 4px 0;
  padding: 0 4px 0 10px;
  border-radius: 8px;
  background: var(--brand-soft);
  color: #0b5468;
  font-size: 0.8rem;
}

.franja-cola button {
  flex-shrink: 0;
  min-width: 44px;
  min-height: 44px;
  padding: 0 6px;
  border: none;
  background: none;
  color: inherit;
  font: inherit;
  font-weight: 600;
  text-decoration: underline;
  cursor: pointer;
}
</style>
```

### 11. `src/components/MainForm.vue`

a) Comentario de cabecera: sustituir `// lógica en composables/ (token, catálogo, resultado y envío).` por `// lógica en composables/ (token, catálogo, resultado, envío y cola sin conexión).`

b) Imports:
- Después de `import AvisoFallo from './AvisoFallo.vue'` añadir `import FranjaPendientes from './cola/FranjaPendientes.vue'`.
- Sustituir `import { useEnvio, type MovimientoEnvio } from '../composables/useEnvio'` por:
```ts
import { useCola } from '../composables/useCola'
import { useEnvio } from '../composables/useEnvio'
```
- Después de `import { MESES } from '../config'` añadir `import type { MovimientoEnvio } from '../envio'`.

c) Justo después de la línea `defineExpose({ abrirAjustes })` añadir:
```ts

// Solo para volver a medir las categorías cuando aparece o desaparece la franja de pendientes
const { cola } = useCola()
```

d) En la desestructuración de `resultado`, sustituir `resultOk` por `resultEstado`.

e) Sustituir `mostrarResultado(false, 'Escribe una cantidad válida', false)` por `mostrarResultado('err', 'Escribe una cantidad válida', false)`.

f) En el payload, sustituir `mes: MESES[fecha.getMonth()],` por `mes: MESES[fecha.getMonth()]!, // getMonth() siempre es 0-11`.

g) Plantilla: después de la línea `<AvisoFallo v-if="avisoCatalogo" ... />` añadir una línea en blanco y `<FranjaPendientes />`.

h) Sustituir `:bloques-encima="Number(showAjustes) + Number(!!avisoCatalogo)"` por `:bloques-encima="Number(showAjustes) + Number(!!avisoCatalogo) + Number(cola.length > 0)"`.

i) En `<TarjetaResultado>`, sustituir `:ok="resultOk"` por `:estado="resultEstado"`.

- Comprobación: la plantilla sigue teniendo un único `<div class="app">` raíz.

### 12. Pantalla Registros

#### 12.1 Crear `src/components/registros/PendientesMes.vue`

```vue
<script setup lang="ts">
// Movimientos del mes mostrado que aún no están en la hoja (pendientes o rechazados). Van aparte
// de la lista porque no cuentan en ningún total. Recibe solo los del mes.
import AppIcon from '../AppIcon.vue'
import type { MovimientoEnColaVista } from '../../composables/useCola'
import { eurosDeMovimiento } from '../../formato'

defineProps<{
  /** Movimientos de la cola del año y mes mostrados. */
  movimientos: MovimientoEnColaVista[]
}>()
</script>

<template>
  <section v-if="movimientos.length">
    <h3>
      <span>Sin guardar en la hoja</span>
      <span>No cuentan en los totales</span>
    </h3>
    <ul>
      <li v-for="m in movimientos" :key="m.id">
        <span class="icono"><AppIcon :name="m.icon" /></span>
        <span class="textos">
          <span class="concepto">{{ m.concepto }}</span>
          <span class="categoria">{{ m.label }} · {{ m.dia }} {{ m.mes.toLowerCase() }}</span>
          <span class="marca" :class="{ malo: m.motivo !== null && !m.enviando }">
            <AppIcon :name="m.motivo !== null && !m.enviando ? 'alert' : 'reloj'" />
            {{ m.enviando ? 'Enviando…' : m.motivo === null ? 'Pendiente' : 'No guardado' }}
          </span>
        </span>
        <span class="importe">{{ eurosDeMovimiento(m) }}</span>
      </li>
    </ul>
  </section>
</template>

<style scoped>
h3 {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  margin: 14px 0 4px;
  padding-bottom: 4px;
  border-bottom: 1px dashed var(--line);
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--muted);
}

h3 span:last-child {
  font-weight: 400;
}

ul {
  list-style: none;
  margin: 0;
  padding: 0;
}

li {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 52px;
  padding: 4px 0;
}

.icono {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 36px;
  height: 36px;
  border: 1px dashed var(--line);
  border-radius: 10px;
  box-sizing: border-box;
  color: var(--muted);
  font-size: 1.25rem;
}

.textos {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  line-height: 1.3;
}

.concepto {
  overflow-wrap: anywhere;
}

.categoria {
  font-size: 0.75rem;
  color: var(--muted);
}

.marca {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--brand);
}

.marca.malo {
  color: #c62828;
}

.importe {
  font-weight: 600;
  white-space: nowrap;
  color: var(--muted);
}
</style>
```

#### 12.2 `src/components/registros/ListaMovimientos.vue`

a) En `defineProps`, después de `mes: number` añadir:
```ts
  /** true si encima hay movimientos sin guardar: no se dice "No hay movimientos". */
  ocultarVacio?: boolean
```
b) Sustituir `<p v-if="!grupos.length" class="vacio">No hay movimientos</p>` por `<p v-if="!grupos.length && !ocultarVacio" class="vacio">No hay movimientos</p>`.

#### 12.3 `src/components/RegistrosView.vue`

a) Comentario de cabecera: después de la frase `// sustituye todo lo de debajo de la cabecera sin tocar la vista ni el filtro.` añadir la línea:
```
// Los movimientos sin guardar (composables/useCola.ts) van aparte y no entran en ningún cálculo.
```

b) Imports:
- Después de `import AvisoFallo from './AvisoFallo.vue'` añadir `import FranjaPendientes from './cola/FranjaPendientes.vue'`.
- Después de `import ListaMovimientos ...` añadir `import PendientesMes from './registros/PendientesMes.vue'`.
- Después de `import { useBusqueda } ...` añadir `import { useCola } from '../composables/useCola'`.

c) Justo después de la línea `const resumenAnio = useResumenAnio(movimientos, anio)` añadir:

```ts

// ---- Cola sin conexión ----
const { movimientosEnCola, tandasConEnvios } = useCola()
// Solo para pintarlos en Movimientos: no se mezclan con "movimientos", así no suman en nada
const pendientesDelMes = computed(() =>
  movimientosEnCola.value.filter(m => m.anio === anio.value && m.mes === MESES[mes.value])
)
// La cola ha guardado algo con la pantalla a la vista: se pide el año para verlo ya en la lista
// (si no está a la vista, se pide igualmente al entrar)
watch(tandasConEnvios, () => {
  if (props.activa) descargar()
})
```
(`computed`, `watch` y `MESES` ya están importados.)

d) Plantilla: justo **antes** de la línea `<div v-if="!hayToken" class="sin-token">` añadir:
```html
    <FranjaPendientes />

```
(Debe quedar después de `</header>` y antes de `<div v-if="!hayToken"`. No romper el par `v-if="!hayToken"` / `<template v-else>`, que sigue contiguo. El par `BarraBusqueda v-if` / `header v-else` tampoco se separa.)

e) Plantilla: sustituir el bloque que empieza en `<SelectorVista v-model="vista" />` y acaba en el `</template>` que cierra `<template v-else-if="vista === 'movimientos'">` por:

```html
        <SelectorVista v-model="vista" />

        <!-- Sin datos del año (p. ej. sin conexión y sin copia) lo pendiente se ve igualmente -->
        <PendientesMes v-if="vista === 'movimientos' && movimientos === null" :movimientos="pendientesDelMes" />

        <p v-if="movimientos === null" class="vacio">{{ cargando ? 'Cargando…' : `No hay datos de ${anio}` }}</p>

        <template v-else-if="vista === 'movimientos'">
          <FiltroTipos
            v-model:seleccion="seleccion"
            :otras="otrasOpciones"
            :gastos="categoriasDelMes"
            :numero="filtrados.length"
            :total="sumaFiltrada"
          />
          <PendientesMes :movimientos="pendientesDelMes" />
          <ListaMovimientos
            :movimientos="filtrados"
            :anio="anio"
            :mes="mes"
            :ocultar-vacio="pendientesDelMes.length > 0"
          />
        </template>
```
Las líneas siguientes (`<DesgloseGastos v-else-if=...>` y `<GraficoAnual v-else-if=...>`) se quedan igual, inmediatamente después.

- Comprobación: la plantilla sigue teniendo un único `<main class="registros">` raíz. Ejecutar `npm run build`: sin errores.

### 13. Actualizar knowledge

Todos los documentos tocados ya tienen `Verificado: 2026-12-22` (hoy): no cambiar esas fechas.

#### 13.1 `.claude/knowledge/contracts.md`

a) En la primera línea `Verificado:`, sustituir `(lado cliente, contra MainForm.vue, useEnvio.ts, config.ts, catalogo.ts y registros.ts)` por `(lado cliente, contra MainForm.vue, envio.ts, cola.ts, config.ts, catalogo.ts y registros.ts)`.

b) En "## Payload de la petición", antes de "### Valores de `tipoGasto`", añadir el párrafo:

```
El único sitio que hace el `POST` es [src/envio.ts](../../src/envio.ts). Los movimientos de la cola sin conexión se envían con este mismo payload: su `id` y su `motivo` no viajan.
```

c) Sustituir `No usa `LockService`: dos envíos simultáneos podrían escribir en la misma fila.` por:

```
No usa `LockService`: dos envíos simultáneos podrían escribir en la misma fila. Por eso el cliente pone sus envíos en fila y nunca hace dos `POST` a la vez (dentro de una misma pestaña). Tampoco es idempotente: cada petición que recibe escribe una fila, así que reintentar un envío cuya respuesta se perdió lo duplica (aceptado, ver [decisions.md](decisions.md)).
```

d) En el párrafo que empieza por "**Excepción**", cambiar **solo** el enlace `[useEnvio.ts](../../src/composables/useEnvio.ts)` por `[envio.ts](../../src/envio.ts)`. No tocar el resto del párrafo.

e) Sustituir `Errores del lado del cliente (no vienen del script): si la petición no llega, "No hay conexión o el servidor no responde"; si la respuesta no es JSON, "Respuesta no válida del servidor".` por:

```
Errores del lado del cliente (no vienen del script): si la petición no llega o tarda más de 60 s, "No hay conexión o el servidor no responde"; si la respuesta no es JSON, "Respuesta no válida del servidor". En los dos casos el movimiento se queda en la cola como pendiente (el texto se ve en la lista al reintentar). Cualquier JSON sin `ok: true` cuenta como rechazo.
```

f) Al final de "## Almacenamiento local", añadir:

```
- `localStorage['api-cuentas-pendientes']`: la cola de movimientos que no consta que estén en la hoja ([src/cola.ts](../../src/cola.ts)). Array en orden de llegada de `{ id, anio, mes, dia, tipoGasto, concepto, cantidad, motivo }`. Todo envío del formulario se guarda aquí **antes** del `POST` y se quita cuando el servidor responde (guardado o rechazado). `motivo: null` = pendiente; texto = rechazado al reintentarlo desde la cola. El token no se guarda aquí. Los elementos no válidos se ignoran; con la cola vacía se borra la clave. **No renombrar la clave ni los campos**: se perderían movimientos sin enviar.
```

#### 13.2 `.claude/knowledge/features.md`

a) En la línea que empieza `- No empieza en campos de texto, en el diálogo de confirmar,`, sustituir `en el diálogo de confirmar,` por `en el diálogo de confirmar, en el de pendientes,`.

b) Sustituir `Al pulsar guardar se abre una ventana de **confirmación** con la cantidad, el concepto, la categoría (o el tipo) y la fecha. No se envía nada hasta pulsar "Enviar"; "Cerrar" vuelve al formulario sin perder lo escrito.` por la misma frase seguida de ` Se pide también sin conexión.`

c) En la lista "Tras confirmar", sustituir la línea que empieza `  - **Error** (rojo, mismo diseño)` por:

```
  - **Guardado en el móvil** (azul): si no hay red, la petición no llega o la respuesta no es válida. Mismos datos y "Se enviará al volver la conexión". Se cierra sola a los 6 s y el formulario se vacía como tras un guardado.
  - **Error** (rojo, mismo diseño): "No se ha podido guardar", el motivo y los datos que se intentaron guardar. Se queda hasta cerrarla o volver a enviar. Sale cuando el servidor lo rechaza: el formulario conserva lo escrito (se corrige, p. ej. el token, y se vuelve a guardar) y el movimiento **no** queda en la cola. El motivo es siempre legible: el que da el script o "El servidor no ha dicho por qué" (nunca "undefined").
```

d) Sustituir `- Si todo fue bien, se vacían la cantidad y el concepto; el tipo, la fecha y la categoría se mantienen para apuntar varios seguidos.` por `- Si se ha guardado (en la hoja o en el móvil), se vacían la cantidad y el concepto; el tipo, la fecha y la categoría se mantienen para apuntar varios seguidos.`

e) Antes de "## Consultar movimientos (Registros)", añadir:

```
## Guardar sin conexión (cola)

- Cada movimiento confirmado se guarda primero en el móvil y después se envía. **Si se cierra la app durante "Enviando…"**, al abrirla sigue en la cola como pendiente y se reintenta: si el primer envío ya había llegado a la hoja, saldrá duplicado.
- Mientras haya movimientos sin guardar en la hoja, Nuevo y Registros muestran bajo la cabecera una franja azul ("Sin conexión · 2 pendientes", "2 pendientes de enviar", "1 no guardado") con "Ver". El que se está enviando en ese momento desde el formulario no cuenta.
- "Ver" abre la lista: concepto, categoría, fecha, importe y estado (Pendiente, Enviando… o "No guardado: motivo"), "Descartar" en cada uno (pide confirmación) y "Reintentar", que envía pendientes y rechazados.
- Los pendientes se envían solos, de uno en uno y en orden, al abrir la app, al volver a ella, al volver la red y después de un envío correcto. **Con la app cerrada no se envía nada.** Al enviarse, baja el contador sin más aviso.
- Si el servidor rechaza uno al enviarlo desde la cola (o su categoría ya no existe), queda como "No guardado", no se reintenta solo y no frena a los siguientes. Un fallo de red para la tanda.
- Se usa el token guardado en ese momento; sin token siguen pendientes. Fecha, concepto y cantidad son los confirmados.
- La cola sobrevive a cerrar la app. Si no se puede escribir en el móvil (sin espacio), se envía igualmente; si además el envío falla, sale la tarjeta roja y el formulario no se vacía.
- **No se controlan duplicados**: si el movimiento llegó a la hoja pero se perdió la respuesta, el reintento lo duplica y se borra a mano en la hoja.
- Límite: con la app abierta en dos pestañas, las dos pueden enviar el mismo movimiento.
```

f) En "## Consultar movimientos (Registros)", después del punto que empieza `4. **Movimientos**: lista por días`, añadir como subpunto:

```
   - Los pendientes y rechazados del año y mes mostrados salen encima de la lista, en "Sin guardar en la hoja", con la marca "Pendiente" o "No guardado". **No cuentan** en tarjetas, balance, comparativas, desglose, vista Año ni búsqueda, y el filtro no los oculta. Si la cola guarda algo con Registros a la vista, se vuelve a pedir el año.
```

g) En "## Lo que la app NO hace (hoy)", sustituir el punto que empieza `- No funciona del todo sin conexión:` por:

```
- No funciona del todo sin conexión: el catálogo y los movimientos ya consultados se ven gracias a las copias guardadas y lo apuntado se queda en una cola, pero no se envía nada con la app cerrada.
```

#### 13.3 `.claude/knowledge/architecture.md`

a) En la tabla "### Pantalla Nuevo":
- En la fila de `TarjetaResultado.vue`, sustituir `Tarjeta de éxito o error.` por `Tarjeta de éxito, error o "Guardado en el móvil".`
- Sustituir la fila de `useEnvio.ts` por `| [src/composables/useEnvio.ts](../../src/composables/useEnvio.ts) | Confirmación, envío desde el formulario y copia en la cola mientras dura |`.

b) Antes de "### Pantalla Registros", añadir:

```
### Envío y cola sin conexión

| Archivo | Papel |
|---|---|
| [src/envio.ts](../../src/envio.ts) | El único `POST`: clasifica en ok / rechazado / fallo y pone los envíos en fila |
| [src/cola.ts](../../src/cola.ts) | Cola en `localStorage`, validada, sin Vue |
| [src/composables/useCola.ts](../../src/composables/useCola.ts) | Estado compartido de la cola y reintentos (`iniciarCola`, llamado en main.ts) |
| [src/components/cola/FranjaPendientes.vue](../../src/components/cola/FranjaPendientes.vue) | Franja "N pendientes · Ver" (en las dos pantallas) |
| [src/components/cola/DialogoPendientes.vue](../../src/components/cola/DialogoPendientes.vue) | Lista de la cola: reintentar y descartar |
```

c) En la tabla "### Pantalla Registros", después de la fila de `ListaMovimientos.vue`, añadir `| [src/components/registros/PendientesMes.vue](../../src/components/registros/PendientesMes.vue) | Sin guardar en la hoja, del mes mostrado |`.

d) En "## Flujo de un envío", sustituir el punto `6. Al confirmar, `POST` a `ENDPOINT`, y muestra la respuesta (ver [contracts.md](contracts.md)).` por:

```
6. Al confirmar, se guarda en la cola (marcado como "en directo", para que ninguna tanda lo coja) y, si hay red, `enviarMovimiento` (envio.ts). `ok` → se quita de la cola, tarjeta verde y se vacía la cola; `rechazado` → se quita de la cola, tarjeta roja y el formulario se conserva; `fallo` o sin red → se queda como pendiente, tarjeta azul (ver [contracts.md](contracts.md)).
```

e) En "## Recetas para cambios típicos", antes de "### Añadir una categoría de gasto", añadir:

```
### Tocar el envío o la cola
1. El `POST` solo se hace en [envio.ts](../../src/envio.ts), siempre con `enviarMovimiento` (así no hay dos a la vez).
2. Un reintento nuevo (otro evento) llama a `vaciarCola()`; no recorrer la cola por otro lado.
3. Tras `guardarAntesDeEnviar` hay que acabar siempre en `soltar(id)`, o ese movimiento no se reintentará hasta recargar.
4. Un cálculo nuevo de Registros parte de `movimientos`, nunca de la cola: lo pendiente no cuenta.
5. Probar sin red sustituyendo `window.fetch` y con un token falso, para no escribir en la hoja.
```

f) En "### Añadir un campo al formulario", sustituir `añadirlo al `payload` y a `MovimientoEnvio` ([useEnvio.ts](../../src/composables/useEnvio.ts)).` por `añadirlo al `payload`, a `MovimientoEnvio` ([envio.ts](../../src/envio.ts)), a la cola ([cola.ts](../../src/cola.ts): tipo, validación y `anadirACola`) y al envío de [useCola.ts](../../src/composables/useCola.ts).`

g) En "### Cambiar un texto", después de ``en `useCatalogoRemoto.ts` y `useRegistros.ts`;`` añadir ` los de envío, en `envio.ts` y `useEnvio.ts`;`.

#### 13.4 `.claude/knowledge/decisions.md`

Insertar encima de la primera entrada (`## 2026-12-22 · Búsqueda en el año, aparte del filtro`):

```
## 2026-12-22 · Cola sin conexión, sin controlar duplicados
- **Decisión**: cada movimiento confirmado se guarda en `localStorage` antes de enviarlo; lo que no se puede enviar se reintenta solo con la app abierta. **No se controlan duplicados**: un fallo de red, una respuesta no válida o cerrar la app durante "Enviando…" dejan el movimiento como pendiente aunque el script pudiera haberlo guardado. Sin cambios en el Apps Script ni en el payload. Un rechazo en un envío normal no entra en la cola y conserva el formulario; solo un rechazo al reintentar desde la cola queda como "No guardado". Los envíos van en fila, de uno en uno, con un corte a los 60 s. Los pendientes se ven aparte y no cuentan en ninguna cifra.
- **Motivo**: es una app personal; el usuario prefiere una fila repetida, que borra a mano, a perder un movimiento. Con un token mal puesto, se corrige y se vuelve a pulsar Guardar sin reescribir. El script no tiene `LockService`, así que dos `POST` a la vez podrían pisarse.
- **Descartado**: `id` por movimiento en el script (se deja para más adelante); estado "pendiente de confirmar"; guardar en la cola solo cuando el envío falla (se perdería al cerrar la app a mitad); buscar el movimiento en `records` antes de reintentar (dos cafés iguales parecerían uno); Background Sync (necesita un service worker propio); IndexedDB; contar los pendientes en los totales.
```

#### 13.5 `.claude/requirements/mejoras-diarias.md`

En "## Lista de tareas", sustituir **solo** las líneas bajo "### 6. Guardar sin conexión" por:

```
- [x] **Decidir (usuario)**: duplicados con cambio en el Apps Script (opción a) o confirmación manual sin cambios (opción c): ninguna; no se controlan por ahora (2026-12-22)
- [x] **Decidir (usuario)**: pendientes en totales y frecuentes: no cuentan
- [x] **Decidir (usuario)**: reintento solo con la app abierta o con Background Sync: solo con la app abierta
- [x] Definir los estados de un movimiento en la cola (pendiente, enviando, rechazado; sin "pendiente de confirmar")
- [x] Guardar la cola en el navegador (antes de cada envío; se quita si el servidor responde)
- [x] Reintentar al volver la red, al abrir la app y con el botón "Reintentar"
- [x] Distinguir `ok: false` (no se reintenta solo) de error de red (se reintenta)
- [x] Mostrar el contador de pendientes en Nuevo y en Registros
- [x] Mostrar los pendientes en la lista de Registros con su marca
- [x] Validar el `tipoGasto` contra el catálogo actual al reenviar
- [ ] ~~**(Usuario, si se elige la opción a)** Cambiar el Apps Script: campo `id`, comprobación de duplicados y `LockService`~~ (descartada por ahora)
- [ ] ~~**(Usuario, si se elige la opción a)** Actualizar `contracts.md` con el nuevo campo y la respuesta~~ (descartada por ahora)
- [ ] Probar con modo avión en el móvil: guardar, cerrar la app, volver la red y comprobar la hoja
- [ ] Probar en el móvil la pérdida de respuesta (red cortada justo tras enviar)
- [x] Actualizar `features.md` (ya no dice "No hay cola offline") y `decisions.md`
```

## Verificación final

### Comandos
- `npm run build` en la raíz del proyecto: termina sin errores de tipos ni de Vite.
- Buscar `fetch(ENDPOINT` en `src/`: un solo resultado, en `src/envio.ts`.
- Buscar `Content-Type` en `src/`: solo aparece en el comentario de `envio.ts`.
- Buscar `from './useEnvio'` y `composables/useEnvio` en `src/`: solo en `MainForm.vue` (importando `useEnvio`).

### Checklist contra los requisitos
- RF6.1 / CA6.1 (guardar sin red) → pasos 2, 3, 6, 8.
- RF6.2 / CA6.2 (reintentos) → pasos 3, 4, 9.
- RF6.3 (indicador en las dos pantallas) → pasos 10, 11, 12.3.
- RF6.4 (marca en Registros, sin contar) → paso 12.
- RF6.5 y CA6.3 → en suspenso (decisión: sin control de duplicados).
- RF6.6 / CA6.4 (rechazados) → pasos 3 (desde la cola) y 6 (envío normal: como hoy).
- RF6.7 (no se borra sin decidirlo) → paso 9 (solo "Descartar" con confirmación, o respuesta del servidor).
- CA6.5 (sobrevive al cierre, también durante el envío) → pasos 2, 3, 6. CA6.6 (clave aparte) → paso 2. CA6.7 → build.

### Comprobaciones manuales (las hace quien prueba en el navegador, no el worker)

En `http://localhost:5173/excelCuentasManager/`, con la consola abierta. **Usar siempre un token falso para no escribir en la hoja real.**

**Preparación** (una vez):
```js
localStorage.setItem('copia-token', localStorage.getItem('api-cuentas-token') ?? '')
localStorage.removeItem('api-cuentas-pendientes')
```
**Simulador** (pegar; hay que volver a pegarlo tras cada recarga):
```js
window.__modo = 'ok'; window.__espera = 0; window.__mal = true
window.__enviados = []; window.__hoja = []; window.__gets = 0
window.fetch = async (url, op) => {
  const json = x => new Response(JSON.stringify(x))
  if (op?.method !== 'POST') {
    if (!String(url).includes('endpoint=records')) return json({ ok: false, message: 'prueba' })
    __gets++
    const anio = Number(new URL(url).searchParams.get('anio'))
    return json({ ok: true, data: { anio, records: __hoja.filter(r => r.anio === anio) } })
  }
  const c = JSON.parse(op.body)
  if (__modo === 'red') throw new TypeError('sin red')
  await new Promise(r => setTimeout(r, __espera))
  __enviados.push(c)
  if (__mal && c.concepto.startsWith('mal')) return json({ ok: false, error: 'Error guardando el registro.' })
  __hoja.push({ ...c, token: undefined, fila: 100 + __hoja.length })
  return json({ ok: true, message: 'Registro guardado', tipoGasto: c.tipoGasto, cantidad: c.cantidad, concepto: c.concepto })
}
window.__red = hay => {
  Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => hay })
  window.dispatchEvent(new Event(hay ? 'online' : 'offline'))
}
```
Después, guardar en Ajustes (desde la interfaz) el token `prueba`.

1. **Sin red**: `__red(false)`, guardar "uno" 1 €. Esperado: se pide confirmación; tarjeta azul "Guardado en el móvil"; cantidad y concepto vacíos; franja "Sin conexión · 1 pendiente"; `__enviados` vacío; `localStorage['api-cuentas-pendientes']` sin campo `token`.
2. Guardar "mal dos" 2 € y "tres" 3 €. Franja "Sin conexión · 3 pendientes". En "Ver": los tres, en ese orden, "Pendiente".
3. **Orden y rechazado en medio**: `__red(true)`. Esperado: `__enviados.map(x => x.concepto)` = `['uno','mal dos','tres']`; franja "1 no guardado"; en "Ver", "mal dos" con "No guardado: Error guardando el registro.". Las claves de `__enviados[0]` son solo `token, anio, mes, dia, tipoGasto, concepto, cantidad`.
4. **No se reintenta solo**: `__red(true)` otra vez y `document.dispatchEvent(new Event('visibilitychange'))`: `__enviados.length` sigue en 3.
5. **Reintento manual**: `__mal = false`, "Ver" → "Reintentar". Se envía "mal dos", el diálogo dice "No queda nada pendiente" y la franja desaparece. Volver a `__mal = true`.
6. **Rechazo en un envío normal**: con red, guardar "mal x". Esperado: tarjeta roja "Error guardando el registro."; concepto y cantidad **siguen escritos**; sin franja; `localStorage['api-cuentas-pendientes']` no existe. Cambiar el concepto a "bien x" y guardar: tarjeta verde y formulario vacío.
7. **Descartar**: `__red(false)`, guardar "mal y", `__red(true)`: "1 no guardado". "Descartar" → "No": sigue. "Descartar" → "Sí": desaparece y no hay POST nuevo.
8. **Fallo de red estando "en línea"**: `__modo = 'red'`, guardar "cuatro". Tarjeta azul; formulario vacío; franja "1 pendiente de enviar". "Ver" → "Reintentar": "No se ha podido enviar: No hay conexión o el servidor no responde". `__modo = 'ok'` → "Reintentar": se envía una vez.
9. **Envío normal lento, sin duplicarse**: `__espera = 5000; __enviados = []`, guardar "lento". Mientras dice "Enviando…": no hay franja ni bloque en Registros, pero `localStorage['api-cuentas-pendientes']` contiene "lento". Ejecutar `document.dispatchEvent(new Event('visibilitychange')); __red(true)`. Esperado: tarjeta verde, `__enviados` tiene "lento" **una sola vez** y la clave desaparece.
10. **Disparos simultáneos**: `__espera = 0; __red(false)`, guardar "a" y "b"; `__espera = 3000; __enviados = []`; `__red(true); document.dispatchEvent(new Event('visibilitychange')); __red(true)`. Mientras tanto guardar "nuevo" desde el formulario (botón "Enviando…" hasta su turno). Esperado: `__enviados` tiene "a", "nuevo", "b" o "a", "b", "nuevo", cada uno **una sola vez**. Volver a `__espera = 0`.
11. **Sin token**: `__red(false)`, guardar "c"; `localStorage.removeItem('api-cuentas-token')`; `__enviados = []`; `__red(true)`: ningún POST, sigue pendiente. "Ver" → "Reintentar": "Falta el token: guárdalo en Ajustes.". Guardar de nuevo `prueba` en Ajustes, "Reintentar": se envía.
12. **Categoría que ya no existe**: `__red(false)`, guardar "d"; en consola:
    `let q = JSON.parse(localStorage['api-cuentas-pendientes']); q[0].tipoGasto = 'NOEXISTE'; localStorage['api-cuentas-pendientes'] = JSON.stringify(q); __enviados = []; __red(true)`
    Esperado: "No guardado: La categoría ya no existe" y `__enviados` vacío. Descartarlo.
13. **Recargar con pendientes**: `__red(false)`, guardar "e"; **antes de recargar**, `localStorage.removeItem('api-cuentas-token')` (si no, al recargar se enviaría al script real). Recargar. Esperado: franja "1 pendiente de enviar" y "e" en "Ver". Pegar el simulador, guardar `prueba` en Ajustes, `__red(true)`: se envía y la franja desaparece.
14. **Cerrar durante "Enviando…"**: `__espera = 30000`, guardar "cierre". Mientras dice "Enviando…", `localStorage.removeItem('api-cuentas-token')` y recargar. Esperado: franja "1 pendiente de enviar" y "cierre" en "Ver". Pegar el simulador, guardar `prueba`, `__red(true)`: se envía.
15. **Registros**: en Registros, anotar tarjetas y balance. En Nuevo, `__red(false)`, guardar un gasto "f" 50 € con fecha de hoy y "g" con fecha de otro mes. En Registros (mes actual): "f" en "Sin guardar en la hoja" con "Pendiente"; "g" no; tarjetas, balance, desglose y vista Año iguales que antes; buscar "f" no la encuentra. En el mes de "g" sale "g".
16. **Se vacía con Registros a la vista**: estando en Registros, `__gets = 0; __red(true)`. Esperado: el bloque desaparece, `__gets` es 1 y "f" aparece en la lista normal.
17. **Datos corruptos**: `localStorage['api-cuentas-pendientes'] = '{basura'`, quitar el token, recargar: la app funciona y no hay franja.
18. **Sin espacio**: pegar el simulador, token `prueba`, `__red(false)` y
    `const s = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === 'api-cuentas-pendientes') throw new Error('lleno'); return s.call(this, k, v) }`
    Guardar: tarjeta roja "No hay conexión y no se ha podido guardar en el móvil" y el formulario conserva lo escrito. `__red(true)` y guardar: se envía con normalidad (tarjeta verde).
19. **Diseño (360×667)**: con franja en Nuevo, las categorías se pliegan si no caben y el Concepto no queda tapado; el diálogo con 8 pendientes hace scroll; arrastrar dentro del diálogo no cambia de pantalla; deslizar entre pantallas sigue animando bien.

**Limpieza obligatoria al terminar, en este orden** (para no enviar datos de prueba a la hoja):
```js
localStorage.removeItem('api-cuentas-pendientes')
localStorage.setItem('api-cuentas-token', localStorage.getItem('copia-token') ?? '')
localStorage.removeItem('copia-token')
location.reload()
```

## Riesgos

- **Duplicados** (aceptado): respuesta perdida, corte de los 60 s con el script aún trabajando, **cerrar o recargar la app durante un envío** (incluida la actualización automática del service worker) o dos pestañas. Se ven como filas repetidas en la hoja.
- Si se cierra la app durante un envío que el servidor iba a rechazar, al reintentarlo quedará como "No guardado".
- Tras un corte por tiempo, el script podría seguir escribiendo mientras sale el siguiente POST (caso muy raro).
- Un pendiente que provocara siempre una respuesta no JSON frenaría a los de detrás: se ve en "Ver" el motivo y se puede descartar.
- `navigator.onLine` es poco fiable: si dice que hay red y no la hay, el POST falla y queda pendiente igualmente; si dijera que no la hay habiéndola, los reintentos automáticos se saltan, pero "Reintentar" lo intenta siempre.
- En el móvil, abrir la app sin red depende del service worker de producción; en `npm run dev` no se puede probar con modo avión.
