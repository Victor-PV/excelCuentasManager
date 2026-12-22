<script setup lang="ts">
// Las tres tarjetas del mes (Gastos, Ingresos, Invertido), con su comparación con el mes
// anterior. Al tocar una se filtra la lista.
import type { Comparacion } from '../../calculos'
import { euros } from '../../registros'

defineProps<{
  /** Una por tarjeta; "filtro" es el valor que se emite al tocarla. */
  tarjetas: { label: string; filtro: string; total: number; comparacion: Comparacion | null }[]
  /** true si no hay datos del año: se muestra "—" y no se puede tocar. */
  sinDatos: boolean
}>()
const emit = defineEmits<{
  /** Se ha tocado una tarjeta. */
  elegir: [filtro: string]
}>()
</script>

<template>
  <div class="tarjetas">
    <button
      v-for="t in tarjetas"
      :key="t.label"
      type="button"
      class="tarjeta"
      :disabled="sinDatos"
      @click="emit('elegir', t.filtro)"
    >
      <span class="tarjeta-label">{{ t.label }}</span>
      <span class="tarjeta-total">{{ sinDatos ? '—' : euros(t.total) }}</span>
      <span v-if="!sinDatos && t.comparacion" class="tarjeta-cambio" :class="t.comparacion.tono">{{ t.comparacion.texto }}</span>
    </button>
  </div>
</template>

<style scoped src="../../estilos/registros.css"></style>

<style scoped src="../../estilos/tonos.css"></style>

<style scoped>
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

/* "sin datos de …" puede ocupar dos líneas */
.tarjeta-cambio {
  font-size: 0.65rem;
  line-height: 1.25;
  text-align: center;
}
</style>
