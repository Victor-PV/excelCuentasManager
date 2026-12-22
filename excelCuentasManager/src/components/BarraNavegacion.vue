<script setup lang="ts">
// Barra inferior fija con los botones de pantalla y la pastilla que se desliza bajo el activo.
// No cambia de pantalla por sí misma: avisa a App.vue, que es quien manda.
// La pastilla (.selector::before) está pensada para exactamente dos botones.
import AppIcon from './AppIcon.vue'
import { pantallas, type Pantalla } from '../pantallas'

defineProps<{
  /** Pantalla que se está viendo. */
  pantalla: Pantalla
}>()
const emit = defineEmits<{
  /** Se ha pulsado el botón de una pantalla. */
  cambiar: [id: Pantalla]
}>()
</script>

<template>
  <nav class="nav" aria-label="Pantallas">
    <div class="selector" :class="{ segunda: pantalla === 'registros' }">
      <button
        v-for="p in pantallas"
        :key="p.id"
        type="button"
        :class="{ on: pantalla === p.id }"
        :aria-current="pantalla === p.id ? 'page' : undefined"
        @click="emit('cambiar', p.id)"
      ><AppIcon :name="p.icon" class="nav-icon" />{{ p.label }}</button>
    </div>
  </nav>
</template>

<style scoped>
.nav {
  position: sticky;
  bottom: 0;
  width: 100%;
  max-width: 480px;
  height: var(--nav-alto);
  margin: 0 auto;
  padding: 5px 16px 0;
  box-sizing: border-box;
  background: #ffffff;
  border-top: 1px solid #e3e6eb;
}

.selector {
  position: relative;
  display: flex;
  padding: 3px;
  border-radius: 14px;
  background: #f0f2f5;
}

/* Pastilla que se desliza bajo la pantalla activa */
.selector::before {
  content: '';
  position: absolute;
  top: 3px;
  bottom: 3px;
  left: 3px;
  width: calc(50% - 3px);
  border-radius: 11px;
  background: var(--brand);
  transition: transform 0.25s ease;
}

.selector.segunda::before {
  transform: translateX(100%);
}

.selector button {
  position: relative;
  flex: 1;
  min-height: 44px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 0;
  border: none;
  background: transparent;
  color: var(--muted);
  font-family: inherit;
  font-size: 0.95rem;
  font-weight: 600;
  cursor: pointer;
  transition: color 0.25s ease;
}

.selector button.on {
  color: #ffffff;
}

.nav-icon {
  font-size: 1.25rem;
}

@media (prefers-reduced-motion: reduce) {
  .selector::before,
  .selector button {
    transition: none;
  }
}
</style>
