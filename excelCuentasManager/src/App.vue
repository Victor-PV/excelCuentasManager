<script setup lang="ts">
import { ref } from 'vue'
import AppIcon from './components/AppIcon.vue'
import MainForm from './components/MainForm.vue'
import RegistrosView from './components/RegistrosView.vue'
import type { IconName } from './icons'

type Pantalla = 'nuevo' | 'registros'
const pantallas: { id: Pantalla; label: string; icon: IconName }[] = [
  { id: 'nuevo', label: 'Nuevo', icon: 'plus' },
  { id: 'registros', label: 'Registros', icon: 'list' }
]
const pantalla = ref<Pantalla>('nuevo')
const formulario = ref<InstanceType<typeof MainForm> | null>(null)

// Las pantallas están "una al lado de la otra": Nuevo a la izquierda, Registros a la derecha.
// La transición desliza la que sale y la que entra en el sentido que toca.
const transicion = ref<'a-registros' | 'a-nuevo'>('a-registros')
const desde = ref(0) // px desde los que arranca la transición (lo arrastrado al soltar)

function cambiarPantalla(id: Pantalla, arrastrado = 0) {
  if (id === pantalla.value) return
  transicion.value = id === 'registros' ? 'a-registros' : 'a-nuevo'
  desde.value = arrastrado
  arrastre.value = 0
  pantalla.value = id
  window.scrollTo(0, 0)
}

function irAAjustes() {
  cambiarPantalla('nuevo')
  formulario.value?.abrirAjustes()
}

// ---- Cambiar de pantalla deslizando (dedo o ratón) ----
// Mientras se arrastra, la pantalla sigue al dedo. Al soltar, cambia si se ha arrastrado bastante
// o si ha sido un gesto rápido; si no, vuelve a su sitio.
const UMBRAL_DIRECCION = 10 // px antes de decidir si el gesto es horizontal o vertical
const FRACCION_CAMBIO = 0.3 // arrastrar un 30 % del ancho cambia de pantalla
const DISTANCIA_RAPIDO = 50 // px: o un gesto rápido de al menos esto...
const DURACION_RAPIDO = 300 // ms: ...hecho en menos de esto
const MARGEN_BORDE = 24 // px: junto a los bordes manda el gesto "atrás" del sistema

// Donde no debe empezar un gesto: campos de texto (seleccionar texto), diálogos y el desplegable del filtro
const ZONAS_EXCLUIDAS = 'input, textarea, select, [contenteditable], dialog, [data-no-deslizar]'

let inicio: { id: number; x: number; y: number; t: number; modo: 'pendiente' | 'horizontal' } | null = null
const arrastre = ref(0) // px que se ha movido la pantalla con el dedo
const arrastrando = ref(false)
let evitarClic = false

// La pantalla a la que se iría arrastrando en ese sentido (o null si no hay)
const destinoDe = (dx: number): Pantalla | null =>
  dx < 0 ? (pantalla.value === 'nuevo' ? 'registros' : null) : (pantalla.value === 'registros' ? 'nuevo' : null)

function alPulsar(e: PointerEvent) {
  inicio = null
  if (!e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0)) return
  if (e.target instanceof Element && e.target.closest(ZONAS_EXCLUIDAS)) return
  if (e.pointerType !== 'mouse' && (e.clientX < MARGEN_BORDE || e.clientX > window.innerWidth - MARGEN_BORDE)) return
  inicio = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, modo: 'pendiente' }
}

function alMover(e: PointerEvent) {
  const i = inicio
  if (!i || e.pointerId !== i.id) return
  const dx = e.clientX - i.x
  const dy = e.clientY - i.y

  if (i.modo === 'pendiente') {
    if (Math.abs(dx) < UMBRAL_DIRECCION && Math.abs(dy) < UMBRAL_DIRECCION) return
    // Si va más en vertical que en horizontal es scroll: el gesto se abandona
    if (Math.abs(dx) < 1.5 * Math.abs(dy)) {
      inicio = null
      return
    }
    i.modo = 'horizontal'
    arrastrando.value = true
    window.getSelection()?.removeAllRanges() // con ratón, el arrastre puede haber seleccionado texto
  }

  // Hacia un lado sin pantalla, resistencia: la pantalla apenas se mueve
  arrastre.value = destinoDe(dx) ? dx : dx / 4
}

