# Plan: Pantalla "Pendientes" (tercera pestaña)

Requisitos: .claude/requirements/pantalla-pendientes.md

## Antes de empezar (leer entero)

- Proyecto: `D:\Desarrollo\excelCuentasManager\excelCuentasManager`, rama `develop`. Hay trabajo **sin commitear** (la cola sin conexión) sobre el que se construye. **No** hacer `git checkout`, `git restore`, `git stash`, `git reset`, `git commit` ni cambiar de rama.
- Hay un servidor de desarrollo en el puerto 5173. **No pararlo** ni arrancar otro.
- Los fragmentos "Buscar" son literales. Si no se encuentran tal cual, parar e informar.
- Entre el paso 2 y el 15 el proyecto puede no compilar; el build se ejecuta solo al final.

## Solución elegida

- **Navegación por lista**: el orden de `pantallas` (pantallas.ts) manda. `destinoDe` es "la anterior o la siguiente de la lista", la transición depende del **sentido** (`avanzar` / `retroceder`), no del destino, y la pastilla se calcula con dos variables CSS (`--total`, `--activa`). Saltar de Nuevo a Pendientes con la barra es un "avanzar" normal: sale Nuevo, entra Pendientes y Registros no interviene.
- **Pantalla**: `PendientesView.vue` (pantalla) + `cola/ItemCola.vue` (una fila con sus acciones). Sustituye a `DialogoPendientes.vue`, que se borra.
- **"Ver" de la franja**: emite un evento que sube hasta App.vue, igual que ya hace Registros con `@ajustes`.
- **Reintentar uno**: una tanda de `useCola` limitada a un `id`. Mientras hay cualquier tanda, los botones "Reintentar" y "Reintentar todo" están deshabilitados, y todo envío pasa por la fila de `envio.ts`: nunca hay dos `POST` a la vez.
- **Motivo del fallo**: campo opcional `causa` en la cola, con tres valores: `sin-conexion` ("sin conexión": no había red o la petición no llegó), `sin-respuesta` ("sin respuesta (lento)": `AbortError` del corte de 60 s) y `respuesta-no-valida` ("respuesta no válida": llegó respuesta pero no es JSON). Si falta (colas antiguas, o nunca intentado) se lee como "sin conexión". No se valida: un valor raro no debe hacer que se pierda el movimiento.

Alternativas descartadas:
- Casos especiales para tres pantallas en App.vue: habría que rehacerlos con la cuarta.
- Encolar los reintentos individuales mientras hay una tanda: más estado y casos límite; deshabilitar los botones basta.
- Store o `provide/inject` para navegar desde la franja: ya hay el patrón de eventos.
- Hacer obligatorio `causa` en la validación: descartaría las colas guardadas con el formato anterior.
- Icono encima del texto en la barra: cambia el estilo actual; la insignia va superpuesta al icono y no ocupa ancho.

## Contratos que no se pueden romper

- El `POST`: mismo payload (`token, anio, mes, dia, tipoGasto, concepto, cantidad`), sin cabecera `Content-Type`, solo en `src/envio.ts`. `id`, `motivo` y `causa` **no viajan**.
- `localStorage['api-cuentas-pendientes']` y `localStorage['api-cuentas-token']`: no renombrar claves ni campos existentes. `causa` es un campo **nuevo y opcional**.
- Nunca dos `POST` a la vez: todo envío usa `enviarMovimiento`.
- Lo que envía el formulario en directo (conjunto `enDirecto` de useCola) no se muestra, no se cuenta en la insignia y ninguna tanda lo coge. No tocar `guardarAntesDeEnviar`, `retirarDeCola`, `soltar` ni `releer`.
- Cada pantalla tiene **un único elemento raíz**. En `PendientesView.vue` no poner comentarios HTML ni nada fuera de `<main>` dentro de `<template>`.

## No tocar

- Apps Script, `src/config.ts`, `src/catalogo.ts`, `src/registros.ts`, `src/formato.ts`, `src/categorias.ts`, `src/style.css`, `src/main.ts`.
- `src/composables/useDeslizar.ts`, `useResultado.ts`, `useRegistros.ts`.
- `src/components/nuevo/*`, `src/components/registros/*`, `src/estilos/botones.css`.
- `package.json`, `vite.config.ts`, `.claude/requirements/`, otros planes.

## Pasos

### 1. `src/icons.ts`: icono nuevo

Buscar:
```ts
  movil: 'M8 3h8a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM11 18h2'
} as const
```
Sustituir por:
```ts
  movil: 'M8 3h8a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM11 18h2',
  nube: 'M7 18.5a4.5 4.5 0 0 1-.5-9a6 6 0 0 1 11.5 1.5a3.8 3.8 0 0 1-.5 7.500M12 20v-8M8.8 15.200L12 12l3.200 3.200'
} as const
```
- Comprobación: la clave `nube` existe y la línea anterior acaba en coma.

### 2. `src/cola.ts`: campo `causa` y `anotarFallo`

2a. Buscar:
```ts
/** Un movimiento en la cola. */
export interface MovimientoEnCola extends DatosMovimiento {
```
Sustituir por:
```ts
/**
 * Por qué no se pudo enviar: la petición no llegó, se cortó esperando la respuesta, o llegó una
 * respuesta que no es JSON.
 */
export type CausaFallo = 'sin-conexion' | 'sin-respuesta' | 'respuesta-no-valida'

/** Un movimiento en la cola. */
export interface MovimientoEnCola extends DatosMovimiento {
```

2b. Buscar:
```ts
  /** null = pendiente de enviar; un texto = rechazado al reintentarlo, con ese motivo. */
  motivo: string | null
}
```
Sustituir por:
```ts
  /** null = pendiente de enviar; un texto = rechazado al reintentarlo, con ese motivo. */
  motivo: string | null
  /**
   * Último intento fallido de un pendiente. Falta si nunca se ha intentado y en las colas guardadas
   * antes de que existiera: en los dos casos cuenta como 'sin-conexion'. A propósito no se valida al
   * leer, para no perder un movimiento por este dato.
   */
  causa?: CausaFallo
}
```

2c. Al final del archivo, después de la función `marcarRechazado`, añadir:
```ts

/** Deja un movimiento como pendiente (aunque estuviera rechazado), con la causa del fallo. */
export function anotarFallo(id: string, causa: CausaFallo): void {
  escribirCola(leerCola().map(m => (m.id === id ? { ...m, motivo: null, causa } : m)))
}
```
- Comprobación: `esMovimientoEnCola` y `anadirACola` no han cambiado.

### 3. `src/envio.ts`: el fallo dice su causa

3a. Buscar:
```ts
import { ENDPOINT } from './config'
```
Sustituir por:
```ts
import type { CausaFallo } from './cola'
import { ENDPOINT } from './config'
```

