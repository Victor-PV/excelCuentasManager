# Plan: Autocompletar el concepto

Requisitos: .claude/requirements/autocompletar-concepto.md

## Solución elegida

- `src/conceptos.ts` (nuevo, sin Vue, como `cola.ts`): la lista en `localStorage`, apuntar, borrar, rellenar y sugerir.
- `src/components/nuevo/CampoConcepto.vue` (nuevo): etiqueta, campo y desplegable hacia arriba.
- Se apunta desde el `alGuardar` que `MainForm.vue` ya pasa a `useEnvio`: ese callback se llama exactamente una vez por movimiento que queda en la hoja o en la cola, nunca en un rechazo, y los reenvíos de la cola no pasan por él. `useEnvio.ts` y `useCola.ts` no se tocan.
- El relleno se dispara en `useRegistros.ts` tras cada descarga correcta.

Descartado: apuntar en `useEnvio.ts`/`useCola.ts` (no saben si el usuario escribió el concepto); estado global reactivo de la lista (basta releer al escribir); `<datalist>` nativo (sin ✕, sin control de posición ni de orden); botones dentro de las opciones (ARIA no lo admite).

### Decisiones de detalle (ya tomadas, no cambiarlas)

- La sugerencia más usada queda **abajo, junto al campo** (igual que las categorías). En el DOM va la primera; se invierte con `column-reverse`. Flecha arriba avanza por la lista y flecha abajo vuelve.
- "Fecha del último uso": al guardar desde el formulario, el momento actual; en el relleno, la fecha del movimiento (sin día = día 1; nunca posterior a ahora).
- Relleno sobre un concepto que ya estaba: se conservan su texto, `tipoGasto` y fecha, y `veces` es el **máximo** de los dos (no se suman, para no contar doble).
- Cuándo se rellena y se pone la marca (según el mes de **hoy**):
  - Siempre hace falta una descarga correcta del año actual.
  - De febrero a diciembre, con eso basta.
  - En enero además hace falta que el año anterior haya llegado bien, o que el servidor haya respondido `{ ok: false }` (la pestaña no existe). Si falla por red o formato, **no se rellena nada ni se pone la marca**: se reintenta en la siguiente entrada. Como mucho hasta febrero, cuando ya basta el año actual.
- Si la app se cierra durante "Enviando…", el movimiento queda en la cola pero su concepto no se apunta (caso límite aceptado).

## Contratos que no se pueden romper

- El payload del `POST` y los valores de `tipoGasto` y `mes` no cambian.
- Claves existentes de `localStorage` sin cambios. Claves nuevas, exactamente: `api-cuentas-conceptos` y `api-cuentas-conceptos-rellenados`.
- Si `localStorage` falla o el contenido no es válido, el formulario funciona igual, sin sugerencias.
- El concepto vacío sigue guardándose con el nombre por defecto.

## No tocar

- `src/envio.ts`, `src/cola.ts`, `src/composables/useEnvio.ts`, `src/composables/useCola.ts`, `src/registros.ts`, `src/catalogo.ts`, `src/busqueda.ts` (solo se importa), `src/style.css` (no hacen falta colores nuevos), `src/estilos/*`, `RejillaCategorias.vue`, `BarraCantidad.vue`.
- Sin dependencias nuevas. No hacer commits. No crear tests dentro del repo.

## Pasos

1. **`src/conceptos.ts`** (archivo nuevo) con este contenido:

```ts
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
```

   - Comprobación: el script del apartado "Verificación final" (se ejecuta al final).

2. **`src/components/nuevo/CampoConcepto.vue`** (archivo nuevo) con este contenido. La etiqueta y el envoltorio son **dos elementos raíz a propósito** (como `SelectorFecha.vue`).

