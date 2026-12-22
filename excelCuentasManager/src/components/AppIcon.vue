<script setup lang="ts">
// Pinta un icono de línea por su nombre. Mide 1em y hereda el color: el tamaño y el color se
// cambian con font-size y color desde quien lo usa. Es decorativo (aria-hidden).
import { icons, type IconName } from '../icons'

defineProps<{
  /** Nombre del icono (una clave de `icons` en icons.ts). */
  name: IconName
}>()
</script>

<template>
  <svg
    class="app-icon"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.6"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path :d="icons[name]" />
  </svg>
</template>

<style scoped>
.app-icon {
  width: 1em;
  height: 1em;
  display: block;
  flex-shrink: 0;
}
</style>
