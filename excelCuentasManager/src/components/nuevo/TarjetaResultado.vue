<script setup lang="ts">
// Tarjeta flotante con el resultado del envío (verde si se ha guardado, roja si no, azul si se ha
// quedado en el móvil). No bloquea el formulario. Los datos y el cierre están en useResultado.ts.
// Va en body (Teleport), para que se vea aunque se cambie de pantalla mientras se envía. Además,
// dentro de una pantalla que se está deslizando (transform), position: fixed no iría fijo a la ventana.
// Al estar fuera del marco de pantallas, deslizarla no activa el cambio de pantalla.
// Se cierra con la X o deslizándola hacia cualquier lado (con el dedo o arrastrando con el ratón).
import { computed, ref, watch } from 'vue'
import AppIcon from '../AppIcon.vue'
import type { EstadoResultado } from '../../composables/useResultado'
import type { CategoriaVista } from '../../formulario'

const props = defineProps<{
  /** Si la tarjeta se ve. */
  visible: boolean
  /** Guardado en la hoja, error o guardado en el móvil. */
  estado: EstadoResultado
  /** Con éxito es el título; con error, el motivo; en el móvil, la explicación. */
  mensaje: string
  /** Si se muestran los datos del movimiento (no, p. ej., con una cantidad no válida). */
  conDatos: boolean
  /** Cantidad ya con formato, sin el símbolo €. */
  cantidad: string
  concepto: string
  /** Fecha ya con formato. */
  fecha: string
  /** Texto "tipoGasto", que se muestra si no hay categoría. */
  tipoGasto: string
  /** Categoría, si se reconoce. */
  categoria?: CategoriaVista
}>()
const emit = defineEmits<{
  /** Se ha pulsado la X o se ha deslizado fuera. */
  cerrar: []
}>()

// ---- Deslizar para cerrar ----
const DISTANCIA_CIERRE = 80 // px: arrastrarla al menos esto la cierra...
const DISTANCIA_RAPIDO = 40 // ...o un gesto rápido de al menos esto...
const DURACION_RAPIDO = 250 // ...en menos de esto (ms)
const UMBRAL_DIRECCION = 8 // px antes de decidir si el gesto es horizontal

const dx = ref(0) // px desplazada con el dedo
const arrastrando = ref(false)
const saliendo = ref<-1 | 0 | 1>(0) // hacia dónde sale volando tras soltarla (0 = no sale)
let inicio: { id: number; x: number; y: number; t: number; horizontal: boolean } | null = null

// Cada tarjeta nueva empieza en su sitio. Solo al aparecer: si se reiniciara al ocultarse, la que
// sale volando volvería al centro durante su salida
watch(() => props.visible, visible => {
  if (!visible) return
  dx.value = 0
  arrastrando.value = false
  saliendo.value = 0
  inicio = null
})

const estilo = computed(() => {
  if (saliendo.value) return { '--dx': `${saliendo.value * 120}vw`, opacity: '0' }
  if (!dx.value) return undefined
  // Se va desvaneciendo según se aleja
  return { '--dx': `${dx.value}px`, opacity: String(Math.max(0.2, 1 - Math.abs(dx.value) / 300)) }
})

function alPulsar(e: PointerEvent) {
  if (!e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0) || saliendo.value) return
  // La X se pulsa, no se arrastra
  if (e.target instanceof Element && e.target.closest('.result-close')) return
  inicio = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, horizontal: false }
}

function alMover(e: PointerEvent) {
  const i = inicio
  if (!i || e.pointerId !== i.id) return
  const mx = e.clientX - i.x
  const my = e.clientY - i.y
  if (!i.horizontal) {
    if (Math.abs(mx) < UMBRAL_DIRECCION && Math.abs(my) < UMBRAL_DIRECCION) return
    // Más vertical que horizontal: no es este gesto
    if (Math.abs(mx) < Math.abs(my)) {
      inicio = null
      return
    }
    i.horizontal = true
    arrastrando.value = true
    // Así siguen llegando los movimientos aunque el dedo salga de la tarjeta
    ;(e.currentTarget as Element).setPointerCapture?.(e.pointerId)
  }
  dx.value = mx
}

function alSoltar(e: PointerEvent) {
  const i = inicio
  inicio = null
  arrastrando.value = false
  if (!i || e.pointerId !== i.id || !i.horizontal) return
  const mx = e.clientX - i.x
  const rapido = Math.abs(mx) >= DISTANCIA_RAPIDO && e.timeStamp - i.t < DURACION_RAPIDO
  if (Math.abs(mx) >= DISTANCIA_CIERRE || rapido) {
    // Sale volando hacia ese lado y, al acabar, se cierra (sin la animación de salida normal)
    saliendo.value = mx < 0 ? -1 : 1
    setTimeout(() => emit('cerrar'), 200)
  } else {
    dx.value = 0 // vuelve a su sitio con animación
  }
}

