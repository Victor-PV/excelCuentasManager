<script setup lang="ts">
import { computed, ref, shallowRef, watch } from 'vue'
import AppIcon from './AppIcon.vue'
import AvisoFallo from './AvisoFallo.vue'
import DesgloseGastos from './DesgloseGastos.vue'
import FiltroTipos from './FiltroTipos.vue'
import ListaMovimientos from './ListaMovimientos.vue'
import { catalogoActual, type FalloCatalogo } from '../catalogo'
import { FILTRO_GASTOS, infoTipo, type Clase } from '../categorias'
import { CLAVE_TOKEN, ENDPOINT, MESES } from '../config'
import {
  descargarRegistros,
  euros,
  leerRegistrosGuardados,
  sumar,
  type Movimiento,
  type MovimientoVista,
  type ResumenCategoria
} from '../registros'

const props = defineProps<{ activa: boolean }>()
const emit = defineEmits<{ ajustes: [] }>()

const NOMBRES_MES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre']

// ---- Mes mostrado ----
const inicio = new Date()
const anio = ref(inicio.getFullYear())
const mes = ref(inicio.getMonth()) // 0-11

// ---- Datos del año mostrado ----
const hayToken = ref(!!localStorage.getItem(CLAVE_TOKEN))
const movimientos = shallowRef<Movimiento[] | null>(leerRegistrosGuardados(anio.value))
const cargando = ref(false)
const fallo = ref<FalloCatalogo | null>(null)

const memoria = new Map<number, Movimiento[]>() // lo descargado en esta sesión
let peticion = 0

// Mientras llega la respuesta se sigue viendo la copia
async function descargar() {
  const token = localStorage.getItem(CLAVE_TOKEN) ?? ''
  hayToken.value = token !== ''
  if (!token) return

  const pedido = anio.value
  const id = ++peticion
  cargando.value = true

  const resultado = await descargarRegistros(ENDPOINT, token, pedido)
  if (resultado.ok) memoria.set(pedido, resultado.movimientos)
  if (id !== peticion) return // ya hay una petición más nueva o se muestra otro año

  cargando.value = false
  if (resultado.ok) {
    movimientos.value = resultado.movimientos
    fallo.value = null
  } else {
    fallo.value = resultado
  }
}

// Cambia el mes mostrado; devuelve true si además cambia el año
function irA(nuevoAnio: number, nuevoMes: number): boolean {
  mes.value = nuevoMes
  if (nuevoAnio === anio.value) return false
  anio.value = nuevoAnio
  peticion++ // se descarta la respuesta pendiente del año anterior
  cargando.value = false
  fallo.value = null
  movimientos.value = memoria.get(nuevoAnio) ?? leerRegistrosGuardados(nuevoAnio)
  return true
}

function mover(paso: number) {
  const fecha = new Date(anio.value, mes.value + paso, 1)
  if (irA(fecha.getFullYear(), fecha.getMonth())) descargar()
}

// Botón flotante para volver al mes actual; solo se ve si se está en otro mes
const enMesActual = computed(() => {
  const hoy = new Date()
  return anio.value === hoy.getFullYear() && mes.value === hoy.getMonth()
})

function irAMesActual() {
  const hoy = new Date()
  if (irA(hoy.getFullYear(), hoy.getMonth())) descargar()
}

// Cada vez que se entra en la pantalla: mes actual y se vuelve a pedir el año
watch(() => props.activa, activa => {
  if (!activa) return
  const hoy = new Date()
  irA(hoy.getFullYear(), hoy.getMonth())
  descargar()
})

const aviso = computed(() => {
  const f = fallo.value
  if (!f) return null
  if (f.motivo === 'red') return 'Movimientos sin actualizar: no hay conexión'
  if (f.motivo === 'servidor') return `Movimientos sin actualizar: ${f.mensaje}`
  return 'Movimientos sin actualizar: respuesta no válida del servidor'
})