3b. Buscar:
```ts
  | { tipo: 'fallo'; motivo: string }
```
Sustituir por:
```ts
  | { tipo: 'fallo'; motivo: string; causa: CausaFallo }
```

3c. Buscar:
```ts
// Sin límite, una petición colgada (mala cobertura) dejaría parada la fila de envíos
const ESPERA_MAXIMA = 60_000
```
Sustituir por:
```ts
// Sin límite, una petición colgada (mala cobertura) dejaría parada la fila de envíos
const ESPERA_MAXIMA = 60_000

// AbortError solo lo provoca el corte por espera máxima: la petición salió y no se contestó a tiempo
const esCorte = (error: unknown) => error instanceof DOMException && error.name === 'AbortError'
```

3d. Buscar:
```ts
    } catch {
      return { tipo: 'fallo', motivo: 'No hay conexión o el servidor no responde' }
    }
```
Sustituir por:
```ts
    } catch (error) {
      return {
        tipo: 'fallo',
        motivo: 'No hay conexión o el servidor no responde',
        causa: esCorte(error) ? 'sin-respuesta' : 'sin-conexion'
      }
    }
```

3e. Buscar:
```ts
    } catch {
      return { tipo: 'fallo', motivo: 'Respuesta no válida del servidor' }
    }
```
Sustituir por:
```ts
    } catch (error) {
      // El corte también puede llegar a mitad de la respuesta
      return {
        tipo: 'fallo',
        motivo: 'Respuesta no válida del servidor',
        causa: esCorte(error) ? 'sin-respuesta' : 'respuesta-no-valida'
      }
    }
```
- Comprobación: el `fetch`, su cuerpo y `ESPERA_MAXIMA = 60_000` no han cambiado.

### 4. `src/composables/useEnvio.ts`: anotar la causa del envío en directo

4a. Buscar:
```ts
import { ref } from 'vue'
import { enviarMovimiento, type MovimientoEnvio } from '../envio'
```
Sustituir por:
```ts
import { ref } from 'vue'
import { anotarFallo } from '../cola'
import { enviarMovimiento, type MovimientoEnvio } from '../envio'
```

4b. Buscar:
```ts
      } else if (envio.tipo === 'fallo') {
        sinEnviar(id !== null)
```
Sustituir por:
```ts
      } else if (envio.tipo === 'fallo') {
        if (id) anotarFallo(id, envio.causa) // soltar() (en el finally) relee la cola
        sinEnviar(id !== null)
```
- Comprobación: la rama `!navigator.onLine` no cambia (sin `causa` = "sin conexión").

### 5. `src/composables/useCola.ts`: reintentar uno

5a. Buscar:
```ts
// Estado de la cola sin conexión y sus reintentos. El estado está a nivel de módulo: hay uno solo,
// compartido por Nuevo y Registros. La cola guardada está en cola.ts y el POST en envio.ts.
```
Sustituir por:
```ts
// Estado de la cola sin conexión y sus reintentos. El estado está a nivel de módulo: hay uno solo,
// compartido por las pantallas y la barra inferior. La cola guardada está en cola.ts y el POST en envio.ts.
```

5b. Buscar:
```ts
// con el botón "Reintentar". Con la app cerrada no se envía nada. Nunca hay dos tandas a la vez.
```
Sustituir por:
```ts
// con los botones de la pantalla Pendientes ("Reintentar todo" o "Reintentar" en un rechazado). Con la
// app cerrada no se envía nada. Nunca hay dos tandas a la vez.
```

5c. Buscar:
```ts
import {
  anadirACola,
  CLAVE_COLA,
```
Sustituir por:
```ts
import {
  anadirACola,
  anotarFallo,
  CLAVE_COLA,
```

5d. Buscar:
```ts
// La cola se relee en cada vuelta: puede haber entrado o salido algo mientras se enviaba
async function recorrer(conRechazados: boolean): Promise<boolean> {
```
Sustituir por:
```ts
// La cola se relee en cada vuelta: puede haber entrado o salido algo mientras se enviaba.
// Con soloId se envía únicamente ese, esté pendiente o rechazado
async function recorrer(conRechazados: boolean, soloId?: string): Promise<boolean> {
```

5e. Buscar:
```ts
    const m = leerCola().find(
      x => !enDirecto.has(x.id) && !vistos.has(x.id) && (conRechazados || x.motivo === null)
    )
```
Sustituir por:
```ts
    const m = leerCola().find(
      x => !enDirecto.has(x.id) && !vistos.has(x.id) &&
        (soloId ? x.id === soloId : conRechazados || x.motivo === null)
    )
```

5f. Buscar:
```ts
    // Sin red: se deja todo como está y se para, para no desordenar
    if (envio.tipo === 'fallo') {
      ultimoFallo.value = envio.motivo
      return enviados
    }
```
Sustituir por:
```ts
    // Sin red: queda pendiente (aunque estuviera rechazado) y se para, para no desordenar
    if (envio.tipo === 'fallo') {
      ultimoFallo.value = envio.motivo
      anotarFallo(m.id, envio.causa)
      releer()
      return enviados
    }
```

5g. Sustituir **todo** el bloque que empieza en la línea
`let tanda: Promise<void> | null = null`
y termina en la llave de cierre de la función `vaciarCola` (justo antes de `/** Engancha los reintentos automáticos.`) por:
```ts
let tanda: Promise<void> | null = null
let otraPasada = false // ha llegado un aviso de reintento durante la tanda
let otraConRechazados = false

// Arranca una tanda (quien llama ya ha comprobado que no hay otra). Con soloId, la primera pasada
// envía solo ese; las que se pidan mientras tanto son pasadas normales
function lanzarTanda(conRechazados: boolean, soloId?: string): Promise<void> {
  enviando.value = true
  tanda = (async () => {
    let enviados = false
    let rechazados = conRechazados
    let solo = soloId
    try {
      do {
        otraPasada = false
        otraConRechazados = false
        ultimoFallo.value = null
        if (await recorrer(rechazados, solo)) enviados = true
        rechazados = otraConRechazados
        solo = undefined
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
  return lanzarTanda(manual)
}

// Reintento a mano de un solo movimiento. Con una tanda en marcha no hace nada: la interfaz tiene
// el botón deshabilitado mientras dura
function reintentarUno(id: string): Promise<void> {
  return tanda ?? lanzarTanda(false, id)
}
```

5h. Buscar:
```ts
 * `tandasConEnvios`, `reintentar()` (manual) y `descartar(id)`
```
Sustituir por:
```ts
 * `tandasConEnvios`, `reintentar()` (todo, a mano), `reintentarUno(id)` y `descartar(id)`
```

5i. Buscar:
```ts
    reintentar: () => vaciarCola(true),
    descartar: retirarDeCola
```
Sustituir por:
```ts
    reintentar: () => vaciarCola(true),
    reintentarUno,
    descartar: retirarDeCola
```
- Comprobación: solo hay una declaración de `let tanda`, y `iniciarCola` no ha cambiado.