```vue
<script setup lang="ts">
// Campo Concepto con un desplegable de conceptos ya usados (conceptos.ts). Se abre hacia arriba,
// porque debajo están la barra de cantidad y el teclado. Al elegir uno rellena el texto y avisa de
// su categoría; no envía nada.
// Tiene dos elementos raíz a propósito para que ambos sean hijos directos del formulario (es flexbox).
import { computed, nextTick, ref, shallowRef } from 'vue'
import AppIcon from '../AppIcon.vue'
import { MINIMO_LETRAS, normalizar, partirCoincidencia } from '../../busqueda'
import { catalogoActual } from '../../catalogo'
import { borrarConcepto, leerConceptos, sugerir, type Concepto } from '../../conceptos'
import type { Tipo } from '../../formulario'

const concepto = defineModel<string>({ required: true }) // v-model: texto escrito

const props = defineProps<{
  /** Solo se ofrecen conceptos de este tipo. */
  tipo: Tipo
  /** Nombre que se guardará si se deja vacío. */
  placeholder: string
}>()
const emit = defineEmits<{
  /** Se ha elegido una sugerencia: su "tipoGasto". */
  elegir: [tipoGasto: string]
}>()

const campo = ref<HTMLInputElement | null>(null)
const guardados = shallowRef<Concepto[]>([]) // se relee en cada letra
const abierto = ref(false)
const activa = ref(-1) // sugerencia marcada con las flechas; -1 = ninguna
const altoMaximo = ref(0) // hueco que hay entre el campo y el borde de arriba de lo visible

const consulta = computed(() => normalizar(concepto.value))
const sugerencias = computed(() =>
  consulta.value.length < MINIMO_LETRAS
    ? []
    : sugerir(guardados.value, consulta.value, props.tipo, catalogoActual.value)
)
const filas = computed(() =>
  sugerencias.value.map(c => ({ concepto: c, partes: partirCoincidencia(c.texto, consulta.value) }))
)
const visible = computed(() => abierto.value && filas.value.length > 0)

// :value y @input en vez de v-model: v-model espera a que el teclado de Android termine la palabra
function alEscribir(evento: Event) {
  concepto.value = (evento.target as HTMLInputElement).value
  guardados.value = leerConceptos()
  activa.value = -1
  abierto.value = true
  // Con el teclado abierto puede haber poco sitio: la lista se limita y tiene su propio scroll.
  // Como mínimo, dos sugerencias
  const arriba = campo.value?.getBoundingClientRect().top ?? 0
  altoMaximo.value = Math.max(96, arriba - (window.visualViewport?.offsetTop ?? 0) - 8)
}

function cerrar() {
  abierto.value = false
  activa.value = -1
}

// Al salir del campo y de las ✕ (no al pasar de uno a otro)
function alSalir(evento: FocusEvent) {
  const contenedor = evento.currentTarget as HTMLElement
  if (!contenedor.contains(evento.relatedTarget as Node | null)) cerrar()
}

function elegir(c: Concepto) {
  concepto.value = c.texto
  emit('elegir', c.tipoGasto)
  cerrar()
}

function quitar(c: Concepto) {
  borrarConcepto(c.texto)
  guardados.value = leerConceptos()
  activa.value = -1
}

// La primera sugerencia está abajo: flecha arriba avanza y flecha abajo vuelve
async function mover(paso: number) {
  activa.value = Math.min(Math.max(activa.value + paso, -1), filas.value.length - 1)
  await nextTick()
  document.getElementById(`sugerencia-${activa.value}`)?.scrollIntoView({ block: 'nearest' })
}

function alTeclear(evento: KeyboardEvent) {
  if (!visible.value || evento.isComposing) return
  const elegida = sugerencias.value[activa.value]
  if (evento.key === 'ArrowUp') mover(1)
  else if (evento.key === 'ArrowDown') mover(-1)
  else if (evento.key === 'Escape') cerrar()
  else if (evento.key === 'Enter' && elegida) elegir(elegida)
  else if (evento.key === 'Delete' && elegida) quitar(elegida)
  else return // el resto, incluido Enter sin nada marcado, hace lo de siempre
  evento.preventDefault()
}
</script>

<template>
  <label for="concepto" class="section-label">Concepto</label>
  <div class="campo-concepto" @focusout="alSalir">
    <!-- Sin "required": vacío se guarda con el nombre de la categoría (el placeholder).
         autocomplete="off": que el navegador no ponga su propia lista encima -->
    <input
      id="concepto"
      ref="campo"
      type="text"
      class="text-input"
      role="combobox"
      autocomplete="off"
      aria-autocomplete="list"
      aria-controls="sugerencias"
      :aria-expanded="visible"
      :aria-activedescendant="visible && activa >= 0 ? `sugerencia-${activa}` : undefined"
      :placeholder="placeholder"
      :value="concepto"
      @input="alEscribir"
      @keydown="alTeclear"
    />
    <!-- mousedown.prevent: tocar la lista no quita el foco del campo, así no se cierra antes del clic.
         Las ✕ van en una columna aparte porque una opción de un listbox no admite botones dentro -->
    <div
      v-show="visible"
      class="desplegable"
      data-no-deslizar
      :style="{ maxHeight: `${altoMaximo}px` }"
      @mousedown.prevent
    >
      <div class="columnas">
        <ul id="sugerencias" role="listbox" aria-label="Conceptos usados">
          <li
            v-for="(f, i) in filas"
            :id="`sugerencia-${i}`"
            :key="f.concepto.texto"
            role="option"
            :aria-selected="i === activa"
            :class="{ activa: i === activa }"
            @click="elegir(f.concepto)"
          >
            <span>{{ f.partes[0] }}<mark v-if="f.partes[1]">{{ f.partes[1] }}</mark>{{ f.partes[2] }}</span>
          </li>
        </ul>
        <div class="quitar">
          <button
            v-for="f in filas"
            :key="f.concepto.texto"
            type="button"
            tabindex="-1"
            :aria-label="`Quitar la sugerencia ${f.concepto.texto}`"
            @click="quitar(f.concepto)"
          >
            <AppIcon name="close" />
          </button>
        </div>
      </div>
    </div>
    <p class="solo-lector" aria-live="polite">
      {{ visible ? `Sugerencias: ${filas.length}. Flechas para elegir, Suprimir para quitar.` : '' }}
    </p>
  </div>
</template>

<style scoped src="../../estilos/campos.css"></style>

<style scoped>
.campo-concepto {
  position: relative;
}

.text-input {
  display: block; /* en línea dejaría un hueco debajo */
  width: 100%;
  scroll-margin-bottom: 220px; /* que la barra inferior no lo tape al enfocarlo */
}

/* column-reverse: si hay scroll, empieza abajo, junto al campo */
.desplegable {
  position: absolute;
  left: 0;
  right: 0;
  bottom: calc(100% + 4px);
  z-index: 3; /* por encima del resto del formulario */
  display: flex;
  flex-direction: column-reverse;
  overflow-y: auto;
  overscroll-behavior: contain;
  border: 1px solid var(--line);
  border-radius: 10px;
  background: var(--superficie);
  box-shadow: 0 4px 16px var(--sombra-flotante);
}

.columnas {
  display: flex;
  flex-shrink: 0;
}

/* Las dos columnas van de abajo arriba y con el mismo alto de fila, para que cuadren */
ul,
.quitar {
  display: flex;
  flex-direction: column-reverse;
  margin: 0;
  padding: 0;
}

ul {
  flex: 1;
  min-width: 0;
  list-style: none;
}

li,
button {
  box-sizing: border-box;
  height: 44px;
  flex-shrink: 0;
  border: none;
  border-top: 1px solid var(--line-suave);
  cursor: pointer;
}

li {
  display: flex;
  align-items: center;
  padding: 0 12px;
}

li span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

li.activa {
  background: var(--brand-soft);
  color: var(--brand-soft-texto);
}

mark {
  background: none;
  color: var(--brand-resalte-texto);
  font-weight: 700;
}

button {
  display: grid;
  place-items: center;
  width: 44px;
  padding: 0;
  background: none;
  color: var(--muted);
  font-size: 1.1rem;
}

.solo-lector {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: 0;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
</style>
```

   - Comprobación: `npm run build` sin errores.

