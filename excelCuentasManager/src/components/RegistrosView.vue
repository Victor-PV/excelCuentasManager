<script setup lang="ts">
// Pantalla "Registros": consulta (solo lectura) de los movimientos guardados. Este componente
// une las piezas: los datos vienen de composables/useRegistros.ts, los cálculos del mes de
// composables/useResumenMes.ts, los del año de composables/useResumenAnio.ts y cada bloque está
// en components/registros/. También coordina la vista (useResumenMes) con el mes mostrado
// (useRegistros), que no se conocen entre sí.
import { computed } from 'vue'
import AppIcon from './AppIcon.vue'
import AvisoFallo from './AvisoFallo.vue'
import CifrasAnio from './registros/CifrasAnio.vue'
import DesgloseGastos from './registros/DesgloseGastos.vue'
import FiltroTipos from './registros/FiltroTipos.vue'
import GraficoAnual from './registros/GraficoAnual.vue'
import LineaBalance from './registros/LineaBalance.vue'
import ListaMovimientos from './registros/ListaMovimientos.vue'
import SelectorMes from './registros/SelectorMes.vue'
import SelectorVista from './registros/SelectorVista.vue'
import TarjetasResumen from './registros/TarjetasResumen.vue'
import { useRegistros } from '../composables/useRegistros'
import { useResumenAnio } from '../composables/useResumenAnio'
import { useResumenMes } from '../composables/useResumenMes'

const props = defineProps<{
  /** true cuando esta pantalla está a la vista (siempre existe, solo se oculta). */
  activa: boolean
}>()
const emit = defineEmits<{
  /** El usuario pide ir a Ajustes porque no hay token. */
  ajustes: []
}>()

const { anio, mes, hayToken, movimientos, cargando, aviso, descargar, mover, moverAnio, verMes, enMesActual, irAMesActual, anterior, anteriorPendiente } =
  useRegistros(() => props.activa)

const { tarjetas, balance, ahorro, totalGastos, vista, seleccion, filtrarPor, filtrados, sumaFiltrada, otrasOpciones, categoriasDelMes } =
  useResumenMes(movimientos, mes, anio, anterior, anteriorPendiente)

const resumenAnio = useResumenAnio(movimientos, anio)

// Para el botón flotante: en la vista Año el mes da igual, solo cuenta el año
const enPeriodoActual = computed(() =>
  vista.value === 'anio' ? anio.value === new Date().getFullYear() : enMesActual.value
)

// Las flechas de abajo cambian de año en la vista Año y de mes en las demás
function avanzar(paso: number) {
  if (vista.value === 'anio') moverAnio(paso)
  else mover(paso)
}

// Al tocar una barra del gráfico: ese mes entero (sin filtro), en Movimientos y desde arriba
function abrirMes(numero: number) {
  verMes(numero)
  seleccion.value = []
  vista.value = 'movimientos'
  window.scrollTo(0, 0)
}
</script>

<template>
  <main class="registros">
    <header class="top">
      <h2>Registros</h2>
      <button v-if="hayToken" type="button" class="icon-btn" aria-label="Actualizar" :disabled="cargando" @click="descargar">
        <AppIcon name="refresh" />
      </button>
    </header>

    <div v-if="!hayToken" class="sin-token">
      <p>Para ver tus registros, guarda tu token en Ajustes.</p>
      <button type="button" @click="emit('ajustes')">Ir a Ajustes</button>
    </div>

    <template v-else>
      <AvisoFallo v-if="aviso" :mensaje="aviso" :cargando="cargando" @reintentar="descargar" />

      <CifrasAnio v-if="vista === 'anio'" :resumen="resumenAnio" :anio="anio" :sin-datos="movimientos === null" />

      <template v-else>
        <TarjetasResumen :tarjetas="tarjetas" :sin-datos="movimientos === null" @elegir="filtrarPor" />

        <LineaBalance v-if="movimientos !== null" :balance="balance" :ahorro="ahorro" />
      </template>

      <SelectorVista v-model="vista" />

      <p v-if="movimientos === null" class="vacio">{{ cargando ? 'Cargando…' : `No hay datos de ${anio}` }}</p>

      <template v-else-if="vista === 'movimientos'">
        <FiltroTipos
          v-model:seleccion="seleccion"
          :otras="otrasOpciones"
          :gastos="categoriasDelMes"
          :numero="filtrados.length"
          :total="sumaFiltrada"
        />
        <ListaMovimientos :movimientos="filtrados" :anio="anio" :mes="mes" />
      </template>

      <DesgloseGastos v-else-if="vista === 'desglose'" :categorias="categoriasDelMes" :total="totalGastos" @elegir="filtrarPor" />

      <GraficoAnual v-else-if="vista === 'anio'" :meses="resumenAnio.meses" :anio="anio" @elegir="abrirMes" />

      <!-- Abajo, fijo sobre la barra de pantallas: al alcance del pulgar -->
      <SelectorMes
        :anio="anio"
        :mes="mes"
        :en-mes-actual="enPeriodoActual"
        :solo-anio="vista === 'anio'"
        @mover="avanzar"
        @mes-actual="irAMesActual"
      />
    </template>
  </main>
</template>

<style scoped src="../estilos/registros.css"></style>

<style scoped>
.registros {
  flex: 1;
  width: 100%;
  max-width: 480px;
  min-width: 300px;
  min-height: 300px;
  margin: 0 auto;
  padding: calc(8px + env(safe-area-inset-top)) 16px 16px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  text-align: left;
  color: var(--ink);
}

.top {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

h2 {
  margin: 0;
  color: var(--brand);
  font-size: 1.4rem;
  font-weight: 600;
  line-height: 44px;
}

.sin-token {
  margin-top: 32px;
  text-align: center;
}

.sin-token button {
  min-height: 44px;
  padding: 0 18px;
  border: none;
  border-radius: 12px;
  background: var(--brand);
  color: #ffffff;
  font-weight: 600;
}

/* La franja es compartida con Nuevo; aquí su botón mide 44 px */
.registros :deep(.aviso-fallo button) {
  min-height: 44px;
}

.vacio {
  margin: 32px 0;
  text-align: center;
  color: var(--muted);
}
</style>