// ---- Resumen, filtro y desglose del mes ----
const delMes = computed<MovimientoVista[]>(() =>
  (movimientos.value ?? [])
    .filter(m => m.mes === MESES[mes.value])
    .map(m => ({ ...m, ...infoTipo(m.tipoGasto, catalogoActual.value), clave: `${m.mes}-${m.tipoGasto}-${m.fila}` }))
)

const totalDe = (clase: Clase) => sumar(delMes.value.filter(m => m.clase === clase))
const totalGastos = computed(() => totalDe('gasto'))

const tarjetas = computed(() => [
  { label: 'Gastos', filtro: FILTRO_GASTOS, total: totalGastos.value },
  { label: 'Ingresos', filtro: catalogoActual.value.ingreso, total: totalDe('ingreso') },
  { label: 'Invertido', filtro: catalogoActual.value.inversion, total: totalDe('inversion') }
])

type Vista = 'movimientos' | 'desglose'
const vista = ref<Vista>('movimientos')
const seleccion = ref<string[]>([]) // vacía = "Todos"

function filtrarPor(value: string) {
  seleccion.value = [value]
  vista.value = 'movimientos'
}

const filtrados = computed(() => {
  const s = seleccion.value
  if (!s.length) return delMes.value
  return delMes.value.filter(m => s.includes(m.tipoGasto) || (m.clase === 'gasto' && s.includes(FILTRO_GASTOS)))
})

// Solo hay suma si el filtro es de un único tipo; con "Todos" o mezcla, null
const sumaFiltrada = computed(() => {
  const clases = new Set(
    seleccion.value.map(v => v === FILTRO_GASTOS ? 'gasto' : infoTipo(v, catalogoActual.value).clase)
  )
  return clases.size === 1 ? sumar(filtrados.value) : null
})

const otrasOpciones = computed(() =>
  [catalogoActual.value.ingreso, catalogoActual.value.inversion]
    .filter(value => delMes.value.some(m => m.tipoGasto === value))
    .map(value => ({ value, ...infoTipo(value, catalogoActual.value) }))
)

// Categorías de gasto con movimientos, en el orden del catálogo (las desconocidas, al final)
const categoriasDelMes = computed<ResumenCategoria[]>(() => {
  const grupos = new Map<string, MovimientoVista[]>()
  for (const m of delMes.value) {
    if (m.clase !== 'gasto') continue
    const grupo = grupos.get(m.tipoGasto)
    if (grupo) grupo.push(m)
    else grupos.set(m.tipoGasto, [m])
  }
  const orden = catalogoActual.value.gastos.map(g => g.value)
  const posicion = (value: string) => {
    const i = orden.indexOf(value)
    return i === -1 ? orden.length : i
  }
  return [...grupos]
    .flatMap(([value, lista]) => {
      const primero = lista[0]
      if (!primero) return []
      return [{ value, label: primero.label, icon: primero.icon, total: sumar(lista), numero: lista.length }]
    })
    .sort((a, b) => posicion(a.value) - posicion(b.value))
})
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

      <div class="tarjetas">
        <button
          v-for="t in tarjetas"
          :key="t.label"
          type="button"
          class="tarjeta"
          :disabled="movimientos === null"
          @click="filtrarPor(t.filtro)"
        >
          <span class="tarjeta-label">{{ t.label }}</span>
          <span class="tarjeta-total">{{ movimientos === null ? '—' : euros(t.total) }}</span>
        </button>
      </div>

      <div class="vistas" :class="{ segunda: vista === 'desglose' }">
        <button type="button" :class="{ on: vista === 'movimientos' }" :aria-pressed="vista === 'movimientos'" @click="vista = 'movimientos'">Movimientos</button>
        <button type="button" :class="{ on: vista === 'desglose' }" :aria-pressed="vista === 'desglose'" @click="vista = 'desglose'">Desglose</button>
      </div>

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

      <DesgloseGastos v-else :categorias="categoriasDelMes" :total="totalGastos" @elegir="filtrarPor" />

      <!-- Abajo, fijo sobre la barra de pantallas: al alcance del pulgar -->
      <div class="meses">
        <Transition name="flotante">
          <button v-if="!enMesActual" type="button" class="volver-hoy" @click="irAMesActual">
            <AppIcon name="calendar" />Mes actual
          </button>
        </Transition>
        <button type="button" class="icon-btn" aria-label="Mes anterior" @click="mover(-1)"><AppIcon name="chevronLeft" /></button>
        <span aria-live="polite">{{ NOMBRES_MES[mes] }} {{ anio }}</span>
        <button type="button" class="icon-btn" aria-label="Mes siguiente" @click="mover(1)"><AppIcon name="chevronRight" /></button>
      </div>
    </template>
  </main>
