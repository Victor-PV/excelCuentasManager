<script setup lang="ts">
// Botón del filtro de movimientos con su resumen ("3 mov. · 12,00 €"). El desplegable con las
// opciones es PanelFiltro.vue. La selección la guarda quien usa este componente.
import { computed, ref } from 'vue'
import AppIcon from '../AppIcon.vue'
import PanelFiltro from './PanelFiltro.vue'
import { catalogoActual } from '../../catalogo'
import { FILTRO_GASTOS, infoTipo } from '../../categorias'
import type { IconName } from '../../icons'
import { euros } from '../../formato'
import type { ResumenCategoria } from '../../registros'

const props = defineProps<{
  /** Valores marcados; vacía = "Todos". Se usa con v-model:seleccion. */
  seleccion: string[]
  /** Ingresos e inversión, si hay en el mes. */
  otras: { value: string; label: string; icon: IconName }[]
  /** Categorías de gasto del mes. */
  gastos: ResumenCategoria[]
  /** Número de movimientos que pasan el filtro. */
  numero: number
  /** Su suma; null si lo filtrado mezcla tipos: no se muestra. */
  total: number | null
}>()
const emit = defineEmits<{
  /** Nueva selección. */
  'update:seleccion': [valor: string[]]
}>()

const abierto = ref(false)
const boton = ref<HTMLButtonElement | null>(null)
const altoMaximo = ref('')

function alternarPanel() {
  if (abierto.value) {
    abierto.value = false
    return
  }
  // El desplegable llega como mucho hasta la barra inferior
  const abajo = boton.value?.getBoundingClientRect().bottom ?? 0
  altoMaximo.value = `calc(100dvh - ${Math.round(abajo)}px - var(--nav-alto) - 12px)`
  abierto.value = true
}

const texto = computed(() => {
  if (!props.seleccion.length) return 'Todos'
  const nombres = props.seleccion.map(v => v === FILTRO_GASTOS ? 'Gastos' : infoTipo(v, catalogoActual.value).label)
  const juntos = nombres.join(', ')
  // Si los nombres no caben en el botón, se dice cuántos hay
  return nombres.length === 1 || juntos.length <= 22 ? juntos : `${nombres.length} categorías`
})
</script>

<template>
  <div class="filtro">
    <div class="linea">
      <button
        ref="boton"
        type="button"
        class="boton"
        :class="{ on: seleccion.length > 0 }"
        :aria-expanded="abierto"
        @click="alternarPanel"
      >
        <AppIcon name="filter" />
        <span class="texto">{{ texto }}</span>
        <AppIcon name="chevronDown" />
      </button>
      <span class="resumen">{{ numero }} mov.<template v-if="total !== null"> · {{ euros(total) }}</template></span>
    </div>

    <PanelFiltro
      v-if="abierto"
      :seleccion="seleccion"
      :otras="otras"
      :gastos="gastos"
      :alto-maximo="altoMaximo"
      @update:seleccion="emit('update:seleccion', $event)"
      @cerrar="abierto = false"
    />
  </div>
</template>

<style scoped>
button {
  font-family: inherit;
  color: inherit;
  cursor: pointer;
}

.filtro {
  position: relative;
  margin-top: 10px;
}

.linea {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.boton {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  min-height: 44px;
  padding: 0 12px;
  border: 1px solid var(--line);
  border-radius: 999px;
  background: var(--superficie);
  font-size: 0.9rem;
}

.boton.on {
  border-color: var(--brand);
  background: var(--brand-soft);
  color: var(--brand);
  font-weight: 600;
}

.texto {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.resumen {
  flex-shrink: 0;
  font-size: 0.8rem;
  color: var(--muted);
}
</style>
