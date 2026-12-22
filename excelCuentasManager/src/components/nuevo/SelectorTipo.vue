<script setup lang="ts">
// Selector segmentado Gasto / Ingreso / Inversión.
import { tipos, type Tipo } from '../../formulario'

const tipo = defineModel<Tipo>({ required: true }) // v-model: tipo elegido
</script>

<template>
  <div class="seg" role="radiogroup" aria-label="Tipo de movimiento">
    <button
      v-for="t in tipos"
      :key="t.id"
      type="button"
      role="radio"
      :aria-checked="tipo === t.id"
      :class="{ on: tipo === t.id }"
      @click="tipo = t.id"
    >{{ t.label }}</button>
  </div>
</template>

<style scoped src="../../estilos/botones.css"></style>

<style scoped>
/* Selector de tipo */
.seg {
  display: flex;
  background: var(--carril);
  border-radius: 12px;
  padding: 3px;
  margin-top: 8px;
}

.seg button {
  flex: 1;
  border: none;
  background: transparent;
  border-radius: 10px;
  min-height: 44px;
  padding: 0;
  font-size: 0.95rem;
  color: var(--muted);
  cursor: pointer;
}

.seg button.on {
  background: var(--pastilla);
  color: var(--brand);
  font-weight: 600;
  box-shadow: 0 1px 3px var(--sombra-pastilla);
}

/* En pantallas bajas se aprietan los espacios para que quepa todo */
@media (max-height: 700px) {
  .seg {
    margin-top: 2px;
  }
}
</style>
