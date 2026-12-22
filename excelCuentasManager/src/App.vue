<script setup lang="ts">
// Marco de la app. Muestra una de las dos pantallas (MainForm = Nuevo, RegistrosView =
// Registros) y la barra inferior. Se cambia con la barra o deslizando (composables/useDeslizar.ts),
// siempre a través de cambiarPantalla().
import { ref } from 'vue'
import BarraNavegacion from './components/BarraNavegacion.vue'
import MainForm from './components/MainForm.vue'
import RegistrosView from './components/RegistrosView.vue'
import { useDeslizar } from './composables/useDeslizar'
import type { Pantalla } from './pantallas'

const pantalla = ref<Pantalla>('nuevo')
const formulario = ref<InstanceType<typeof MainForm> | null>(null)

// Las pantallas están "una al lado de la otra": Nuevo a la izquierda, Registros a la derecha.
// La transición desliza la que sale y la que entra en el sentido que toca.
const transicion = ref<'a-registros' | 'a-nuevo'>('a-registros')
const desde = ref(0) // px desde los que arranca la transición (lo arrastrado al soltar)

// La pantalla a la que se iría arrastrando en ese sentido (o null si no hay)
const destinoDe = (dx: number): Pantalla | null =>
  dx < 0 ? (pantalla.value === 'nuevo' ? 'registros' : null) : (pantalla.value === 'registros' ? 'nuevo' : null)

const { arrastre, arrastrando, alPulsar, alMover, alSoltar, terminarArrastre, alClicar, alPulsarCaptura } =
  useDeslizar(destinoDe, cambiarPantalla)

function cambiarPantalla(id: Pantalla, arrastrado = 0) {
  if (id === pantalla.value) return
  transicion.value = id === 'registros' ? 'a-registros' : 'a-nuevo'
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
      <!-- v-show y no v-if: así no se pierde lo escrito al cambiar de pantalla.
           Cada pantalla debe tener un único elemento raíz para que la transición funcione -->
      <Transition :name="transicion">
        <MainForm ref="formulario" v-show="pantalla === 'nuevo'" />
      </Transition>
      <Transition :name="transicion">
        <RegistrosView v-show="pantalla === 'registros'" :activa="pantalla === 'registros'" @ajustes="irAAjustes" />
      </Transition>
    </div>

    <BarraNavegacion :pantalla="pantalla" @cambiar="cambiarPantalla" />
  </div>
</template>

<style scoped src="./estilos/transicion-pantallas.css"></style>

<style scoped>
.marco {
  /* --alto-ventana es window.innerHeight (lo fija main.ts). No se usa solo 100dvh porque en
     algunas PWA instaladas en Android, al recargar, dvh no coincide con lo que se ve y sobraba
     altura (scroll). 100vh/100dvh quedan de reserva si el script no llega a fijarla */
  min-height: 100vh;
  min-height: 100dvh;
  min-height: var(--alto-ventana, 100dvh);
  display: flex;
  flex-direction: column;
  /* El scroll vertical y el zoom siguen siendo del navegador; el arrastre horizontal llega como gesto */
  touch-action: pan-y pinch-zoom;
  /* Recorta lo que se sale por los lados al deslizar; "clip" y no "hidden" porque "hidden"
     crea un contenedor de scroll y rompería los elementos sticky (barras inferiores) */
  overflow-x: clip;
}
</style>
