<script setup lang="ts">
defineProps<{ mensaje: string; cargando: boolean }>()
const emit = defineEmits<{ reintentar: [] }>()
</script>

<template>
  <div class="aviso-fallo" role="status">
    <span>{{ mensaje }}</span>
    <button type="button" :disabled="cargando" @click="emit('reintentar')">
      {{ cargando ? 'Reintentando…' : 'Reintentar' }}
    </button>
  </div>
</template>

<style scoped>
.aviso-fallo {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 6px 10px;
  border-radius: 8px;
  background: #fff6e5;
  color: #7a4b00;
  font-size: 0.8rem;
}

.aviso-fallo button {
  flex-shrink: 0;
  border: none;
  background: none;
  padding: 2px 0;
  color: inherit;
  font: inherit;
  font-weight: 600;
  text-decoration: underline;
  cursor: pointer;
}
</style>
