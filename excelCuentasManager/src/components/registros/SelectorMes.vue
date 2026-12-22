<script setup lang="ts">
// Selector de mes (‹ Mes Año ›) fijo abajo, sobre la barra de pantallas, para usarlo con el
// pulgar; en la vista Año y al buscar es de año (‹ Año ›). Incluye el botón flotante "Mes actual" ("Año
// actual" en la vista Año). No cambia nada: avisa a RegistrosView.
import AppIcon from '../AppIcon.vue'

const NOMBRES_MES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre']

defineProps<{
  anio: number
  /** 0-11 */
  mes: number
  /** Si es false se muestra el botón para volver a hoy. Con soloAnio se refiere al año. */
  enMesActual: boolean
  /** true en la vista Año y al buscar: se muestra solo el año y las flechas son de año. */
  soloAnio: boolean
}>()
const emit = defineEmits<{
  /** Avanzar (1) o retroceder (-1) un mes, o un año si soloAnio. */
  mover: [paso: number]
  /** Volver al mes de hoy. */
  mesActual: []
}>()
</script>

<template>
  <div class="meses">
    <Transition name="flotante">
      <button v-if="!enMesActual" type="button" class="volver-hoy" @click="emit('mesActual')">
        <AppIcon name="calendar" />{{ soloAnio ? 'Año actual' : 'Mes actual' }}
      </button>
    </Transition>
    <button type="button" class="icon-btn" :aria-label="soloAnio ? 'Año anterior' : 'Mes anterior'" @click="emit('mover', -1)"><AppIcon name="chevronLeft" /></button>
    <span aria-live="polite">{{ soloAnio ? anio : `${NOMBRES_MES[mes]} ${anio}` }}</span>
    <button type="button" class="icon-btn" :aria-label="soloAnio ? 'Año siguiente' : 'Mes siguiente'" @click="emit('mover', 1)"><AppIcon name="chevronRight" /></button>
  </div>
</template>

<style scoped src="../../estilos/registros.css"></style>

<style scoped>
.meses {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

/* Selector de mes: abajo y fijo sobre la barra de pantallas, como la barra de guardar de Nuevo */
.meses {
  position: sticky;
  bottom: var(--nav-alto);
  z-index: 4; /* por debajo del desplegable del filtro */
  margin: auto -16px -16px; /* margin-top auto: pegado abajo aunque haya poco contenido */
  padding: 6px 16px;
  background: var(--fondo);
  border-top: 1px solid var(--line-suave);
  font-weight: 600;
}

/* Flotante sobre la barra de meses, abajo a la derecha */
.volver-hoy {
  position: absolute;
  right: 16px;
  bottom: calc(100% + 12px);
  display: flex;
  align-items: center;
  gap: 6px;
  min-height: 44px;
  padding: 0 16px;
  border: none;
  border-radius: 22px;
  background: var(--brand-fondo);
  color: var(--sobre-color);
  font-size: 0.9rem;
  font-weight: 600;
  box-shadow: 0 2px 8px var(--sombra-boton);
}

.volver-hoy:active {
  background: var(--brand-fondo-activo);
}

.flotante-enter-active,
.flotante-leave-active {
  transition: opacity 0.2s ease, transform 0.2s ease;
}

.flotante-enter-from,
.flotante-leave-to {
  opacity: 0;
  transform: translateY(8px);
}

@media (prefers-reduced-motion: reduce) {
  .flotante-enter-active,
  .flotante-leave-active {
    transition: none;
  }
}
</style>
