<script setup lang="ts">
// Barra inferior fija con los botones de pantalla y la pastilla que se desliza bajo el activo.
// No cambia de pantalla por sí misma: avisa a App.vue, que es quien manda.
// La pastilla se reparte según cuántas pantallas haya. "Pendientes" lleva el número de la cola.
import { computed } from 'vue'
import AppIcon from './AppIcon.vue'
import { pantallas, type Pantalla } from '../pantallas'

const props = defineProps<{
  /** Pantalla que se está viendo. */
  pantalla: Pantalla
  /** Movimientos sin guardar en la hoja (pendientes y rechazados); con 0 no hay insignia. */
  sinGuardar: number
}>()
const emit = defineEmits<{
  /** Se ha pulsado el botón de una pantalla. */
  cambiar: [id: Pantalla]
}>()

const activa = computed(() => pantallas.findIndex(p => p.id === props.pantalla))
</script>

<template>
  <nav class="nav" aria-label="Pantallas">
    <div class="selector" :style="{ '--total': pantallas.length, '--activa': activa }">
      <button
        v-for="p in pantallas"
        :key="p.id"
        type="button"
        :class="{ on: pantalla === p.id }"
        :aria-current="pantalla === p.id ? 'page' : undefined"
        :aria-label="p.id === 'pendientes' && sinGuardar ? `${p.label}, ${sinGuardar} sin guardar` : undefined"
        @click="emit('cambiar', p.id)"
      >
        <span class="nav-icono">
          <AppIcon :name="p.icon" class="nav-icon" />
          <span v-if="p.id === 'pendientes' && sinGuardar" class="insignia" aria-hidden="true">{{ sinGuardar > 99 ? '99+' : sinGuardar }}</span>
        </span>
        {{ p.label }}
      </button>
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
  background: var(--fondo);
  border-top: 1px solid var(--line-suave);
}

.selector {
  position: relative;
  display: flex;
  padding: 3px;
  border-radius: 14px;
  background: var(--carril);
}

/* Pastilla que se desliza bajo la pantalla activa. Mide lo que un botón (el 6px es el padding) */
.selector::before {
  content: '';
  position: absolute;
  top: 3px;
  bottom: 3px;
  left: 3px;
  width: calc((100% - 6px) / var(--total));
  border-radius: 11px;
  background: var(--brand-fondo);
  transform: translateX(calc(var(--activa) * 100%));
  transition: transform 0.25s ease;
}

.selector button {
  position: relative;
  flex: 1;
  /* Sin esto un texto largo ensancharía su botón y la pastilla no coincidiría */
  min-width: 0;
  min-height: 44px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 0;
  border: none;
  background: transparent;
  color: var(--muted);
  font-family: inherit;
  /* Algo menor que el texto normal para que "Pendientes" quepa con tres botones a 360 px */
  font-size: 0.85rem;
  font-weight: 600;
  white-space: nowrap;
  cursor: pointer;
  transition: color 0.25s ease;
}

.selector button.on {
  color: var(--sobre-color);
}

.nav-icono {
  position: relative;
  display: flex;
}

.nav-icon {
  font-size: 1.25rem;
}

/* Anclada por la derecha: con dos cifras crece sobre el icono y no tapa el texto */
.insignia {
  position: absolute;
  top: -7px;
  right: -6px;
  min-width: 16px;
  height: 16px;
  padding: 0 3px;
  box-sizing: border-box;
  border: 1px solid var(--fondo);
  border-radius: 8px;
  background: var(--insignia-fondo);
  color: var(--sobre-color);
  font-size: 0.65rem;
  line-height: 14px;
  text-align: center;
}

@media (prefers-reduced-motion: reduce) {
  .selector::before,
  .selector button {
    transition: none;
  }
}
</style>
