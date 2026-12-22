<script setup lang="ts">
// Franja "N pendientes" con el botón "Ver". La usan Nuevo y Registros; solo se ve si hay algo en la
// cola. No cambia de pantalla: avisa, y App.vue lleva a Pendientes.
import { computed } from 'vue'
import { useCola } from '../../composables/useCola'

const emit = defineEmits<{
  /** Se ha pulsado "Ver". */
  ver: []
}>()

const { cola, enLinea } = useCola()

const texto = computed(() => {
  const pendientes = cola.value.filter(m => m.motivo === null).length
  const rechazados = cola.value.length - pendientes
  const partes: string[] = []
  if (!enLinea.value) partes.push('Sin conexión')
  if (pendientes) {
    partes.push(`${pendientes} ${pendientes === 1 ? 'pendiente' : 'pendientes'}${enLinea.value ? ' de enviar' : ''}`)
  }
  if (rechazados) partes.push(`${rechazados} no ${rechazados === 1 ? 'guardado' : 'guardados'}`)
  return partes.join(' · ')
})
</script>

<template>
  <div v-if="cola.length" class="franja-cola" role="status">
    <span>{{ texto }}</span>
    <button type="button" @click="emit('ver')">Ver</button>
  </div>
</template>

<style scoped>
.franja-cola {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin: 4px 0;
  padding: 0 4px 0 10px;
  border-radius: 8px;
  background: var(--brand-soft);
  color: var(--brand-soft-texto);
  font-size: 0.8rem;
}

.franja-cola button {
  flex-shrink: 0;
  min-width: 44px;
  min-height: 44px;
  padding: 0 6px;
  border: none;
  background: none;
  color: inherit;
  font: inherit;
  font-weight: 600;
  text-decoration: underline;
  cursor: pointer;
}
</style>
