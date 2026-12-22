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

function cambiarPantalla(id: Pantalla) {
  pantalla.value = id
  window.scrollTo(0, 0)
}

function irAAjustes() {
  cambiarPantalla('nuevo')
  formulario.value?.abrirAjustes()
}

// ---- Cambiar de pantalla deslizando (dedo o ratón) ----
// Hacia la izquierda va a Registros y hacia la derecha a Nuevo, como si estuvieran una al lado de la otra.
const DISTANCIA_MIN = 60 // px en horizontal
const DURACION_MAX = 800 // ms: un arrastre más lento no cuenta como gesto
const MARGEN_BORDE = 24 // px: junto a los bordes manda el gesto "atrás" del sistema

let inicio: { id: number; x: number; y: number; t: number } | null = null

// Donde no debe empezar un gesto: campos de texto (seleccionar texto), diálogos y el desplegable del filtro
const ZONAS_EXCLUIDAS = 'input, textarea, select, [contenteditable], dialog, [data-no-deslizar]'

function alPulsar(e: PointerEvent) {
  inicio = null
  if (!e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0)) return
  if (e.target instanceof Element && e.target.closest(ZONAS_EXCLUIDAS)) return
  if (e.pointerType !== 'mouse' && (e.clientX < MARGEN_BORDE || e.clientX > window.innerWidth - MARGEN_BORDE)) return
  inicio = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp }
}

function alSoltar(e: PointerEvent) {
  const i = inicio
  inicio = null
  if (!i || e.pointerId !== i.id || e.timeStamp - i.t > DURACION_MAX) return
  const dx = e.clientX - i.x
  const dy = e.clientY - i.y
  // Tiene que ser claramente horizontal, para no confundirlo con hacer scroll
  if (Math.abs(dx) < DISTANCIA_MIN || Math.abs(dx) < 2 * Math.abs(dy)) return

  const destino: Pantalla = dx < 0 ? 'registros' : 'nuevo'
  if (destino === pantalla.value) return
  window.getSelection()?.removeAllRanges() // con ratón, el arrastre puede haber seleccionado texto
  cambiarPantalla(destino)
}

function alCancelar() {
  inicio = null
}
</script>

<template>
  <div class="marco" @pointerdown="alPulsar" @pointerup="alSoltar" @pointercancel="alCancelar">
    <!-- v-show y no v-if: así no se pierde lo escrito al cambiar de pantalla -->
    <MainForm ref="formulario" v-show="pantalla === 'nuevo'" />
    <RegistrosView v-show="pantalla === 'registros'" :activa="pantalla === 'registros'" @ajustes="irAAjustes" />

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
  .selector button {
    transition: none;
  }
}
</style>