3. **`src/components/MainForm.vue`**, imports. Añadir junto a los demás:
   - `import CampoConcepto from './nuevo/CampoConcepto.vue'` (antes de `DialogoConfirmar`).
   - `import { anotarConcepto } from '../conceptos'` (después del import de `'../categorias'`).

4. **`src/components/MainForm.vue`**, apuntar el concepto. Justo **antes** de `const confirmacion = ref<...>` añadir:

```ts
// Lo que se apuntará en las sugerencias si el movimiento queda guardado. null si el concepto se
// dejó vacío: el nombre por defecto no se apunta (aunque escrito a mano sí)
let porApuntar: { texto: string; tipoGasto: string } | null = null
```

   En las opciones de `useEnvio`, sustituir `alGuardar` por:

```ts
  // Se conservan tipo, categoría y fecha para apuntar varios seguidos
  alGuardar: () => {
    // Una vez por movimiento, en la hoja o en la cola; los reenvíos de la cola no pasan por aquí
    if (porApuntar) anotarConcepto(porApuntar.texto, porApuntar.tipoGasto)
    porApuntar = null
    concepto.value = ''
    cantidadTexto.value = ''
  }
```

   En `handleSubmit`, justo antes de `pedirConfirmacion(payload, fecha)`:

```ts
  const escrito = concepto.value.trim()
  porApuntar = escrito ? { texto: escrito, tipoGasto: payload.tipoGasto } : null
```