### 6. Crear `src/components/cola/ItemCola.vue`

Contenido completo:
```vue
<script setup lang="ts">
// Una fila de la pantalla Pendientes: el movimiento, por qué no está en la hoja y sus acciones.
// Descartar se confirma en la propia fila. No toca la cola: avisa a PendientesView.
import { computed, ref } from 'vue'
import AppIcon from '../AppIcon.vue'
import type { MovimientoEnColaVista } from '../../composables/useCola'
import { MESES } from '../../config'
import { eurosDeMovimiento } from '../../formato'

const props = defineProps<{
  movimiento: MovimientoEnColaVista
  /** true mientras hay una tanda en marcha: no se puede pedir otro envío. */
  ocupado: boolean
}>()
const emit = defineEmits<{
  /** Enviar solo este (el botón solo existe en los rechazados). */
  reintentar: []
  /** Ya confirmado: quitarlo de la cola. */
  descartar: []
}>()

const confirmando = ref(false)

const rechazado = computed(() => props.movimiento.motivo !== null)

const porQue = computed(() => {
  const m = props.movimiento
  if (m.enviando) return 'Enviando…'
  if (m.motivo !== null) return m.motivo
  if (m.causa === 'sin-respuesta') return 'sin respuesta (lento)'
  if (m.causa === 'respuesta-no-valida') return 'respuesta no válida'
  // Sin causa (nunca intentado o cola con el formato anterior) cuenta como sin conexión
  return 'sin conexión'
})

// La fecha que se confirmó, p. ej. "18 dic 2026"
const fecha = computed(() =>
  new Date(props.movimiento.anio, MESES.indexOf(props.movimiento.mes), props.movimiento.dia)
    .toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' })
)

function confirmarDescarte() {
  confirmando.value = false
  emit('descartar')
}
</script>

<template>
  <li>
    <div class="fila">
      <span class="icono"><AppIcon :name="movimiento.icon" /></span>
      <span class="textos">
        <span class="concepto">{{ movimiento.concepto }}</span>
        <span class="detalle">{{ movimiento.label }} · {{ fecha }}</span>
        <span class="estado" :class="movimiento.enviando ? 'enviando' : rechazado ? 'rechazado' : 'pendiente'">{{ porQue }}</span>
      </span>
      <span class="importe">{{ eurosDeMovimiento(movimiento) }}</span>
    </div>

    <div v-if="confirmando" class="acciones">
      <span class="pregunta">¿Descartar? No se guardará.</span>
      <button type="button" @click="confirmando = false">No</button>
      <button type="button" class="descartar" :disabled="movimiento.enviando" @click="confirmarDescarte">Sí</button>
    </div>
    <div v-else class="acciones">
      <button v-if="rechazado" type="button" class="reintentar" :disabled="ocupado" @click="emit('reintentar')">Reintentar</button>
      <button type="button" class="descartar" :disabled="movimiento.enviando" @click="confirmando = true">Descartar</button>
    </div>
  </li>
</template>

<style scoped src="../../estilos/botones.css"></style>

<style scoped>
li {
  padding: 8px 0 0;
  border-bottom: 1px solid #e3e6eb;
}

.fila,
.acciones {
  display: flex;
  align-items: center;
  gap: 10px;
}

.acciones {
  justify-content: flex-end;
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

.estado {
  font-size: 0.8rem;
  overflow-wrap: anywhere;
}

.estado.pendiente {
  color: #7a4b00;
}

.estado.rechazado {
  color: #b3261e;
}

.estado.enviando {
  color: var(--brand);
}

.importe {
  font-weight: 600;
  white-space: nowrap;
}

.pregunta {
  flex: 1;
  min-width: 0;
  font-size: 0.8rem;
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

.acciones button.reintentar {
  color: var(--brand);
}

.acciones button.descartar {
  color: #b3261e;
}

.acciones button:disabled {
  opacity: 0.4;
  cursor: default;
}
</style>
```
- Comprobación: el archivo existe.

### 7. Crear `src/components/PendientesView.vue`

