<script setup lang="ts">
// Fecha del movimiento: botones Hoy / Ayer / Otra, y un campo de fecha con "Otra".
// Tiene dos elementos raíz a propósito para que ambos sean hijos directos del formulario (es flexbox).
import AppIcon from '../AppIcon.vue'
import type { ModoFecha } from '../../formulario'

const modo = defineModel<ModoFecha>('modo', { required: true }) // v-model:modo
const fecha = defineModel<string>('fecha', { required: true }) // v-model:fecha, en formato AAAA-MM-DD

defineProps<{
  /** true si no hay categorías encima: el bloque se empuja hacia abajo, cerca del pulgar. */
  abajo: boolean
}>()
</script>

<template>
  <div class="section-label" :class="{ 'bloque-inferior': abajo }">Fecha</div>
  <div class="chips">
    <button type="button" class="chip" :class="{ on: modo === 'hoy' }" @click="modo = 'hoy'">Hoy</button>
    <button type="button" class="chip" :class="{ on: modo === 'ayer' }" @click="modo = 'ayer'">Ayer</button>
    <button type="button" class="chip" :class="{ on: modo === 'otra' }" @click="modo = 'otra'"><AppIcon name="calendar" />Otra</button>
    <input v-if="modo === 'otra'" v-model="fecha" type="date" class="date-input" aria-label="Fecha" required />
  </div>
</template>

<style scoped src="../../estilos/botones.css"></style>
<style scoped src="../../estilos/campos.css"></style>

<style scoped>
.section-label.bloque-inferior {
  margin-top: auto;
  padding-top: 14px;
}

.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  align-items: center;
}

.chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  border: 1px solid var(--line);
  background: var(--superficie);
  border-radius: 999px;
  min-height: 44px;
  padding: 0 18px;
  font-size: 0.95rem;
  cursor: pointer;
}

.chip.on {
  border-color: var(--brand);
  background: var(--brand-soft);
  color: var(--brand-soft-texto);
  font-weight: 600;
}
</style>
