<script setup lang="ts">
// Selector de vista (Movimientos / Desglose / Año), con pastilla deslizante. Los botones salen de
// la lista VISTAS y la pastilla se ajusta sola a cuántos haya.
import { computed } from 'vue'
import type { Vista } from '../../composables/useResumenMes'

const VISTAS: { id: Vista; texto: string }[] = [
  { id: 'movimientos', texto: 'Movimientos' },
  { id: 'desglose', texto: 'Desglose' },
  { id: 'anio', texto: 'Año' }
]

const vista = defineModel<Vista>({ required: true }) // v-model: pestaña visible

// Posición de la pastilla (0 = la primera)
const posicion = computed(() => VISTAS.findIndex(v => v.id === vista.value))
</script>

<template>
  <div class="vistas" :style="{ '--numero': VISTAS.length, '--posicion': posicion }">
    <button
      v-for="v in VISTAS"
      :key="v.id"
      type="button"
      :class="{ on: vista === v.id }"
      :aria-pressed="vista === v.id"
      @click="vista = v.id"
    >{{ v.texto }}</button>
  </div>
</template>

<style scoped src="../../estilos/registros.css"></style>

<style scoped>
/* Selector de vista, con pastilla deslizante */
.vistas {
  position: relative;
  display: flex;
  margin-top: 12px;
  padding: 3px;
  border-radius: 12px;
  background: var(--carril);
}

.vistas::before {
  content: '';
  position: absolute;
  top: 3px;
  bottom: 3px;
  left: 3px;
  width: calc((100% - 6px) / var(--numero));
  border-radius: 10px;
  background: var(--pastilla);
  box-shadow: 0 1px 3px var(--sombra-pastilla);
  transform: translateX(calc(var(--posicion) * 100%));
  transition: transform 0.25s ease;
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

@media (prefers-reduced-motion: reduce) {
  .vistas::before {
    transition: none;
  }
}
</style>