Contenido completo (un solo elemento raíz, `<main>`):
```vue
<script setup lang="ts">
// Pantalla "Pendientes": lo que no consta que esté en la hoja. Rechazados arriba ("No guardados") y
// pendientes de enviar debajo, cada grupo en el orden de la cola. Reintentar y descartar. Los datos
// salen de composables/useCola.ts y cada fila es components/cola/ItemCola.vue. Lo que el formulario
// está enviando en ese momento no aparece. Expone enfocar() para quien llega desde la franja "Ver".
import { computed, ref, watch } from 'vue'
import AppIcon from './AppIcon.vue'
import ItemCola from './cola/ItemCola.vue'
import { useCola } from '../composables/useCola'
import { CLAVE_TOKEN } from '../config'

const props = defineProps<{
  /** true cuando esta pantalla está a la vista (siempre existe, solo se oculta). */
  activa: boolean
}>()

const { movimientosEnCola, enviando, enLinea, ultimoFallo, reintentar, reintentarUno, descartar } = useCola()

const sinToken = ref(false)
const titulo = ref<HTMLElement | null>(null)

const grupos = computed(() =>
  [
    { titulo: 'No guardados', lista: movimientosEnCola.value.filter(m => m.motivo !== null) },
    { titulo: 'Pendientes de enviar', lista: movimientosEnCola.value.filter(m => m.motivo === null) }
  ].filter(g => g.lista.length)
)

// La línea bajo la cabecera; con solo rechazados y red no hay nada que decir
const estado = computed(() => {
  const hayPendientes = movimientosEnCola.value.some(m => m.motivo === null)
  if (enviando.value) return 'Enviando…'
  if (!enLinea.value) return hayPendientes ? 'Sin conexión · se enviarán solos al volver la red' : 'Sin conexión'
  if (ultimoFallo.value) return `No se ha podido enviar: ${ultimoFallo.value}`
  return hayPendientes ? 'Se enviarán solos' : ''
})

// Sin token la tanda no haría nada: se dice por qué
function conToken(accion: () => void) {
  sinToken.value = !localStorage.getItem(CLAVE_TOKEN)
  if (!sinToken.value) accion()
}

// Al salir y volver, el aviso del token puede estar ya resuelto
watch(() => props.activa, () => {
  sinToken.value = false
})

// preventScroll: la pantalla todavía está entrando desde un lado
defineExpose({ enfocar: () => titulo.value?.focus({ preventScroll: true }) })
</script>

<template>
  <main class="pendientes">
    <header class="top">
      <h2 ref="titulo" tabindex="-1">Pendientes</h2>
      <button
        v-if="movimientosEnCola.length"
        type="button"
        class="todo"
        :disabled="enviando"
        @click="conToken(reintentar)"
      ><AppIcon name="refresh" />Reintentar todo</button>
    </header>

    <template v-if="movimientosEnCola.length">
      <p v-if="estado" class="conexion" role="status">{{ estado }}</p>
      <p v-if="sinToken" class="aviso" role="alert">Falta el token: guárdalo en Ajustes.</p>

      <section v-for="g in grupos" :key="g.titulo">
        <h3>{{ g.titulo }} · {{ g.lista.length }}</h3>
        <ul>
          <ItemCola
            v-for="m in g.lista"
            :key="m.id"
            :movimiento="m"
            :ocupado="enviando"
            @reintentar="conToken(() => reintentarUno(m.id))"
            @descartar="descartar(m.id)"
          />
        </ul>
      </section>
    </template>

    <div v-else class="vacia">
      <span class="hecho"><AppIcon name="check" /></span>
      <p class="principal">Todo está guardado en la hoja</p>
      <p>Aquí aparecerá lo que se apunte sin conexión o no se pueda guardar.</p>
    </div>
  </main>
</template>

<style scoped src="../estilos/botones.css"></style>

<style scoped>
.pendientes {
  flex: 1;
  width: 100%;
  max-width: 480px;
  min-width: 300px;
  margin: 0 auto;
  padding: calc(8px + env(safe-area-inset-top)) 16px 16px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  text-align: left;
  color: var(--ink);
  background: #ffffff;
}

.top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

h2 {
  margin: 0;
  color: var(--brand);
  font-size: 1.4rem;
  font-weight: 600;
  line-height: 44px;
}

/* Recibe el foco por código al llegar desde "Ver"; no es un control, así que sin recuadro */
h2:focus {
  outline: none;
}

.todo {
  display: flex;
  align-items: center;
  gap: 6px;
  min-height: 44px;
  padding: 0 14px;
  border: none;
  border-radius: 12px;
  background: var(--brand-soft);
  color: var(--brand);
  font-size: 0.85rem;
  font-weight: 600;
  cursor: pointer;
}

.todo:disabled {
  opacity: 0.4;
  cursor: default;
}

.conexion {
  margin: 4px 0;
  font-size: 0.85rem;
  color: var(--muted);
  overflow-wrap: anywhere;
}

.aviso {
  margin: 4px 0;
  font-size: 0.85rem;
  color: #7a4b00;
}

h3 {
  margin: 14px 0 0;
  padding-bottom: 4px;
  border-bottom: 1px solid #e3e6eb;
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--muted);
}

ul {
  list-style: none;
  margin: 0;
  padding: 0;
}

.vacia {
  margin-top: 64px;
  text-align: center;
  color: var(--muted);
}

.hecho {
  display: inline-grid;
  place-items: center;
  width: 64px;
  height: 64px;
  border-radius: 50%;
  background: #e8f5e9;
  color: #2e7d32;
  font-size: 2rem;
}

.principal {
  margin-bottom: 4px;
  font-weight: 600;
  color: var(--ink);
}

.vacia p:last-child {
  margin-top: 0;
  font-size: 0.85rem;
}
</style>
```
- Comprobación: en `<template>` solo cuelga `<main>`, sin comentarios antes ni después.

### 8. `src/pantallas.ts`: tercera pantalla

Sustituir el contenido completo por:
```ts
// Las pantallas de la app y lo que muestra de cada una la barra inferior. No hay router:
// App.vue enseña una u otra. El orden de la lista es el orden de izquierda a derecha, y de él salen
// el gesto de deslizar, el sentido de la transición y la pastilla de la barra.
import type { IconName } from './icons'

/** Identificador de cada pantalla. */
export type Pantalla = 'nuevo' | 'registros' | 'pendientes'

/** Botones de la barra inferior. */
export const pantallas: { id: Pantalla; label: string; icon: IconName }[] = [
  { id: 'nuevo', label: 'Nuevo', icon: 'plus' },
  { id: 'registros', label: 'Registros', icon: 'list' },
  { id: 'pendientes', label: 'Pendientes', icon: 'nube' }
]
```
- Comprobación: tres elementos, en ese orden.

### 9. `src/estilos/transicion-pantallas.css`: por sentido, no por destino

Sustituir el contenido completo por:
```css
/* Deslizamiento entre pantallas. Lo carga App.vue (scoped).
   Las clases avanzar-* (hacia una pantalla de la derecha) y retroceder-* (hacia una de la izquierda)
   las pone <Transition> de Vue según su "name". */
.pantallas {
  position: relative;
  flex: 1;
  display: flex;
  flex-direction: column;
  transition: transform 0.25s ease;
}

/* Mientras se arrastra, la pantalla sigue al dedo sin retraso */
.pantallas.arrastrando {
  transition: none;
  user-select: none;
}

.avanzar-enter-active,
.avanzar-leave-active,
.retroceder-enter-active,
.retroceder-leave-active {
  transition: transform 0.3s cubic-bezier(0.2, 0.8, 0.2, 1);
}

/* La que sale se superpone (no empuja a la que entra) */
.avanzar-leave-active,
.retroceder-leave-active {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
}

/* Arrancan desde donde quedó el dedo (--desde) */
.avanzar-enter-from {
  transform: translateX(calc(100% + var(--desde)));
}

.avanzar-leave-from,
.retroceder-leave-from {
  transform: translateX(var(--desde));
}

.avanzar-leave-to {
  transform: translateX(-100%);
}

.retroceder-enter-from {
  transform: translateX(calc(-100% + var(--desde)));
}

.retroceder-leave-to {
  transform: translateX(100%);
}

@media (prefers-reduced-motion: reduce) {
  .pantallas,
  .avanzar-enter-active,
  .avanzar-leave-active,
  .retroceder-enter-active,
  .retroceder-leave-active {
    transition: none;
  }
}
```
- Comprobación: no queda `a-registros` ni `a-nuevo` en este archivo.

### 10. `src/components/BarraNavegacion.vue`: N botones e insignia

