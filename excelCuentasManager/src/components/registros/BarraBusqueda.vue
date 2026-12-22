<script setup lang="ts">
// Barra del modo búsqueda: sustituye a la cabecera de Registros y se queda arriba al hacer
// scroll. Se usa con v-model; no busca nada por sí misma.
import { onMounted, ref } from 'vue'
import AppIcon from '../AppIcon.vue'

defineProps<{
  /** Texto escrito. */
  modelValue: string
}>()
const emit = defineEmits<{
  'update:modelValue': [texto: string]
  /** Se ha pulsado ✕. */
  cerrar: []
}>()

const campo = ref<HTMLInputElement | null>(null)

// Solo al abrir la búsqueda: al volver de otra pantalla no salta el teclado
onMounted(() => campo.value?.focus())
</script>

<template>
  <div class="barra-busqueda">
    <!-- :value y @input en vez de v-model: v-model espera a que el teclado de Android termine la
         palabra, y aquí se busca letra a letra. "Buscar" en el teclado solo lo esconde -->
    <input
      ref="campo"
      type="search"
      enterkeyhint="search"
      autocomplete="off"
      autocapitalize="off"
      spellcheck="false"
      placeholder="Concepto o categoría"
      aria-label="Texto a buscar"
      :value="modelValue"
      @input="emit('update:modelValue', ($event.target as HTMLInputElement).value)"
      @keydown.enter="campo?.blur()"
    />
    <button type="button" class="icon-btn" aria-label="Cerrar búsqueda" @click="emit('cerrar')">
      <AppIcon name="close" />
    </button>
  </div>
</template>

<style scoped src="../../estilos/registros.css"></style>

<style scoped>
.barra-busqueda {
  position: sticky;
  top: 0;
  z-index: 4;
  display: flex;
  align-items: center;
  gap: 4px;
  /* Ocupa también el margen de la pantalla, para que al pegarse arriba no asomen los resultados */
  margin: calc(-8px - env(safe-area-inset-top)) -16px 0;
  padding: calc(8px + env(safe-area-inset-top)) 16px 6px;
  background: var(--fondo);
}

input {
  flex: 1;
  min-width: 0;
  height: 44px;
  box-sizing: border-box;
  padding: 0 14px;
  border: 1px solid var(--line);
  border-radius: 12px;
  background: var(--superficie);
  color: var(--ink);
  font-family: inherit;
  font-size: 16px; /* con menos, iOS amplía la página al enfocar */
  appearance: none;
}

/* Sin la X propia del navegador: al lado de la de cerrar se confundirían */
input::-webkit-search-cancel-button {
  display: none;
}
</style>
