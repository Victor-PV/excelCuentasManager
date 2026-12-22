<script setup lang="ts">
// Diálogo nativo que resume el movimiento antes de enviarlo (la app no puede borrar lo enviado).
// Se abre y se cierra por ref con abrir() y cerrar(). Cerrar con su botón o con Escape emite
// "cerrado". El gesto de deslizar no empieza sobre un <dialog>.
import { ref } from 'vue'
import AppIcon from '../AppIcon.vue'
import type { CategoriaVista, Tipo } from '../../formulario'

defineProps<{
  /** Tipo elegido; decide la pregunta del título. */
  tipo: Tipo
  /** Nombre del tipo, que se muestra si no hay categoría. */
  tipoLabel: string
  /** Cantidad ya con formato, sin el símbolo €. */
  cantidad: string
  concepto: string
  /** Categoría, si el movimiento es un gasto reconocido. */
  categoria?: CategoriaVista
  /** Fecha ya con formato. */
  fecha: string
}>()
const emit = defineEmits<{
  /** Se ha pulsado "Enviar". */
  enviar: []
  /** El diálogo se ha cerrado, por el motivo que sea. */
  cerrado: []
}>()

const dialogo = ref<HTMLDialogElement | null>(null)

// abrir(): muestra el diálogo como modal. cerrar(): lo cierra (y se emite "cerrado")
defineExpose({
  abrir: () => dialogo.value?.showModal(),
  cerrar: () => dialogo.value?.close()
})
</script>

<template>
  <dialog ref="dialogo" class="confirmar" aria-labelledby="confirmar-titulo" @close="emit('cerrado')">
    <h3 id="confirmar-titulo">¿Guardar {{ tipo === 'gasto' ? 'este gasto' : tipo === 'ingreso' ? 'este ingreso' : 'esta inversión' }}?</h3>
    <span class="result-amount">{{ cantidad }} €</span>
    <span class="result-concept">{{ concepto }}</span>
    <span class="result-tags">
      <span class="tag">
        <AppIcon v-if="categoria" :name="categoria.icon" />
        {{ categoria?.label ?? tipoLabel }}
      </span>
      <span class="tag"><AppIcon name="calendar" />{{ fecha }}</span>
    </span>
    <div class="confirmar-botones">
      <button type="button" class="btn-cancelar" @click="dialogo?.close()">Cerrar</button>
      <button type="button" class="submit" @click="emit('enviar')">Enviar</button>
    </div>
  </dialog>
</template>

<style scoped src="../../estilos/botones.css"></style>
<style scoped src="../../estilos/tarjeta.css"></style>

<style scoped>
/* Confirmación: cerca del pulgar, pero por encima del botón de guardar,
   para que un doble toque no confirme sin querer */
.confirmar {
  width: min(448px, calc(100% - 32px));
  box-sizing: border-box;
  margin: auto auto calc(84px + var(--nav-alto));
  padding: 20px;
  border: none;
  border-radius: 20px;
  background: var(--superficie);
  color: var(--ink);
  box-shadow: 0 12px 32px var(--sombra-dialogo);
}

.confirmar[open] {
  display: flex;
  flex-direction: column;
}

.confirmar::backdrop {
  background: var(--velo);
}

.confirmar h3 {
  margin: 0 0 8px;
  font-size: 1.1rem;
  font-weight: 600;
  color: var(--brand);
}

.confirmar .tag {
  background: var(--brand-soft);
  color: var(--brand-soft-texto);
}

.confirmar-botones {
  display: flex;
  gap: 16px;
  margin-top: 20px;
}

.confirmar-botones button {
  flex: 1;
}

.btn-cancelar {
  min-height: 52px;
  border: 1px solid var(--line);
  border-radius: 12px;
  background: var(--superficie);
  font-size: 1rem;
  font-weight: 600;
  cursor: pointer;
}
</style>
