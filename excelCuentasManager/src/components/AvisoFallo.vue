<script setup lang="ts">
// Franja ámbar "no se ha podido actualizar" con botón Reintentar. La usan Nuevo (catálogo) y
// Registros (movimientos); quien la usa decide el texto y qué significa reintentar.
defineProps<{
  /** Texto del aviso. */
  mensaje: string
  /** Mientras es true, el botón se desactiva y dice "Reintentando…". */
  cargando: boolean
}>()
const emit = defineEmits<{
  /** Se ha pulsado "Reintentar". */
  reintentar: []
}>()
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
  background: var(--ambar-suave);
  color: var(--ambar);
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