Sustituir el contenido completo por:
```vue
<script setup lang="ts">
// Barra inferior fija con los botones de pantalla y la pastilla que se desliza bajo el activo.
// No cambia de pantalla por sí misma: avisa a App.vue, que es quien manda.
// La pastilla se reparte según cuántas pantallas haya. "Pendientes" lleva el número de la cola.
import { computed } from 'vue'
import AppIcon from './AppIcon.vue'
import { pantallas, type Pantalla } from '../pantallas'

const props = defineProps<{
  /** Pantalla que se está viendo. */
  pantalla: Pantalla
  /** Movimientos sin guardar en la hoja (pendientes y rechazados); con 0 no hay insignia. */
  sinGuardar: number
}>()
const emit = defineEmits<{
  /** Se ha pulsado el botón de una pantalla. */
  cambiar: [id: Pantalla]
}>()

const activa = computed(() => pantallas.findIndex(p => p.id === props.pantalla))
</script>

<template>
  <nav class="nav" aria-label="Pantallas">
    <div class="selector" :style="{ '--total': pantallas.length, '--activa': activa }">
      <button
        v-for="p in pantallas"
        :key="p.id"
        type="button"
        :class="{ on: pantalla === p.id }"
        :aria-current="pantalla === p.id ? 'page' : undefined"
        :aria-label="p.id === 'pendientes' && sinGuardar ? `${p.label}, ${sinGuardar} sin guardar` : undefined"
        @click="emit('cambiar', p.id)"
      >
        <span class="nav-icono">
          <AppIcon :name="p.icon" class="nav-icon" />
          <span v-if="p.id === 'pendientes' && sinGuardar" class="insignia" aria-hidden="true">{{ sinGuardar > 99 ? '99+' : sinGuardar }}</span>
        </span>
        {{ p.label }}
      </button>
    </div>
  </nav>
</template>

<style scoped>
.nav {
  position: sticky;
  bottom: 0;
  width: 100%;
  max-width: 480px;
  height: var(--nav-alto);
  margin: 0 auto;
  padding: 5px 16px 0;
  box-sizing: border-box;
  background: #ffffff;
  border-top: 1px solid #e3e6eb;
}

.selector {
  position: relative;
  display: flex;
  padding: 3px;
  border-radius: 14px;
  background: #f0f2f5;
}

/* Pastilla que se desliza bajo la pantalla activa. Mide lo que un botón (el 6px es el padding) */
.selector::before {
  content: '';
  position: absolute;
  top: 3px;
  bottom: 3px;
  left: 3px;
  width: calc((100% - 6px) / var(--total));
  border-radius: 11px;
  background: var(--brand);
  transform: translateX(calc(var(--activa) * 100%));
  transition: transform 0.25s ease;
}

.selector button {
  position: relative;
  flex: 1;
  /* Sin esto un texto largo ensancharía su botón y la pastilla no coincidiría */
  min-width: 0;
  min-height: 44px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 0;
  border: none;
  background: transparent;
  color: var(--muted);
  font-family: inherit;
  /* Algo menor que el texto normal para que "Pendientes" quepa con tres botones a 360 px */
  font-size: 0.85rem;
  font-weight: 600;
  white-space: nowrap;
  cursor: pointer;
  transition: color 0.25s ease;
}

.selector button.on {
  color: #ffffff;
}

.nav-icono {
  position: relative;
  display: flex;
}

.nav-icon {
  font-size: 1.25rem;
}

/* Anclada por la derecha: con dos cifras crece sobre el icono y no tapa el texto */
.insignia {
  position: absolute;
  top: -7px;
  right: -6px;
  min-width: 16px;
  height: 16px;
  padding: 0 3px;
  box-sizing: border-box;
  border: 1px solid #ffffff;
  border-radius: 8px;
  background: #c62828;
  color: #ffffff;
  font-size: 0.65rem;
  line-height: 14px;
  text-align: center;
}

@media (prefers-reduced-motion: reduce) {
  .selector::before,
  .selector button {
    transition: none;
  }
}
</style>
```
- Comprobación: no queda la clase `segunda`.

### 11. `src/components/cola/FranjaPendientes.vue`: "Ver" avisa en vez de abrir un diálogo

11a. Buscar:
```ts
// Franja "N pendientes" con el botón "Ver". La usan Nuevo y Registros; solo se ve si hay algo en la
// cola. El diálogo queda fuera del v-if para que no desaparezca si la cola se vacía estando abierto.
import { computed, ref } from 'vue'
import DialogoPendientes from './DialogoPendientes.vue'
import { useCola } from '../../composables/useCola'

const { cola, enLinea } = useCola()
const dialogo = ref<InstanceType<typeof DialogoPendientes> | null>(null)
```
Sustituir por:
```ts
// Franja "N pendientes" con el botón "Ver". La usan Nuevo y Registros; solo se ve si hay algo en la
// cola. No cambia de pantalla: avisa, y App.vue lleva a Pendientes.
import { computed } from 'vue'
import { useCola } from '../../composables/useCola'

const emit = defineEmits<{
  /** Se ha pulsado "Ver". */
  ver: []
}>()

const { cola, enLinea } = useCola()
```

11b. Buscar:
```html
    <button type="button" @click="dialogo?.abrir()">Ver</button>
  </div>
  <DialogoPendientes ref="dialogo" />
```
Sustituir por:
```html
    <button type="button" @click="emit('ver')">Ver</button>
  </div>
```
- Comprobación: no aparece `dialogo` en el archivo.

### 12. `src/components/MainForm.vue`: subir el evento

12a. Buscar:
```ts
defineExpose({ abrirAjustes })
```
Sustituir por:
```ts
defineExpose({ abrirAjustes })
const emit = defineEmits<{
  /** El usuario pide ver la pantalla Pendientes desde la franja. */
  pendientes: []
}>()
```

12b. Buscar:
```html
    <FranjaPendientes />
```
Sustituir por:
```html
    <FranjaPendientes @ver="emit('pendientes')" />
```
- Comprobación: la plantilla sigue teniendo un único `<div class="app">` raíz.

### 13. `src/components/RegistrosView.vue`: subir el evento

13a. Buscar:
```ts
  /** El usuario pide ir a Ajustes porque no hay token. */
  ajustes: []
}>()
```
Sustituir por:
```ts
  /** El usuario pide ir a Ajustes porque no hay token. */
  ajustes: []
  /** El usuario pide ver la pantalla Pendientes desde la franja. */
  pendientes: []
}>()
```

13b. Buscar:
```html
    <FranjaPendientes />
```
Sustituir por:
```html
    <FranjaPendientes @ver="emit('pendientes')" />
```
- Comprobación: nada más cambia en el archivo.

### 14. `src/App.vue`: tres pantallas