5. **`src/components/MainForm.vue`**, plantilla y estilos.
   - Antes de `// Valida y pide confirmación; no envía nada` añadir:

```ts
// Al elegir una sugerencia. Ingreso e Inversión no tienen categoría, y una que ya no existe se ignora
function elegirSugerencia(value: string) {
  if (tipo.value !== 'gasto' || !catalogo.value.gastos.some(g => g.value === value)) return
  categoria.value = value
  verTodas.value = false // como al elegirla en la rejilla: plegada, se ve la elegida
}
```

   - Sustituir estas tres líneas de la plantilla (el `<label for="concepto">`, el comentario `Sin "required"...` y el `<input id="concepto" ...>`) por:

```vue
        <CampoConcepto v-model="concepto" :tipo="tipo" :placeholder="conceptoPorDefecto" @elegir="elegirSugerencia" />
```

   - Borrar la línea `<style scoped src="../estilos/campos.css"></style>` (ya no queda nada en MainForm que la use).
   - Borrar la regla `.text-input { ... }` del `<style scoped>` (se ha movido a `CampoConcepto.vue`).
   - Comprobación: `npm run build`; en `npm run dev`, el campo Concepto se ve igual que antes (mismos márgenes y alto) en claro y oscuro.

6. **`src/composables/useRegistros.ts`**, relleno.
   - Imports: cambiar `import type { FalloCatalogo } from '../catalogo'` por `import { catalogoActual, type FalloCatalogo } from '../catalogo'` y añadir `import { rellenarConceptos } from '../conceptos'`.
   - Justo **después** de la línea `let peticion = 0 ...` añadir:

```ts
  // Años que el servidor ha dicho que no puede dar (p. ej. no existe la pestaña)
  const rechazados = new Set<number>()

  // Relleno inicial de las sugerencias de concepto (conceptos.ts, que lo hace una sola vez). Usa solo
  // lo descargado, nunca las copias guardadas, y solo el año actual; en enero, también el anterior.
  // En enero espera a tener los dos (o a que el anterior no exista): si este falla por red, no se
  // rellena nada y se intenta en la siguiente entrada
  function rellenarSugerencias() {
    const hoy = new Date()
    const actual = hoy.getFullYear()
    const delActual = memoria.get(actual)
    if (!delActual) return
    const anios = [{ anio: actual, movimientos: delActual }]
    if (hoy.getMonth() === 0) {
      const delPrevio = memoria.get(actual - 1)
      if (delPrevio) anios.push({ anio: actual - 1, movimientos: delPrevio })
      else if (!rechazados.has(actual - 1)) return
    }
    rellenarConceptos(anios, catalogoActual.value)
  }
```

   - En `descargar`, sustituir `if (resultado.ok) memoria.set(pedido, resultado.movimientos)` por (tiene que quedar **antes** de `if (id !== peticion) return`):

