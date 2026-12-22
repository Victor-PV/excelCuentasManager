<script setup lang="ts">
// Panel de Ajustes de la pantalla Nuevo: pegar y guardar el token. El estado y el guardado
// están en composables/useToken.ts.
import { ref } from 'vue'
import AppIcon from '../AppIcon.vue'

const tokenInput = defineModel<string>({ required: true }) // v-model: lo escrito, aún sin guardar

defineProps<{
  /** true si no hay token guardado: se muestra la explicación. */
  sinToken: boolean
}>()
const emit = defineEmits<{
  /** Se ha pulsado "Guardar". */
  guardar: []
}>()

// El token se escribe oculto (type="password"); el ojo lo deja ver para comprobar lo pegado.
// Solo cambia cómo se ve: no se guarda, así que al reabrir Ajustes vuelve a estar oculto
const verToken = ref(false)
</script>

<template>
  <section class="ajustes">
    <label for="token">Token de acceso</label>
    <div class="ajustes-row">
      <div class="campo-token">
        <input
          id="token"
          :type="verToken ? 'text' : 'password'"
          v-model="tokenInput"
          placeholder="Pega aquí tu token"
          autocomplete="off"
          autocapitalize="off"
          spellcheck="false"
        />
        <button
          type="button"
          class="ver"
          :aria-label="verToken ? 'Ocultar token' : 'Mostrar token'"
          :aria-pressed="verToken"
          @click="verToken = !verToken"
        >
          <AppIcon :name="verToken ? 'ojoTachado' : 'ojo'" />
        </button>
      </div>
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
  background: var(--panel);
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

/* El ojo va dentro del campo, a la derecha */
.campo-token {
  position: relative;
  flex: 1;
  min-width: 0;
  display: flex;
}

.ajustes input {
  flex: 1;
  min-width: 0;
  padding-right: 44px; /* hueco para el ojo */
}

.ver {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  width: 44px;
  display: grid;
  place-items: center;
  padding: 0;
  border: none;
  background: none;
  color: var(--muted);
  font-size: 1.25rem;
  cursor: pointer;
}

.ver[aria-pressed='true'] {
  color: var(--brand);
}

.btn-sec {
  border: none;
  border-radius: 8px;
  padding: 0 14px;
  background: var(--brand-fondo);
  color: var(--sobre-color);
  font-weight: 600;
  cursor: pointer;
}
</style>
