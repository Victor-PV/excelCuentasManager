<script setup lang="ts">
// Movimientos del mes mostrado que aún no están en la hoja (pendientes o rechazados). Van aparte
// de la lista porque no cuentan en ningún total. Recibe solo los del mes.
import AppIcon from '../AppIcon.vue'
import type { MovimientoEnColaVista } from '../../composables/useCola'
import { eurosDeMovimiento } from '../../formato'

defineProps<{
  /** Movimientos de la cola del año y mes mostrados. */
  movimientos: MovimientoEnColaVista[]
}>()
</script>

<template>
  <section v-if="movimientos.length">
    <h3>
      <span>Sin guardar en la hoja</span>
      <span>No cuentan en los totales</span>
    </h3>
    <ul>
      <li v-for="m in movimientos" :key="m.id">
        <span class="icono"><AppIcon :name="m.icon" /></span>
        <span class="textos">
          <span class="concepto">{{ m.concepto }}</span>
          <span class="categoria">{{ m.label }} · {{ m.dia }} {{ m.mes.toLowerCase() }}</span>
          <span class="marca" :class="{ malo: m.motivo !== null && !m.enviando }">
            <AppIcon :name="m.motivo !== null && !m.enviando ? 'alert' : 'reloj'" />
            {{ m.enviando ? 'Enviando…' : m.motivo === null ? 'Pendiente' : 'No guardado' }}
          </span>
        </span>
        <span class="importe">{{ eurosDeMovimiento(m) }}</span>
      </li>
    </ul>
  </section>
</template>

<style scoped>
h3 {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  margin: 14px 0 4px;
  padding-bottom: 4px;
  border-bottom: 1px dashed var(--line);
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--muted);
}

h3 span:last-child {
  font-weight: 400;
}

ul {
  list-style: none;
  margin: 0;
  padding: 0;
}

li {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 52px;
  padding: 4px 0;
}

.icono {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 36px;
  height: 36px;
  border: 1px dashed var(--line);
  border-radius: 10px;
  box-sizing: border-box;
  color: var(--muted);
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

.categoria {
  font-size: 0.75rem;
  color: var(--muted);
}

.marca {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--brand);
}

.marca.malo {
  color: var(--rojo);
}

.importe {
  font-weight: 600;
  white-space: nowrap;
  color: var(--muted);
}
</style>