</template>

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

button {
  font-family: inherit;
  color: inherit;
  cursor: pointer;
}

button:disabled {
  cursor: default;
}

.top,
.meses {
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

.icon-btn {
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  padding: 0;
  border: none;
  background: none;
  color: var(--brand);
  font-size: 1.4rem;
}

.icon-btn:disabled {
  opacity: 0.4;
}

/* Selector de mes: abajo y fijo sobre la barra de pantallas, como la barra de guardar de Nuevo */
.meses {
  position: sticky;
  bottom: var(--nav-alto);
  z-index: 4; /* por debajo del desplegable del filtro */
  margin: auto -16px -16px; /* margin-top auto: pegado abajo aunque haya poco contenido */
  padding: 6px 16px;
  background: #ffffff;
  border-top: 1px solid #e3e6eb;
  font-weight: 600;
}

/* Flotante sobre la barra de meses, abajo a la derecha */
.volver-hoy {
  position: absolute;
  right: 16px;
  bottom: calc(100% + 12px);
  display: flex;
  align-items: center;
  gap: 6px;
  min-height: 44px;
  padding: 0 16px;
  border: none;
  border-radius: 22px;
  background: var(--brand);
  color: #ffffff;
  font-size: 0.9rem;
  font-weight: 600;
  box-shadow: 0 2px 8px rgba(9, 82, 102, 0.35);
}

.volver-hoy:active {
  background: var(--brand-dark);
}

.flotante-enter-active,
.flotante-leave-active {
  transition: opacity 0.2s ease, transform 0.2s ease;
}

.flotante-enter-from,
.flotante-leave-to {
  opacity: 0;
  transform: translateY(8px);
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

.tarjetas {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 6px;
  margin-top: 8px;
}

.tarjeta {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 64px;
  padding: 6px 2px;
  border: 1px solid #e3e6eb;
  border-radius: 12px;
  background: #ffffff;
}

.tarjeta-label {
  font-size: 0.75rem;
  color: var(--muted);
}

.tarjeta-total {
  max-width: 100%;
  font-size: 1rem;
  font-weight: 600;
  overflow-wrap: anywhere;
}

/* Selector de vista, con pastilla deslizante */
.vistas {
  position: relative;
  display: flex;
  margin-top: 12px;
  padding: 3px;
  border-radius: 12px;
  background: #f0f2f5;
}

.vistas::before {
  content: '';
  position: absolute;
  top: 3px;
  bottom: 3px;
  left: 3px;
  width: calc(50% - 3px);
  border-radius: 10px;
  background: #ffffff;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.12);
  transition: transform 0.25s ease;
}

.vistas.segunda::before {
  transform: translateX(100%);
}

.vistas button {
  position: relative;
  flex: 1;
  min-height: 44px;
  padding: 0;
  border: none;
  background: transparent;
  color: var(--muted);
  font-size: 0.95rem;
}

.vistas button.on {
  color: var(--brand);
  font-weight: 600;
}

.vacio {
  margin: 32px 0;
  text-align: center;
  color: var(--muted);
}

@media (prefers-reduced-motion: reduce) {
  .vistas::before,
  .flotante-enter-active,
  .flotante-leave-active {
    transition: none;
  }
}
</style>