function alCancelar() {
  inicio = null
  arrastrando.value = false
  dx.value = 0
}
</script>

<template>
  <Teleport to="body">
  <Transition name="aviso">
    <div
      v-if="visible"
      class="result"
      :class="[estado, { arrastrando, saliendo: saliendo !== 0 }]"
      :style="estilo"
      :role="estado === 'err' ? 'alert' : 'status'"
      @pointerdown="alPulsar"
      @pointermove="alMover"
      @pointerup="alSoltar"
      @pointercancel="alCancelar"
    >
      <span class="result-icon"><AppIcon :name="estado === 'ok' ? 'check' : estado === 'movil' ? 'movil' : 'alert'" /></span>
      <div class="result-body">
        <span class="result-title">{{ estado === 'ok' ? mensaje : estado === 'movil' ? 'Guardado en el móvil' : 'No se ha podido guardar' }}</span>
        <span v-if="estado !== 'ok'" class="result-reason">{{ mensaje }}</span>
        <span v-if="conDatos" class="result-amount">{{ cantidad }} €</span>
        <span v-if="conDatos" class="result-concept">{{ concepto }}</span>
        <span v-if="conDatos" class="result-tags">
          <span class="tag">
            <AppIcon v-if="categoria" :name="categoria.icon" />
            {{ categoria?.label ?? tipoGasto }}
          </span>
          <span class="tag"><AppIcon name="calendar" />{{ fecha }}</span>
        </span>
      </div>
      <button type="button" class="result-close" aria-label="Cerrar" @click="emit('cerrar')"><AppIcon name="close" /></button>
    </div>
  </Transition>
  </Teleport>
</template>

<style scoped src="../../estilos/botones.css"></style>
<style scoped src="../../estilos/tarjeta.css"></style>

<style scoped>
/* Resultado: aviso flotante arriba, para no mover los controles ni taparlos */
.result {
  position: fixed;
  top: calc(8px + env(safe-area-inset-top));
  left: 50%;
  /* --dx: lo que se ha deslizado con el dedo (o hacia dónde sale volando) */
  transform: translateX(calc(-50% + var(--dx, 0px)));
  z-index: 10;
  /* El scroll vertical sigue siendo del navegador; el arrastre horizontal es para cerrarla */
  touch-action: pan-y;
  /* Vuelve a su sitio con suavidad si no se arrastra bastante */
  transition: transform 0.2s ease, opacity 0.2s ease;
  width: min(448px, calc(100% - 32px));
  box-sizing: border-box;
  /* Verde; .err cambia los mismos tonos a rojo */
  --tono: var(--ok-tono);
  --tono-fondo: var(--ok-fondo);
  --tono-borde: var(--ok-borde);
  --tono-texto: var(--ok-texto);
  display: flex;
  align-items: flex-start;
  gap: 14px;
  padding: 16px;
  color: var(--tono-texto);
  background: var(--tono-fondo);
  /* Deja entrever lo de detrás; el desenfoque justo para que el texto se lea */
  -webkit-backdrop-filter: blur(3px);
  backdrop-filter: blur(3px);
  border: 1.5px solid var(--tono-borde);
  border-radius: 18px;
  box-shadow: 0 12px 32px var(--sombra-flotante);
}

.result.err {
  --tono: var(--err-tono);
  --tono-fondo: var(--err-fondo);
  --tono-borde: var(--err-borde);
  --tono-texto: var(--err-texto);
}

.result.movil {
  --tono: var(--brand-fondo);
  --tono-fondo: var(--movil-fondo);
  --tono-borde: var(--movil-borde);
  --tono-texto: var(--movil-texto);
}

.result-icon {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 44px;
  height: 44px;
  border-radius: 50%;
  background: var(--tono);
  color: var(--sobre-color);
  font-size: 1.6rem;
}

.result-body {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.result-title {
  font-size: 1rem;
  font-weight: 600;
}

.result-reason {
  font-size: 0.95rem;
  overflow-wrap: anywhere;
}

.result-close {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 44px;
  height: 44px;
  margin: -8px -8px 0 0;
  padding: 0;
  border: none;
  background: none;
  font-size: 1.3rem;
  cursor: pointer;
}

/* Mientras se arrastra sigue al dedo sin retraso y no se selecciona texto */
.result.arrastrando {
  transition: none;
  user-select: none;
  cursor: grabbing;
}

.aviso-enter-active,
.aviso-leave-active {
  transition: opacity 0.25s ease, transform 0.25s ease;
}

.aviso-enter-from,
.aviso-leave-to {
  opacity: 0;
  transform: translate(-50%, -16px);
}

/* Si se ha cerrado deslizándola ya está fuera de la vista: sin la animación de salida normal,
   que la haría volver al centro para subir */
.result.saliendo.aviso-leave-active {
  transition: none;
}

@media (prefers-reduced-motion: reduce) {
  .result,
  .aviso-enter-active,
  .aviso-leave-active {
    transition: none;
  }
}
</style>