14a. Sustituir **todo** el bloque `<script setup lang="ts">…</script>` por:
```vue
<script setup lang="ts">
// Marco de la app. Muestra una de las pantallas (MainForm = Nuevo, RegistrosView = Registros,
// PendientesView = Pendientes) y la barra inferior. Se cambia con la barra, deslizando
// (composables/useDeslizar.ts) o con "Ver" en la franja de pendientes, siempre a través de
// cambiarPantalla().
import { nextTick, ref } from 'vue'
import BarraNavegacion from './components/BarraNavegacion.vue'
import MainForm from './components/MainForm.vue'
import PendientesView from './components/PendientesView.vue'
import RegistrosView from './components/RegistrosView.vue'
import { useCola } from './composables/useCola'
import { useDeslizar } from './composables/useDeslizar'
import { pantallas, type Pantalla } from './pantallas'

const pantalla = ref<Pantalla>('nuevo')
const formulario = ref<InstanceType<typeof MainForm> | null>(null)
const vistaPendientes = ref<InstanceType<typeof PendientesView> | null>(null)
const { cola } = useCola() // para el número de la barra

// Las pantallas están "una al lado de la otra", en el orden de la lista de pantallas.ts.
// La transición desliza la que sale y la que entra en el sentido que toca.
const transicion = ref<'avanzar' | 'retroceder'>('avanzar')
const desde = ref(0) // px desde los que arranca la transición (lo arrastrado al soltar)

const posicion = (id: Pantalla) => pantallas.findIndex(p => p.id === id)

// La pantalla a la que se iría arrastrando en ese sentido (o null si no hay)
const destinoDe = (dx: number): Pantalla | null =>
  pantallas[posicion(pantalla.value) + (dx < 0 ? 1 : -1)]?.id ?? null

const { arrastre, arrastrando, alPulsar, alMover, alSoltar, terminarArrastre, alClicar, alPulsarCaptura } =
  useDeslizar(destinoDe, cambiarPantalla)

function cambiarPantalla(id: Pantalla, arrastrado = 0) {
  if (id === pantalla.value) return
  transicion.value = posicion(id) > posicion(pantalla.value) ? 'avanzar' : 'retroceder'
  desde.value = arrastrado
  arrastre.value = 0
  pantalla.value = id
  window.scrollTo(0, 0)
}

// Registros pide ir a Ajustes cuando falta el token; Ajustes vive dentro de Nuevo
function irAAjustes() {
  cambiarPantalla('nuevo')
  formulario.value?.abrirAjustes()
}

// "Ver" de la franja: su botón desaparece con la pantalla, así que el foco pasa al título
async function verPendientes() {
  cambiarPantalla('pendientes')
  await nextTick()
  vistaPendientes.value?.enfocar()
}
</script>
```

14b. En el `<template>`, buscar:
```html
      <Transition :name="transicion">
        <MainForm ref="formulario" v-show="pantalla === 'nuevo'" />
      </Transition>
      <Transition :name="transicion">
        <RegistrosView v-show="pantalla === 'registros'" :activa="pantalla === 'registros'" @ajustes="irAAjustes" />
      </Transition>
    </div>

    <BarraNavegacion :pantalla="pantalla" @cambiar="cambiarPantalla" />
```
Sustituir por:
```html
      <Transition :name="transicion">
        <MainForm ref="formulario" v-show="pantalla === 'nuevo'" @pendientes="verPendientes" />
      </Transition>
      <Transition :name="transicion">
        <RegistrosView
          v-show="pantalla === 'registros'"
          :activa="pantalla === 'registros'"
          @ajustes="irAAjustes"
          @pendientes="verPendientes"
        />
      </Transition>
      <Transition :name="transicion">
        <PendientesView ref="vistaPendientes" v-show="pantalla === 'pendientes'" :activa="pantalla === 'pendientes'" />
      </Transition>
    </div>

    <BarraNavegacion :pantalla="pantalla" :sin-guardar="cola.length" @cambiar="cambiarPantalla" />
```
- Comprobación: tres `<Transition>`; los bloques `<style>` no cambian.

### 15. Borrar `src/components/cola/DialogoPendientes.vue`

Ejecutar en PowerShell:
```powershell
Remove-Item 'D:\Desarrollo\excelCuentasManager\excelCuentasManager\src\components\cola\DialogoPendientes.vue'
```
- Comprobación: buscar en `src/` el patrón `DialogoPendientes|a-registros|a-nuevo|segunda\b` → 0 coincidencias. Si aparece `segunda` como palabra dentro de un comentario sin relación con la barra, no es un problema.

### 16. Actualizar knowledge

Las líneas `Verificado: 2026-12-22` ya tienen la fecha del día; dejarlas como están.

#### 16.1 `.claude/knowledge/contracts.md`

a) En "Almacenamiento local", sustituir la viñeta completa que empieza por ``- `localStorage['api-cuentas-pendientes']`:`` por:

```
- `localStorage['api-cuentas-pendientes']`: la cola de movimientos que no consta que estén en la hoja ([src/cola.ts](../../src/cola.ts)). Array en orden de llegada de `{ id, anio, mes, dia, tipoGasto, concepto, cantidad, motivo, causa? }`. Todo envío del formulario se guarda aquí **antes** del `POST` y se quita cuando el servidor responde (guardado o rechazado). `motivo: null` = pendiente; texto = rechazado al reintentarlo desde la cola. `causa` es el último intento fallido de un pendiente: `"sin-conexion"` (la petición no llegó), `"sin-respuesta"` (cortada a los 60 s) o `"respuesta-no-valida"` (llegó una respuesta que no es JSON). Es opcional y no se valida: si falta (nunca intentado, o cola del formato anterior) cuenta como `"sin-conexion"`. El token no se guarda aquí. Los elementos no válidos se ignoran; con la cola vacía se borra la clave. **No renombrar la clave ni los campos**: se perderían movimientos sin enviar.
```

b) En la sección del payload, sustituir `su `id` y su `motivo` no viajan.` por `su `id`, su `motivo` y su `causa` no viajan.`

c) En "Respuesta", sustituir `En los dos casos el movimiento se queda en la cola como pendiente (el texto se ve en la lista al reintentar).` por `En los dos casos el movimiento se queda en la cola como pendiente, con su `causa` (el texto se ve en la pantalla Pendientes al reintentar).`

#### 16.2 `.claude/knowledge/features.md`

a) Sustituir `Un selector fijo en la parte inferior cambia entre las dos pantallas. Lo escrito en el formulario se conserva al cambiar.` por:
```
Una barra fija en la parte inferior cambia entre las tres pantallas, en este orden: **Nuevo · Registros · Pendientes**. Lo escrito en el formulario se conserva al cambiar. La pestaña Pendientes lleva un número rojo con los movimientos sin guardar (pendientes y no guardados) cuando hay alguno ("99+" a partir de 100).
```

b) Sustituir `hacia la izquierda va a Registros y hacia la derecha a Nuevo, como si estuvieran una al lado de la otra.` por `hacia la izquierda va a la pantalla siguiente de la barra y hacia la derecha a la anterior, como si estuvieran una al lado de la otra.`

c) Sustituir `en el diálogo de confirmar, en el de pendientes, en el desplegable` por `en el diálogo de confirmar, en el desplegable`.

d) Después de la línea `- **Registros**: consulta de los movimientos guardados (ver "Consultar movimientos").` añadir:
```
- **Pendientes**: lo que no consta que esté en la hoja (ver "Pantalla Pendientes").
```

e) En "Guardar sin conexión (cola)", sustituir la viñeta completa que empieza por `- "Ver" abre la lista:` por:
```
- "Ver" lleva a la pestaña Pendientes.
```

