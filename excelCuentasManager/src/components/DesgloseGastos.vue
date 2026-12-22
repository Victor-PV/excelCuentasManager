<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from './AppIcon.vue'
import { euros, type ResumenCategoria } from '../registros'

const props = defineProps<{
  categorias: ResumenCategoria[]
  total: number // total de gastos del mes
}>()
const emit = defineEmits<{ elegir: [value: string] }>()

const filas = computed(() =>
  [...props.categorias]
    .sort((a, b) => b.total - a.total)
    .map(c => {
      const parte = props.total > 0 ? (c.total / props.total) * 100 : 0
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
        <span class="porcentaje">{{ f.porcentaje }} %</span>
        <span class="importe">{{ euros(f.total) }}</span>
      </span>
      <span class="barra"><span :style="{ width: `${f.ancho}%` }"></span></span>
    </button>
  </div>
</template>

<style scoped>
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
  background: #f0f2f5;
  overflow: hidden;
}

.barra span {
  display: block;
  height: 100%;
  background: var(--brand);
}
</style>
