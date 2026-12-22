<script setup lang="ts">
// Línea bajo las tarjetas con el balance del mes y el % de ahorro. Solo informa: no se toca.
import { computed } from 'vue'
import { euros } from '../../registros'

const props = defineProps<{
  /** Ingresos − gastos − inversión del mes. */
  balance: number
  /** % de ahorro, o null si no hay ingresos. */
  ahorro: number | null
}>()

// euros() ya pone el signo menos; aquí se añade el más
const balanceConSigno = computed(() => (props.balance > 0 ? `+${euros(props.balance)}` : euros(props.balance)))
</script>

<template>
  <p class="balance">
    <span>Balance <span :class="balance < 0 ? 'malo' : 'bueno'">{{ balanceConSigno }}</span></span>
    <span v-if="ahorro === null">sin ingresos este mes</span>
    <span v-else>Ahorras el <span :class="ahorro < 0 ? 'malo' : 'bueno'">{{ ahorro }} %</span></span>
  </p>
</template>

<style scoped src="../../estilos/tonos.css"></style>

<style scoped>
.balance {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  margin: 6px 2px 0;
  font-size: 0.72rem;
  line-height: 18px;
  color: var(--muted);
}
</style>