```ts
    if (resultado.ok) {
      memoria.set(pedido, resultado.movimientos)
      rellenarSugerencias() // aunque ya se muestre otro año: los datos son buenos
    }
```

   - En `pedirAnterior`, después de `enCamino.add(previo)` añadir `rechazados.delete(previo) // se vuelve a preguntar`.
   - En `pedirAnterior`, sustituir `if (resultado.ok) memoria.set(previo, resultado.movimientos)` por (antes de `if (previo !== anio.value - 1) return`):

```ts
    if (resultado.ok) memoria.set(previo, resultado.movimientos)
    else if (resultado.motivo === 'servidor') rechazados.add(previo)
    rellenarSugerencias()
```

   - No añadir ninguna petición nueva.
   - Comprobación: `npm run build`.

7. **Actualizar knowledge**. En los cuatro archivos, la línea `Verificado:` queda con la fecha `2026-12-22` (en `contracts.md` conservar el resto de esa línea).

   **`features.md`**
   - En "No empieza en campos de texto, ..., en el desplegable del filtro (marcados con `data-no-deslizar`)", cambiar `en el desplegable del filtro` por `en el desplegable del filtro ni en el de conceptos`.
   - En el punto 4 de "Registrar un movimiento (Nuevo)", añadir al final: ` Al escribir sugiere conceptos ya usados (ver "Sugerencias de concepto").`
   - Añadir antes de `## Guardar sin conexión (cola)`:

```markdown
## Sugerencias de concepto

- Desde 2 letras, el campo Concepto despliega hacia arriba hasta 5 conceptos ya usados del tipo elegido, por subcadena y sin distinguir mayúsculas, tildes ni espacios (la ñ es letra propia), con la coincidencia resaltada. Los más usados, y a igualdad los más recientes, quedan abajo, junto al campo.
- Elegir uno rellena el concepto y, en un gasto, su categoría (si sigue existiendo). No cambia cantidad ni fecha, ni envía nada.
- La ✕ de cada uno lo quita de la lista. Con teclado: flechas para moverse, Enter para elegir, Supr para quitar y Escape para cerrar.
- Se apunta un concepto cuando el movimiento queda en la hoja o en la cola; no si se rechaza ni si se dejó vacío.
- La primera vez que Registros descarga bien el año actual, se añaden sus conceptos (en enero, también los del año anterior). Solo una vez.
- La lista es de cada dispositivo, con un máximo de 500.
```

   **`contracts.md`**, al final de "Almacenamiento local" añadir:

```markdown
- `localStorage['api-cuentas-conceptos']`: conceptos sugeridos en este dispositivo ([src/conceptos.ts](../../src/conceptos.ts)). Array de `{ texto, tipoGasto, veces, ultimo }` (`ultimo` en milisegundos), máximo 500. Los elementos no válidos se ignoran. **No renombrar la clave ni los campos**: se perdería la lista.
- `localStorage['api-cuentas-conceptos-rellenados']`: `1` cuando ya se ha hecho el relleno inicial desde la hoja. Si se renombra o se borra, se repite y vuelven las sugerencias quitadas.
```

   **`architecture.md`**
   - Tabla "Pantalla Nuevo": añadir después de `SelectorFecha.vue` la fila `| [src/components/nuevo/CampoConcepto.vue](../../src/components/nuevo/CampoConcepto.vue) | Campo Concepto y su desplegable de sugerencias |`, y después de la fila de `formulario.ts` la fila `| [src/conceptos.ts](../../src/conceptos.ts) | Lista de conceptos usados: apuntar (desde MainForm, al guardar), borrar, relleno inicial (desde useRegistros) y sugerir |`.
   - "Flujo de un envío", añadir al final del punto 6: ` Si queda en la hoja o en la cola, MainForm apunta el concepto escrito (conceptos.ts).`

   **`decisions.md`**, añadir como primera entrada (encima de la del modo oscuro):

