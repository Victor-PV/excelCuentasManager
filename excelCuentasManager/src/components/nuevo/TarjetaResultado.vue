<script setup lang="ts">
// Tarjeta flotante con el resultado del envío (verde si se ha guardado, roja si no, azul si se ha
// quedado en el móvil). No bloquea el formulario. Los datos y el cierre están en useResultado.ts.
// Va en body (Teleport), para que se vea aunque se cambie de pantalla mientras se envía. Además,
// dentro de una pantalla que se está deslizando (transform), position: fixed no iría fijo a la ventana.
import AppIcon from '../AppIcon.vue'
import type { EstadoResultado } from '../../composables/useResultado'
import type { CategoriaVista } from '../../formulario'

defineProps<{
  /** Si la tarjeta se ve. */
  visible: boolean
  /** Guardado en la hoja, error o guardado en el móvil. */
  estado: EstadoResultado
  /** Con éxito es el título; con error, el motivo; en el móvil, la explicación. */
  mensaje: string
  /** Si se muestran los datos del movimiento (no, p. ej., con una cantidad no válida). */
  conDatos: boolean
  /** Cantidad ya con formato, sin el símbolo €. */
  cantidad: string
  concepto: string
  /** Fecha ya con formato. */
  fecha: string
  /** Texto "tipoGasto", que se muestra si no hay categoría. */
  tipoGasto: string
  /** Categoría, si se reconoce. */
  categoria?: CategoriaVista
}>()
const emit = defineEmits<{
  /** Se ha pulsado la X. */
  cerrar: []
}>()
</script>

<template>
  <Teleport to="body">
  <Transition name="aviso">
    <div v-if="visible" class="result" :class="estado" :role="estado === 'err' ? 'alert' : 'status'">
      <span class="result-icon"><AppIcon :name="estado === 'ok' ? 'check' : estado === 'movil' ? 'movil' : 'alert'" /></span>
      <div class="result-body">
        <span class="result-title">{{ estado === 'ok' ? mensaje : estado === 'movil' ? 'Guardado en el móvil' : 'No se ha podido guardar' }}</span>
        <span v-if="estado !== 'ok'" class="result-reason">{{ mensaje }}</span>
        <span v-if="conDatos" class="result-amount">{{ cantidad }} €</span>
        <span v-if="conDatos" class="result-concept">{{ concepto }}</span>
        <span v-if="conDatos" class="result-tags">
          <span class="tag">
            <AppIcon v-if="categoria" :name="categoria.icon" />
            {{ categoria?.label ?? tipoGasto }}
          </span>
          <span class="tag"><AppIcon name="calendar" />{{ fecha }}</span>
        </span>
      </div>
      <button type="button" class="result-close" aria-label="Cerrar" @click="emit('cerrar')"><AppIcon name="close" /></button>
    </div>
  </Transition>
  </Teleport>
</template>

<style scoped src="../../estilos/botones.css"></style>
<style scoped src="../../estilos/tarjeta.css"></style>

<style scoped>
/* Resultado: aviso flotante arriba, para no mover los controles ni taparlos */
.result {
  position: fixed;
  top: calc(8px + env(safe-area-inset-top));
  left: 50%;
  transform: translateX(-50%);
  z-index: 10;
  width: min(448px, calc(100% - 32px));
  box-sizing: border-box;
  /* Verde; .err cambia los mismos tonos a rojo */
  --tono: #2e7d32;
  --tono-fondo: rgba(190, 233, 193, 0.55);
  --tono-borde: #5fae64;
  --tono-texto: #0f3d14;
  display: flex;
  align-items: flex-start;
  gap: 14px;
  padding: 16px;
  color: var(--tono-texto);
  background: var(--tono-fondo);
  /* Deja entrever lo de detrás; el desenfoque justo para que el texto se lea */
  -webkit-backdrop-filter: blur(3px);
  backdrop-filter: blur(3px);
  border: 1.5px solid var(--tono-borde);
  border-radius: 18px;
  box-shadow: 0 12px 32px rgba(26, 39, 68, 0.2);
}

.result.err {
  --tono: #b3261e;
  --tono-fondo: rgba(252, 198, 194, 0.55);
  --tono-borde: #dc7a73;
  --tono-texto: #5c110c;
}

.result.movil {
  --tono: var(--brand);
  --tono-fondo: rgba(185, 222, 236, 0.6);
  --tono-borde: #4f9db6;
  --tono-texto: #08394a;
}

.result-icon {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 44px;
  height: 44px;
  border-radius: 50%;
  background: var(--tono);
  color: #ffffff;
  font-size: 1.6rem;
}

.result-body {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.result-title {
  font-size: 1rem;
  font-weight: 600;
}

.result-reason {
  font-size: 0.95rem;
  overflow-wrap: anywhere;
}

.result-close {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 44px;
  height: 44px;
  margin: -8px -8px 0 0;
  padding: 0;
  border: none;
  background: none;
  font-size: 1.3rem;
  cursor: pointer;
}

.aviso-enter-active,
.aviso-leave-active {
  transition: opacity 0.25s ease, transform 0.25s ease;
}

.aviso-enter-from,
.aviso-leave-to {
  opacity: 0;
  transform: translate(-50%, -16px);
}

@media (prefers-reduced-motion: reduce) {
  .aviso-enter-active,
  .aviso-leave-active {
    transition: none;
  }
}
</style>
