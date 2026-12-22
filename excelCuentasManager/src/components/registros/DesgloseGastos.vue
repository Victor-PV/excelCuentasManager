<script setup lang="ts">
// Desglose de gastos del mes por categoría, de mayor a menor, con porcentaje, barra y un chip
// con la variación frente al mes anterior.
import { computed } from 'vue'
import AppIcon from '../AppIcon.vue'
import { euros } from '../../formato'
import type { ResumenCategoria } from '../../registros'

const props = defineProps<{
  /** Categorías de gasto con movimientos en el mes. */
  categorias: ResumenCategoria[]
  /** Total de gastos del mes (el 100 %). */
  total: number
}>()
const emit = defineEmits<{
  /** Se ha tocado una categoría (su "value"), para filtrar por ella. */
  elegir: [value: string]
}>()

const filas = computed(() =>
  [...props.categorias]
    .sort((a, b) => b.total - a.total)
    .map(c => {
      const parte = props.total > 0 ? (c.total / props.total) * 100 : 0
      // El ancho se limita a 0-100: con devoluciones (importes negativos) la parte puede salirse
      return { ...c, porcentaje: Math.round(parte), ancho: Math.min(100, Math.max(0, parte)) }
    })
)
</script>

<template>
  <div class="desglose">
    <p v-if="!filas.length" class="vacio">No hay gastos este mes</p>
    <button v-for="f in filas" :key="f.value" type="button" class="fila" @click="emit('elegir', f.value)">
      <span class="cabecera">
        <AppIcon :name="f.icon" class="icono" />
        <span class="nombre">{{ f.label }}</span>
        <span v-if="f.comparacion" class="chip" :class="f.comparacion.tono">{{ f.comparacion.texto }}</span>
        <span class="porcentaje">{{ f.porcentaje }} %</span>
        <span class="importe">{{ euros(f.total) }}</span>
      </span>
      <span class="barra"><span :style="{ width: `${f.ancho}%` }"></span></span>
    </button>
  </div>
</template>

<style scoped src="../../estilos/tonos.css"></style>

<style scoped>
.chip {
  flex-shrink: 0;
  padding: 0 6px;
  border-radius: 8px;
  background: var(--carril);
  font-size: 0.7rem;
  line-height: 16px;
  white-space: nowrap;
}

.chip.bueno {
  background: var(--verde-suave);
}

.chip.malo {
  background: var(--rojo-suave);
}

.desglose {
  margin-top: 10px;
}

.vacio {
  margin: 32px 0;
  text-align: center;
  color: var(--muted);
}

.fila {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 6px;
  width: 100%;
  min-height: 52px;
  padding: 8px 0;
  border: none;
  background: none;
  color: inherit;
  font-family: inherit;
  font-size: 0.95rem;
  text-align: left;
  cursor: pointer;
}

.cabecera {
  display: flex;
  align-items: center;
  gap: 8px;
}

.icono {
  color: var(--brand);
  font-size: 1.25rem;
}

.nombre {
  flex: 1;
  min-width: 0;
  overflow-wrap: anywhere;
}

.porcentaje {
  font-size: 0.8rem;
  color: var(--muted);
}

.importe {
  font-weight: 600;
  white-space: nowrap;
}

.barra {
  display: block;
  height: 6px;
  border-radius: 3px;
  background: var(--carril);
  overflow: hidden;
}

.barra span {
  display: block;
  height: 100%;
  background: var(--brand);
}
</style>