```markdown
## 2026-12-22 · Sugerencias de concepto, lista propia en cada dispositivo
- **Decisión**: lista en `localStorage`, apuntada al guardar (en la hoja o en la cola) y rellenada una sola vez con lo descargado del año actual (en enero, también el anterior), controlada por una marca. En enero no se rellena hasta tener los dos años o saber que el anterior no existe. Al rellenar, `veces` es el máximo y no la suma. Desplegable propio hacia arriba, con lo más usado junto al campo y las ✕ en una columna aparte del `listbox`.
- **Motivo**: escribir menos sin peticiones ni cambios en el script; la marca evita que vuelvan las sugerencias quitadas; una opción de un `listbox` no admite botones dentro.
- **Descartado**: rellenar "si la lista está vacía"; `<datalist>` (sin ✕ ni control de orden y posición); sincronizar entre dispositivos; sacar las sugerencias de las copias de cada año.
```

8. No hacer commit.

## Verificación final

### 1. Build
`npm run build` → termina sin errores de tipos ni de compilación.

### 2. Lógica (Node)
Guardar este script como `probar-conceptos.mjs` en la carpeta temporal (scratchpad), **no en el repo**, y ejecutarlo con `node <ruta>\probar-conceptos.mjs` estando en `D:\Desarrollo\excelCuentasManager\excelCuentasManager`.

```js
import path from 'node:path'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'

const datos = new Map()
Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
  getItem: k => datos.get(k) ?? null,
  setItem: (k, v) => datos.set(k, String(v)),
  removeItem: k => datos.delete(k)
} })
const { createServer } = await import(pathToFileURL(path.resolve('node_modules/vite/dist/node/index.js')).href)
const server = await createServer({ configFile: false, server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' })
try {
  const c = await server.ssrLoadModule('/src/conceptos.ts')
  const { CATALOGO_RESERVA: cat } = await server.ssrLoadModule('/src/catalogo.ts')
  const mov = (concepto, tipoGasto = 'COMIDA', mes = 'ENE') => ({ mes, tipoGasto, dia: 2, concepto, cantidad: 1, fila: 1 })

  c.anotarConcepto('Café  Solo', 'OCIO')
  c.anotarConcepto(' cafe solo ', 'COMIDA')
  assert.equal(c.leerConceptos().length, 1)
  assert.equal(c.leerConceptos()[0].veces, 2)
  assert.equal(c.leerConceptos()[0].texto, 'cafe solo')

  c.rellenarConceptos([{ anio: 2025, movimientos: [
    mov('CAFÉ SOLO', 'OCIO'), mov('Comida'), mov('Ingreso', 'Resumen ingresos'),
    mov('Año nuevo'), mov('Pan'), mov('pan'), mov('')
  ] }], cat)
  const lista = c.leerConceptos()
  assert.deepEqual(lista.map(x => x.texto).sort(), ['Año nuevo', 'cafe solo', 'pan'].sort())
  assert.equal(lista.find(x => x.texto === 'cafe solo').veces, 2)
  assert.equal(lista.find(x => x.texto === 'cafe solo').tipoGasto, 'COMIDA')
  assert.equal(c.sugerir(lista, 'ano', 'gasto', cat).length, 0)
  assert.equal(c.sugerir(lista, 'año', 'gasto', cat).length, 1)
  assert.equal(c.sugerir(lista, 'pa', 'ingreso', cat).length, 0)

  c.borrarConcepto('PAN')
  c.rellenarConceptos([{ anio: 2025, movimientos: [mov('Pan')] }], cat)
  assert.equal(c.leerConceptos().some(x => x.texto === 'pan'), false)

  for (let i = 0; i < 510; i++) c.anotarConcepto('x' + i, 'OTROS')
  assert.equal(c.leerConceptos().length, 500)
  datos.set('api-cuentas-conceptos', 'roto')
  assert.deepEqual(c.leerConceptos(), [])
  console.log('TODO BIEN')
} finally {
  await server.close()
}
```
Resultado esperado: `TODO BIEN` y ningún error.

