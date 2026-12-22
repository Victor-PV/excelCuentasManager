<script setup lang="ts">
// Selector Movimientos / Desglose, con pastilla deslizante.
import type { Vista } from '../../composables/useResumenMes'

const vista = defineModel<Vista>({ required: true }) // v-model: pestaña visible
</script>

<template>
  <div class="vistas" :class="{ segunda: vista === 'desglose' }">
    <button type="button" :class="{ on: vista === 'movimientos' }" :aria-pressed="vista === 'movimientos'" @click="vista = 'movimientos'">Movimientos</button>
    <button type="button" :class="{ on: vista === 'desglose' }" :aria-pressed="vista === 'desglose'" @click="vista = 'desglose'">Desglose</button>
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

@media (prefers-reduced-motion: reduce) {
  .vistas::before {
    transition: none;
  }
}
</style>
