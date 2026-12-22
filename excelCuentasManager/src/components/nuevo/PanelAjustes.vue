<script setup lang="ts">
// Panel de Ajustes de la pantalla Nuevo: pegar y guardar el token. El estado y el guardado
// están en composables/useToken.ts.
const tokenInput = defineModel<string>({ required: true }) // v-model: lo escrito, aún sin guardar

defineProps<{
  /** true si no hay token guardado: se muestra la explicación. */
  sinToken: boolean
}>()
const emit = defineEmits<{
  /** Se ha pulsado "Guardar". */
  guardar: []
}>()
</script>

<template>
  <section class="ajustes">
    <label for="token">Token de acceso</label>
    <div class="ajustes-row">
      <input id="token" type="password" v-model="tokenInput" placeholder="Pega aquí tu token" autocomplete="off" />
      <button type="button" class="btn-sec" @click="emit('guardar')">Guardar</button>
    </div>
    <p v-if="sinToken" class="hint">Necesitas un token para poder guardar movimientos.</p>
  </section>
</template>

<style scoped src="../../estilos/botones.css"></style>
<style scoped src="../../estilos/campos.css"></style>

<style scoped>
/* Ajustes */
.ajustes {
  background: #f4f6f8;
  border-radius: 10px;
  padding: 12px;
  margin: 8px 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 0.85rem;
}

.ajustes-row {
  display: flex;
  gap: 8px;
}

.hint {
  margin: 0;
  color: var(--muted);
  font-size: 0.8rem;
}

.ajustes input {
  flex: 1;
  min-width: 0;
}

.btn-sec {
  border: none;
  border-radius: 8px;
  padding: 0 14px;
  background: var(--brand);
  color: #ffffff;
  font-weight: 600;
  cursor: pointer;
}
</style>