### 3. En el navegador (`npm run dev`)
Usar una **ventana privada** (así no se tocan los datos reales). En la consola: `localStorage.setItem('api-cuentas-token','falso')`, recargar y, **sin volver a recargar**, sustituir la red:

```js
window.fetch = async (url, o) => {
  if (o?.method === 'POST') return new Response(JSON.stringify({ ok: true, message: 'Registro guardado' }))
  const r = (concepto, tipoGasto, fila) => ({ mes: 'ENE', tipoGasto, dia: 2, concepto, cantidad: 1, fila })
  return new Response(JSON.stringify({ ok: true, data: { records: [
    r('Mercadona', 'COMIDA', 1), r('Mercadona', 'COMIDA', 2), r('Mercado central', 'ROPA', 3),
    r('Merienda', 'REGALOS', 4), r('Merluza', 'FORMACION', 5), r('Mermelada', 'OTROS', 6), r('Mercería', 'HOGAR', 7)
  ] } }))
}
```
Entrar en Registros, volver a Nuevo y comprobar a 360x667:
- "m" no despliega nada; "me" despliega 5 sobre el campo, con "Mercadona" abajo del todo, sin recortes, en claro y en oscuro.
- Tocar (con emulación táctil) "Mercado central": se rellena el texto y "Ropa" queda elegida y visible en la rejilla plegada; la cantidad y la fecha no cambian y no se abre el diálogo.
- La ✕ quita solo esa sugerencia y el foco sigue en el campo. Deslizar sobre la lista no cambia de pantalla.
- Teclado: flecha arriba marca "Mercadona" (la de abajo); Enter elige sin abrir el diálogo; Supr con una marcada la quita; Escape cierra; Tab cierra. Con la lista abierta y nada marcado, Enter con una cantidad escrita abre el diálogo.
- En Ingreso o Inversión no sale ninguno de estos.
- Guardar con un concepto nuevo y confirmar: aparece al teclearlo. Guardar con el campo vacío: `localStorage['api-cuentas-conceptos']` no cambia.
- POST rechazado (cambiar la respuesta a `{ ok: false, error: 'x' }`): no se apunta.
- Si hay móvil Android disponible (`npm run dev -- --host`): las sugerencias cambian letra a letra, con el teclado abierto caben o tienen scroll, y no aparece el autocompletado del navegador.

Lo que no se haya podido probar en navegador se indica en el informe.

### Checklist contra los requisitos
- RF1, RF4, RF5 → paso 1
- RF2, RF3 → paso 4
- RF6, RF7, RF10 → pasos 1 y 6
- RF8, RF9 → paso 6
- RF11, RF12, RF14 → pasos 1 y 2
- RF13 → pasos 2 y 5
- RF15 → pasos 1 (`sugerir`) y 5
- Restricciones (tema, fallo de `localStorage`, 44 px, accesibilidad) → pasos 1 y 2
- Knowledge → paso 7

## Riesgos

- **Teclado abierto en móvil real**: el sitio sobre el campo depende del navegador. La lista se limita y hace scroll; con muy poco sitio podría verse parcialmente fuera por arriba. Solo se detecta en un móvil.
- **Pestaña del año anterior inexistente**: se da por hecho que el script responde `{ ok: false }` (lo dice `contracts.md`, no verificable aquí). Si respondiera otra cosa, en enero no habría relleno hasta febrero, y entonces solo con el año nuevo.
- **Año anterior que falla en enero**: el botón actualizar no lo vuelve a pedir; hay que salir de Registros y volver (comportamiento que ya existe).
- **`column-reverse` con scroll**: comprobar en Firefox/Safari que se puede desplazar la lista cuando no caben las 5.