function alSoltar(e: PointerEvent) {
  const i = inicio
  inicio = null
  if (!i || e.pointerId !== i.id || i.modo !== 'horizontal') return terminarArrastre()

  const dx = e.clientX - i.x
  const rapido = Math.abs(dx) >= DISTANCIA_RAPIDO && e.timeStamp - i.t < DURACION_RAPIDO
  const destino = destinoDe(dx)
  evitarClic = true // el clic que sigue al arrastre (con ratón) no debe pulsar nada

  if (destino && (rapido || Math.abs(dx) >= window.innerWidth * FRACCION_CAMBIO)) {
    // El contenedor vuelve a 0 sin animación (sigue "arrastrando") y las pantallas
    // arrancan su transición desde lo arrastrado; si no, se sumarían los dos desplazamientos
    cambiarPantalla(destino, arrastre.value)
    requestAnimationFrame(() => { arrastrando.value = false })
  } else {
    terminarArrastre()
  }
}

// Vuelve a su sitio con animación
function terminarArrastre() {
  inicio = null
  arrastrando.value = false
  arrastre.value = 0
}

function alClicar(e: MouseEvent) {
  if (!evitarClic) return
  evitarClic = false
  e.stopPropagation()
  e.preventDefault()
}

function alPulsarCaptura() {
  evitarClic = false
}
</script>

<template>
  <div
    class="marco"
    @pointerdown.capture="alPulsarCaptura"
    @pointerdown="alPulsar"
    @pointermove="alMover"
    @pointerup="alSoltar"
    @pointercancel="terminarArrastre"
    @click.capture="alClicar"
  >
    <div
      class="pantallas"
      :class="{ arrastrando }"
      :style="{ transform: arrastre ? `translateX(${arrastre}px)` : undefined, '--desde': `${desde}px` }"
    >
      <!-- v-show y no v-if: así no se pierde lo escrito al cambiar de pantalla -->
      <Transition :name="transicion">
        <MainForm ref="formulario" v-show="pantalla === 'nuevo'" />
      </Transition>
      <Transition :name="transicion">
        <RegistrosView v-show="pantalla === 'registros'" :activa="pantalla === 'registros'" @ajustes="irAAjustes" />
      </Transition>
    </div>

    <nav class="nav" aria-label="Pantallas">
      <div class="selector" :class="{ segunda: pantalla === 'registros' }">
        <button
          v-for="p in pantallas"
          :key="p.id"
          type="button"
          :class="{ on: pantalla === p.id }"
          :aria-current="pantalla === p.id ? 'page' : undefined"
          @click="cambiarPantalla(p.id)"
        ><AppIcon :name="p.icon" class="nav-icon" />{{ p.label }}</button>
      </div>
    </nav>
  </div>
</template>

<style scoped>
.marco {
  min-height: 100vh;
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
  /* El scroll vertical y el zoom siguen siendo del navegador; el arrastre horizontal llega como gesto */
  touch-action: pan-y pinch-zoom;
  /* Recorta lo que se sale por los lados al deslizar; "clip" y no "hidden" para no romper los sticky */
  overflow-x: clip;
}

/* ---- Deslizamiento entre pantallas ---- */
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

.a-registros-enter-active,
.a-registros-leave-active,
.a-nuevo-enter-active,
.a-nuevo-leave-active {
  transition: transform 0.3s cubic-bezier(0.2, 0.8, 0.2, 1);
}

/* La que sale se superpone (no empuja a la que entra) */
.a-registros-leave-active,
.a-nuevo-leave-active {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
}

/* Arrancan desde donde quedó el dedo (--desde) */
.a-registros-enter-from {
  transform: translateX(calc(100% + var(--desde)));
}

.a-registros-leave-from,
.a-nuevo-leave-from {
  transform: translateX(var(--desde));
}

.a-registros-leave-to {
  transform: translateX(-100%);
}

.a-nuevo-enter-from {
  transform: translateX(calc(-100% + var(--desde)));
}

.a-nuevo-leave-to {
  transform: translateX(100%);
}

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

/* Pastilla que se desliza bajo la pantalla activa */
.selector::before {
  content: '';
  position: absolute;
  top: 3px;
  bottom: 3px;
  left: 3px;
  width: calc(50% - 3px);
  border-radius: 11px;
  background: var(--brand);
  transition: transform 0.25s ease;
}

.selector.segunda::before {
  transform: translateX(100%);
}

.selector button {
  position: relative;
  flex: 1;
  min-height: 44px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 0;
  border: none;
  background: transparent;
  color: var(--muted);
  font-family: inherit;
  font-size: 0.95rem;
  font-weight: 600;
  cursor: pointer;
  transition: color 0.25s ease;
}

.selector button.on {
  color: #ffffff;
}

.nav-icon {
  font-size: 1.25rem;
}

@media (prefers-reduced-motion: reduce) {
  .selector::before,
  .selector button,
  .pantallas,
  .a-registros-enter-active,
  .a-registros-leave-active,
  .a-nuevo-enter-active,
  .a-nuevo-leave-active {
    transition: none;
  }
}
</style>
