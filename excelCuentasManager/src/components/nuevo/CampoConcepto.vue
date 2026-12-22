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
