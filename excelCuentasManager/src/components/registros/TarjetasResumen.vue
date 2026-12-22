<script setup lang="ts">
// Las tres tarjetas del mes (Gastos, Ingresos, Invertido), con su comparación con el mes
// anterior. Al tocar una se filtra la lista.
import type { Comparacion } from '../../calculos'
import { euros } from '../../formato'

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

<style scoped src="../../estilos/tarjetas-resumen.css"></style>