f) Justo antes de `## Consultar movimientos (Registros)` insertar:
```
## Pantalla Pendientes

- Cabecera "Pendientes" con "Reintentar todo" (si hay algo), que envía rechazados y pendientes en el orden de la cola, también sin conexión aparente.
- Debajo, una línea de estado: "Enviando…", "Sin conexión · se enviarán solos al volver la red", "No se ha podido enviar: motivo" o "Se enviarán solos". Sin token, al reintentar avisa "Falta el token: guárdalo en Ajustes.".
- **No guardados · N** (rechazados): icono, concepto, categoría y fecha, importe, motivo en rojo, "Reintentar" (solo ese) y "Descartar". Si vuelve a rechazarse se actualiza el motivo; si falla por red pasa a pendiente.
- **Pendientes de enviar · N**: igual, con el porqué en ámbar ("sin conexión", "sin respuesta (lento)" o "respuesta no válida") y solo "Descartar".
- Descartar se confirma en la propia fila. El que se está enviando pone "Enviando…" y no se puede descartar; mientras hay un envío de la cola en marcha no se puede pedir otro. El que se está enviando desde el formulario no aparece.
- Vacía: icono verde, "Todo está guardado en la hoja".

```

g) En la sección "Consultar movimientos", sustituir `fijo justo encima de la barra Nuevo/Registros` por `fijo justo encima de la barra de pantallas`.

#### 16.3 `.claude/knowledge/architecture.md`

a) Sustituir `Cambia entre las dos pantallas. Usa` por `Cambia entre las tres pantallas. Usa`.

b) Sustituir `| Lista de pantallas de la barra inferior |` por `| Lista de pantallas. Su orden gobierna la barra, el deslizamiento y la transición |`.

c) Sustituir `| Barra inferior Nuevo / Registros |` por `| Barra inferior Nuevo / Registros / Pendientes, con el número de la cola |`.

d) Sustituir `Franja "N pendientes · Ver" (en las dos pantallas)` por `Franja "N pendientes · Ver" (en Nuevo y Registros); "Ver" emite un evento que llega a App.vue`.

e) Sustituir la fila completa de `DialogoPendientes.vue` por estas dos:
```
| [src/components/PendientesView.vue](../../src/components/PendientesView.vue) | Pantalla Pendientes: grupos, estado de la conexión y "Reintentar todo" |
| [src/components/cola/ItemCola.vue](../../src/components/cola/ItemCola.vue) | Una fila de Pendientes: motivo, reintentar y descartar |
```

f) En "Tocar el envío o la cola", sustituir el punto `2. Un reintento nuevo (otro evento) llama a `vaciarCola()`; no recorrer la cola por otro lado.` por:
```
2. Un reintento nuevo (otro evento) llama a `vaciarCola()` (o `reintentarUno(id)` de `useCola`); no recorrer la cola por otro lado.
```

g) Sustituir la sección completa "### Añadir una pantalla" (desde ese título hasta justo antes de "### Añadir una vista a Registros") por:
```
### Añadir una pantalla
El ejemplo a copiar es Pendientes. El deslizamiento, el sentido de la transición y la pastilla salen solos del orden de la lista.
1. [pantallas.ts](../../src/pantallas.ts): añadir el identificador a `Pantalla` y su botón a `pantallas`, en el sitio que le toque de izquierda a derecha (icono en [icons.ts](../../src/icons.ts)).
2. [App.vue](../../src/App.vue): otra `<Transition :name="transicion">` con el componente en `v-show`. El componente debe tener un único elemento raíz, sin comentarios fuera de él en la plantilla.
3. [BarraNavegacion.vue](../../src/components/BarraNavegacion.vue): comprobar que los textos caben a 360 px (con tres van justos).

```

#### 16.4 `.claude/knowledge/decisions.md`

Insertar justo antes de `## 2026-12-22 · Cola sin conexión, sin controlar duplicados`:
```
## 2026-12-22 · Pendientes es una tercera pestaña
- **Decisión**: pestaña fija "Pendientes" con insignia, que sustituye al diálogo de la cola; "Ver" de la franja lleva a ella. La navegación se calcula por el orden de `pantallas` (sin casos por pantalla). Reintentar uno es una tanda limitada a ese `id`; mientras hay una tanda, los botones de reintentar están deshabilitados. La cola guarda la `causa` del fallo (tres valores) como campo opcional sin validar.
- **Motivo**: un sitio siempre a mano para ver lo que no está en la hoja; deshabilitar es más simple que encolar peticiones; validar `causa` descartaría las colas antiguas.
- **Descartado**: mantener además el diálogo (dos sitios para lo mismo); casos especiales para tres pantallas; historial de enviados.

```

- Comprobación: buscar en `.claude/knowledge/` el patrón `DialogoPendientes|dos pantallas` → solo puede quedar "Dos pantallas con selector inferior" en la entrada antigua de decisions.md (es historia, se deja).

## Verificación final

1. En `D:\Desarrollo\excelCuentasManager\excelCuentasManager`, ejecutar `npm run build`. Esperado: termina sin errores de `vue-tsc` ni de Vite. Si `npm` no está disponible, decirlo en "Incidencias"; no darlo por bueno.
2. `git status --short`: aparecen como nuevos `src/components/PendientesView.vue` y `src/components/cola/ItemCola.vue`; `DialogoPendientes.vue` no existe. No hay commits nuevos.
3. Requisitos: RF1 → pasos 1, 8, 10 · RF2 → 10, 14 · RF3 → 9, 14 · RF4 → 7, 14 · RF5, RF6, RF9, RF10 → 7 · RF7, RF8 → 6, 7 · RF11 → 11-15 · RF12 → 2-5, 16.1 · RF13 → 5, 6 · RF14 → el `POST` no cambia (paso 3 solo añade `causa` al resultado).

## Comprobaciones manuales en el navegador (las hace quien coordina, no el worker)

URL: `http://localhost:5173/excelCuentasManager/`, a 360×667.

### Preparación (consola)

**Primero, token falso**, para que nada llegue a la hoja aunque se recargue y se pierdan las sustituciones:
```js
if (localStorage.getItem('api-cuentas-pendientes')) console.warn('Hay cola real: resolverla antes de probar')
localStorage.setItem('token-real-copia', localStorage.getItem('api-cuentas-token') ?? '')
localStorage.setItem('api-cuentas-token', 'falso')
location.reload()
```
Después de recargar:
```js
window.modo = 'ok'; window.espera = 0; window.enviados = []; window.activos = 0; window.maximo = 0
window.fetch = async (url, o) => {
  if (o?.method !== 'POST') throw new TypeError('sin lecturas durante la prueba')
  enviados.push(JSON.parse(o.body).concepto)
  maximo = Math.max(maximo, ++activos)
  try {
    await new Promise(r => setTimeout(r, espera))
    if (modo === 'sinred') throw new TypeError('Failed to fetch')
    if (modo === 'lento') throw new DOMException('cortado', 'AbortError') // como el corte de 60 s
    if (modo === 'basura') return new Response('<html>') // llega respuesta, pero no es JSON
    return new Response(JSON.stringify(modo === 'rechazo'
      ? { ok: false, error: 'Token incorrecto, introduce el correcto' }
      : { ok: true, message: 'Registro guardado' }))
  } finally { activos-- }
}
window.red = si => {
  Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => si })
  window.dispatchEvent(new Event(si ? 'online' : 'offline'))
}
```
(El aviso ámbar del catálogo o de Registros es esperado.)

