<script setup lang="ts">
// Pantalla "Registros": consulta (solo lectura) de los movimientos guardados. Este componente
// une las piezas: los datos vienen de composables/useRegistros.ts, los cálculos del mes de
// composables/useResumenMes.ts, los del año de composables/useResumenAnio.ts y cada bloque está
// en components/registros/. También coordina la vista (useResumenMes) con el mes mostrado
// (useRegistros), que no se conocen entre sí. El modo búsqueda (composables/useBusqueda.ts)
// sustituye todo lo de debajo de la cabecera sin tocar la vista ni el filtro.
// Los movimientos sin guardar (composables/useCola.ts) van aparte y no entran en ningún cálculo.
import { computed, watch } from 'vue'
import AppIcon from './AppIcon.vue'
import AvisoFallo from './AvisoFallo.vue'
import FranjaPendientes from './cola/FranjaPendientes.vue'
import BarraBusqueda from './registros/BarraBusqueda.vue'
import CifrasAnio from './registros/CifrasAnio.vue'
import DesgloseGastos from './registros/DesgloseGastos.vue'
import FiltroTipos from './registros/FiltroTipos.vue'
import GraficoAnual from './registros/GraficoAnual.vue'
import LineaBalance from './registros/LineaBalance.vue'
import ListaMovimientos from './registros/ListaMovimientos.vue'
import PendientesMes from './registros/PendientesMes.vue'
import ResultadosBusqueda from './registros/ResultadosBusqueda.vue'
import SelectorMes from './registros/SelectorMes.vue'
import SelectorVista from './registros/SelectorVista.vue'
import TarjetasResumen from './registros/TarjetasResumen.vue'
import { useBusqueda } from '../composables/useBusqueda'
import { useCola } from '../composables/useCola'
import { useRegistros } from '../composables/useRegistros'
import { useResumenAnio } from '../composables/useResumenAnio'
import { useResumenMes } from '../composables/useResumenMes'
import { MESES } from '../config'
import type { MovimientoVista } from '../registros'

const props = defineProps<{
  /** true cuando esta pantalla está a la vista (siempre existe, solo se oculta). */
  activa: boolean
}>()
const emit = defineEmits<{
  /** El usuario pide ir a Ajustes porque no hay token. */
  ajustes: []
  /** El usuario pide ver la pantalla Pendientes desde la franja. */
  pendientes: []
}>()

const { anio, mes, hayToken, movimientos, cargando, aviso, descargar, mover, moverAnio, verMes, volverA, enMesActual, irAMesActual, anterior, anteriorPendiente } =
  useRegistros(() => props.activa)

const { tarjetas, balance, ahorro, totalGastos, vista, seleccion, filtrarPor, filtrados, sumaFiltrada, otrasOpciones, categoriasDelMes } =
  useResumenMes(movimientos, mes, anio, anterior, anteriorPendiente)

const resumenAnio = useResumenAnio(movimientos, anio)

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

const {
  abierta: buscando,
  texto: textoBuscado,
  consulta,
  suficiente,
  numero: numeroResultados,
  suma: sumaResultados,
  grupos: gruposResultados,
  abrir: abrirModoBusqueda,
  cerrar: cerrarModoBusqueda
} = useBusqueda(movimientos)

// En la vista Año y al buscar, el selector de abajo es de año: el mes da igual
const soloAnio = computed(() => buscando.value || vista.value === 'anio')

// Para el botón flotante
const enPeriodoActual = computed(() =>
  soloAnio.value ? anio.value === new Date().getFullYear() : enMesActual.value
)

// Las flechas de abajo cambian de año o de mes según lo que muestre el selector
function avanzar(paso: number) {
  if (soloAnio.value) moverAnio(paso)
  else mover(paso)
}

// Al tocar una barra del gráfico: ese mes entero (sin filtro), en Movimientos y desde arriba
function abrirMes(numero: number) {
  verMes(numero)
  seleccion.value = []
  vista.value = 'movimientos'
  window.scrollTo(0, 0)
}

// A dónde se vuelve al cerrar la búsqueda: dentro de ella las flechas cambian el año
let origen = { anio: anio.value, mes: mes.value }

function abrirBusqueda() {
  origen = { anio: anio.value, mes: mes.value }
  abrirModoBusqueda()
}

function cerrarBusqueda() {
  cerrarModoBusqueda()
  volverA(origen.anio, origen.mes)
  window.scrollTo(0, 0)
}

// Tocar un resultado no vuelve al origen: abre el mes de ese movimiento, del año buscado
function abrirResultado(movimiento: MovimientoVista) {
  cerrarModoBusqueda()
  abrirMes(MESES.indexOf(movimiento.mes))
}

// Al entrar en la pantalla se vuelve al mes actual (useRegistros), así que ese es el nuevo origen
watch(() => props.activa, activa => {
  if (!activa) return
  const hoy = new Date()
  origen = { anio: hoy.getFullYear(), mes: hoy.getMonth() }
})

// Al cambiar lo escrito, los resultados se ven desde el principio
watch(textoBuscado, () => window.scrollTo(0, 0))
</script>

<template>
  <main class="registros">
    <BarraBusqueda v-if="hayToken && buscando" v-model="textoBuscado" @cerrar="cerrarBusqueda" />
    <header v-else class="top">
      <h2>Registros</h2>
      <div v-if="hayToken" class="acciones">
        <button type="button" class="icon-btn" aria-label="Buscar" @click="abrirBusqueda">
          <AppIcon name="search" />
        </button>
        <button type="button" class="icon-btn" aria-label="Actualizar" :disabled="cargando" @click="descargar">
          <AppIcon name="refresh" />
        </button>
      </div>
    </header>

    <FranjaPendientes @ver="emit('pendientes')" />

    <div v-if="!hayToken" class="sin-token">
      <p>Para ver tus registros, guarda tu token en Ajustes.</p>
      <button type="button" @click="emit('ajustes')">Ir a Ajustes</button>
    </div>

    <template v-else>
      <AvisoFallo v-if="aviso" :mensaje="aviso" :cargando="cargando" @reintentar="descargar" />

      <ResultadosBusqueda
        v-if="buscando"
        :anio="anio"
        :sin-datos="movimientos === null"
        :cargando="cargando"
        :texto="textoBuscado"
        :consulta="consulta"
        :suficiente="suficiente"
        :numero="numeroResultados"
        :suma="sumaResultados"
        :grupos="gruposResultados"
        @elegir="abrirResultado"
      />

      <template v-else>
        <CifrasAnio v-if="vista === 'anio'" :resumen="resumenAnio" :anio="anio" :sin-datos="movimientos === null" />

        <template v-else>
          <TarjetasResumen :tarjetas="tarjetas" :sin-datos="movimientos === null" @elegir="filtrarPor" />

          <LineaBalance v-if="movimientos !== null" :balance="balance" :ahorro="ahorro" />
        </template>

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

        <DesgloseGastos v-else-if="vista === 'desglose'" :categorias="categoriasDelMes" :total="totalGastos" @elegir="filtrarPor" />

        <GraficoAnual v-else-if="vista === 'anio'" :meses="resumenAnio.meses" :anio="anio" @elegir="abrirMes" />
      </template>

      <!-- Abajo, fijo sobre la barra de pantallas: al alcance del pulgar -->
      <SelectorMes
        :anio="anio"
        :mes="mes"
        :en-mes-actual="enPeriodoActual"
        :solo-anio="soloAnio"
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

.acciones {
  display: flex;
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
  background: var(--brand-fondo);
  color: var(--sobre-color);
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
