<script setup lang="ts">
// Una fila de la pantalla Pendientes: el movimiento, por qué no está en la hoja y sus acciones.
// Descartar se confirma en la propia fila. No toca la cola: avisa a PendientesView.
import { computed, ref } from 'vue'
import AppIcon from '../AppIcon.vue'
import type { MovimientoEnColaVista } from '../../composables/useCola'
import { MESES } from '../../config'
import { eurosDeMovimiento } from '../../formato'

const props = defineProps<{
  movimiento: MovimientoEnColaVista
  /** true mientras hay una tanda en marcha: no se puede pedir otro envío. */
  ocupado: boolean
}>()
const emit = defineEmits<{
  /** Enviar solo este (el botón solo existe en los rechazados). */
  reintentar: []
  /** Ya confirmado: quitarlo de la cola. */
  descartar: []
}>()

const confirmando = ref(false)

const rechazado = computed(() => props.movimiento.motivo !== null)

const porQue = computed(() => {
  const m = props.movimiento
  if (m.enviando) return 'Enviando…'
  if (m.motivo !== null) return m.motivo
  if (m.causa === 'sin-respuesta') return 'sin respuesta (lento)'
  if (m.causa === 'respuesta-no-valida') return 'respuesta no válida'
  // Sin causa (nunca intentado o cola con el formato anterior) cuenta como sin conexión
  return 'sin conexión'
})

// La fecha que se confirmó, p. ej. "18 dic 2026"
const fecha = computed(() =>
  new Date(props.movimiento.anio, MESES.indexOf(props.movimiento.mes), props.movimiento.dia)
    .toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' })
)

function confirmarDescarte() {
  confirmando.value = false
  emit('descartar')
}
</script>

<template>
  <li>
    <div class="fila">
      <span class="icono"><AppIcon :name="movimiento.icon" /></span>
      <span class="textos">
        <span class="concepto">{{ movimiento.concepto }}</span>
        <span class="detalle">{{ movimiento.label }} · {{ fecha }}</span>
        <span class="estado" :class="movimiento.enviando ? 'enviando' : rechazado ? 'rechazado' : 'pendiente'">{{ porQue }}</span>
      </span>
      <span class="importe">{{ eurosDeMovimiento(movimiento) }}</span>
    </div>

    <div v-if="confirmando" class="acciones">
      <span class="pregunta">¿Descartar? No se guardará.</span>
      <button type="button" @click="confirmando = false">No</button>
      <button type="button" class="descartar" :disabled="movimiento.enviando" @click="confirmarDescarte">Sí</button>
    </div>
    <div v-else class="acciones">
      <button v-if="rechazado" type="button" class="reintentar" :disabled="ocupado" @click="emit('reintentar')">Reintentar</button>
      <button type="button" class="descartar" :disabled="movimiento.enviando" @click="confirmando = true">Descartar</button>
    </div>
  </li>
</template>

<style scoped src="../../estilos/botones.css"></style>

<style scoped>
li {
  padding: 8px 0 0;
  border-bottom: 1px solid var(--line-suave);
}

.fila,
.acciones {
  display: flex;
  align-items: center;
  gap: 10px;
}

.acciones {
  justify-content: flex-end;
}

.icono {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 36px;
  height: 36px;
  border-radius: 10px;
  background: var(--brand-soft);
  color: var(--brand);
  font-size: 1.25rem;
}

.textos {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  line-height: 1.3;
}

.concepto {
  overflow-wrap: anywhere;
}

.detalle {
  font-size: 0.75rem;
  color: var(--muted);
}

.estado {
  font-size: 0.8rem;
  overflow-wrap: anywhere;
}

.estado.pendiente {
  color: var(--ambar);
}

.estado.rechazado {
  color: var(--rojo-error);
}

.estado.enviando {
  color: var(--brand);
}

.importe {
  font-weight: 600;
  white-space: nowrap;
}

.pregunta {
  flex: 1;
  min-width: 0;
  font-size: 0.8rem;
  color: var(--rojo-error);
}

.acciones button {
  flex-shrink: 0;
  min-width: 44px;
  min-height: 44px;
  padding: 0 8px;
  border: none;
  background: none;
  font-size: 0.85rem;
  font-weight: 600;
  cursor: pointer;
}

.acciones button.reintentar {
  color: var(--brand);
}

.acciones button.descartar {
  color: var(--rojo-error);
}

.acciones button:disabled {
  opacity: 0.4;
  cursor: default;
}
</style>