### Casos

1. **Vacía**: ir a Pendientes. Icono verde, "Todo está guardado en la hoja" y la frase de debajo. Sin insignia ni "Reintentar todo".
2. **Barra**: las tres pestañas con el mismo ancho, textos completos, sin scroll horizontal; la pastilla queda exactamente bajo cada una.
3. **Deslizar**: Nuevo → izquierda → Registros → izquierda → Pendientes; en Pendientes, izquierda ofrece resistencia y vuelve; derecha → Registros → Nuevo; en Nuevo, derecha ofrece resistencia. La que entra viene del lado correcto.
4. **Salto con la barra**: Nuevo → Pendientes entra por la derecha (no se ve Registros de por medio); Pendientes → Nuevo entra por la izquierda. Pulsar rápido entre las tres no deja ninguna pantalla superpuesta.
5. **Sin conexión**: `red(false)`, apuntar "Uno". Tarjeta azul; insignia "1"; Pendientes muestra "Pendientes de enviar · 1", "sin conexión" en ámbar y "Sin conexión · se enviarán solos al volver la red". `enviados` no crece.
6. **Sin respuesta**: `modo = 'lento'; red(true)` (la tanda deja "Uno" como "sin respuesta (lento)" y la línea dice "No se ha podido enviar: …"). Apuntar "Dos": también "sin respuesta (lento)". Insignia "2".
6b. **Respuesta no válida**: `modo = 'basura'`, pulsar "Reintentar todo" (el `fetch` devuelve `'<html>'`): "Uno" pasa a "respuesta no válida" en ámbar, sigue en "Pendientes de enviar", la línea dice "No se ha podido enviar: Respuesta no válida del servidor" y "Dos" conserva "sin respuesta (lento)" (la tanda para en el primer fallo). Apuntar "Seis": la tarjeta es azul y la fila dice "respuesta no válida". Descartarlo.
7. **Petición que no llega**: `modo = 'sinred'`, pulsar "Reintentar todo": "Uno" pasa a "sin conexión"; "Dos" conserva su causa.
8. **Rechazados**: `modo = 'rechazo'`, "Reintentar todo": los dos pasan a "No guardados · 2" con el motivo en rojo y "Reintentar". La insignia sigue en "2".
9. **Grupos (CA1)**: `red(false)`, apuntar "Tres"; `red(true)` se intentaría enviar, así que antes poner `modo = 'sinred'`. Insignia "3", "No guardados · 2" arriba y "Pendientes de enviar · 1" debajo.
10. **Reintentar uno**: `modo = 'ok'; espera = 5000; enviados = []`, pulsar "Reintentar" en "Dos". Muestra "Enviando…", su "Descartar" y el resto de "Reintentar"/"Reintentar todo" deshabilitados. Al acabar desaparece "Dos" y `enviados` es `['Dos']` (ni "Uno" ni "Tres").
11. **Nunca dos a la vez**: con `espera = 5000; maximo = 0`, pulsar "Reintentar" en "Uno" y, sin esperar, ir a Nuevo y guardar "Cuatro". "Cuatro" no aparece en Pendientes ni suma en la insignia mientras dice "Enviando…". Al terminar todo, `maximo` es `1`. Como el envío del formulario sale bien, "Tres" se envía solo después.
12. **Un rechazado que falla por red**: crear un rechazado (`espera = 0; red(false)`, apuntar "Cinco", `modo = 'rechazo'; red(true)`), después `modo = 'lento'` y pulsar su "Reintentar": pasa a "Pendientes de enviar" con "sin respuesta (lento)".
13. **Reintentar todo en orden**: con varios en cola, `modo = 'ok'; enviados = []`, "Reintentar todo". `enviados` sigue el orden de llegada y queda la pantalla vacía, sin insignia.
14. **Descartar**: con un movimiento en cola, "Descartar" muestra "¿Descartar? No se guardará."; "No" lo deja; "Sí" lo quita y la insignia baja.
15. **"Ver"**: con algo en cola, pulsar "Ver" en Nuevo y en Registros: va a Pendientes con la transición hacia la derecha, el foco queda en el título sin recuadro y no hay scroll lateral.
16. **Estado conservado**: escribir un concepto en Nuevo, ir a Pendientes y volver: sigue escrito.
17. **Formato anterior (CA7)**:
```js
modo = 'sinred'; red(false)
localStorage.setItem('api-cuentas-pendientes', JSON.stringify([
  { id: 'viejo1', anio: 2026, mes: 'DIC', dia: 20, tipoGasto: 'COMIDA', concepto: 'Antiguo pendiente', cantidad: 12.5, motivo: null },
  { id: 'viejo2', anio: 2026, mes: 'DIC', dia: 21, tipoGasto: 'OCIO', concepto: 'Antiguo rechazado', cantidad: 1450, motivo: 'Token incorrecto, introduce el correcto' }
]))
window.dispatchEvent(new StorageEvent('storage', { key: 'api-cuentas-pendientes' }))
```
Los dos aparecen; el pendiente dice "sin conexión" y el importe del segundo se ve "1.450,00 €".
18. **Sin token**: `localStorage.removeItem('api-cuentas-token')`, pulsar "Reintentar todo": "Falta el token: guárdalo en Ajustes.". Salir y volver a la pantalla: el aviso ya no está.
19. **Insignia larga**: repetir el `setItem` del caso 17 con 120 elementos (`Array.from({length:120},(_, i)=>({id:'n'+i, anio:2026, mes:'DIC', dia:1, tipoGasto:'COMIDA', concepto:'x', cantidad:1, motivo:null}))`): muestra "99+" sin tapar el texto ni deformar la pastilla.

### Limpieza (obligatoria)
```js
localStorage.removeItem('api-cuentas-pendientes')
const t = localStorage.getItem('token-real-copia')
if (t) localStorage.setItem('api-cuentas-token', t); else localStorage.removeItem('api-cuentas-token')
localStorage.removeItem('token-real-copia')
location.reload()
```

## Riesgos

- **Ancho de la barra**: "Pendientes" va justo a 360 px y puede no caber con letra del sistema grande o por debajo de 340 px. Se detecta en el caso 2.
- **Pantalla que no se desliza o no se oculta**: ocurre si `PendientesView` acaba con más de un nodo raíz (un comentario basta). Se detecta en el caso 3 y por un aviso de Vue en la consola.
- **Envíos reales durante la prueba**: recargar quita las sustituciones; por eso el token falso se pone antes y la cola se vacía antes de restaurar el real.
- **Duplicados**: sin cambios respecto a lo ya aceptado; reintentar uno "sin respuesta" puede duplicar la fila.
