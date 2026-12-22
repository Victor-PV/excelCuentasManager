<script setup lang="ts">
// Gráfico de gasto por mes de la vista Año: 12 columnas, cada una un botón que lleva a ese mes.
// Sin librerías. No lleva data-no-deslizar: un toque sin arrastre no cambia de pantalla
// (useDeslizar.ts) y así se puede deslizar sobre él como en el resto de Registros.
import { computed } from 'vue'
import { nombreMes, type MesDelAnio } from '../../calculos'
import { MESES } from '../../config'
import { euros, importeCorto } from '../../formato'

const ALTO_BARRA = 180 // px de la barra del mes con más gasto

const props = defineProps<{
  /** Los 12 meses del año. */
  meses: MesDelAnio[]
  anio: number
}>()
const emit = defineEmits<{
  /** Se ha tocado un mes (0-11). */
  elegir: [mes: number]
}>()

// "Marzo: 312,40 €": lo que lee un lector de pantalla, con la cifra exacta
function etiqueta(m: MesDelAnio, actual: boolean): string {
  const nombre = nombreMes(m.mes)
  const titulo = `${nombre.charAt(0).toUpperCase()}${nombre.slice(1)}`
  if (m.futuro) return `${titulo}: mes futuro`
  const valor = m.gastos === null ? 'sin datos' : euros(m.gastos)
  return `${titulo}: ${valor}${actual ? ', mes en curso' : ''}`
}

const columnas = computed(() => {
  const hoy = new Date()
  // El 0 evita un máximo negativo (y que Math.max de una lista vacía dé -Infinity)
  const maximo = Math.max(0, ...props.meses.map(m => m.gastos ?? 0))
  return props.meses.map(m => {
    const actual = props.anio === hoy.getFullYear() && m.mes === hoy.getMonth()
    return {
      mes: m.mes,
      futuro: m.futuro,
      actual,
      texto: m.futuro ? '' : m.gastos === null ? '—' : importeCorto(m.gastos),
      // null = sin barra. A 0 se ve igualmente una línea (min-height)
      alto: m.gastos === null ? null : maximo > 0 ? Math.round((Math.max(0, m.gastos) / maximo) * ALTO_BARRA) : 0,
      etiqueta: etiqueta(m, actual)
    }
  })
})
</script>

<template>
  <div class="grafico">
    <p class="titulo">Gasto por mes (€)</p>
    <div class="barras">
      <button
        v-for="c in columnas"
        :key="c.mes"
        type="button"
        class="columna"
        :class="{ actual: c.actual }"
        :disabled="c.futuro"
        :aria-label="c.etiqueta"
        :aria-current="c.actual ? 'date' : undefined"
        @click="emit('elegir', c.mes)"
      >
        <span class="valor">{{ c.texto }}</span>
        <span v-if="c.alto !== null" class="barra" :style="{ height: `${c.alto}px` }"></span>
        <span class="nombre-mes">{{ MESES[c.mes] }}</span>
      </button>
    </div>
  </div>
</template>

<style scoped src="../../estilos/registros.css"></style>

<style scoped>
/* El hueco de abajo es para que el botón flotante "Año actual" no tape las columnas */
.grafico {
  margin-top: 12px;
  padding-bottom: 56px;
}

.titulo {
  margin: 0;
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--muted);
}

/* Sobresale 8 px por cada lado: a 360 px de ancho cada mes queda en unos 26 px */
.barras {
  display: flex;
  gap: 2px;
  height: 220px;
  margin: 8px -8px 0;
}

.columna {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  align-items: center;
  gap: 4px;
  padding: 0;
  border: none;
  background: none;
}

.valor,
.nombre-mes {
  font-size: 0.62rem;
  white-space: nowrap;
}

.valor {
  line-height: 14px;
}

.nombre-mes {
  line-height: 16px;
  color: var(--muted);
}

.barra {
  flex-shrink: 0;
  width: 70%;
  min-height: 2px;
  border-radius: 4px 4px 0 0;
  background: var(--grafico-barra);
}

.columna.actual .barra {
  background: var(--brand);
}

.columna.actual .valor,
.columna.actual .nombre-mes {
  color: var(--brand);
  font-weight: 700;
}

.columna:disabled .nombre-mes {
  opacity: 0.4;
}
</style>
