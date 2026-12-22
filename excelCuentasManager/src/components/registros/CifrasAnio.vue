<script setup lang="ts">
// Cifras del año (Gastado, Media al mes, Ahorrado y Mes más caro). Ocupan el sitio de las
// tarjetas del mes y de la línea de balance. Solo informan: no se tocan.
import { computed } from 'vue'
import { nombreMes, type ResumenAnual } from '../../calculos'
import { euros } from '../../formato'

const props = defineProps<{
  resumen: ResumenAnual
  anio: number
  /** true si no hay datos del año: se muestra "—". */
  sinDatos: boolean
}>()

const media = computed(() => (props.resumen.media === null ? '—' : euros(props.resumen.media)))

const detalleMedia = computed(() => {
  const n = props.resumen.mesesConDatos
  if (n === 0) return 'sin datos'
  return n === 1 ? 'de 1 mes' : `de ${n} meses`
})

const tonoAhorrado = computed(() => {
  if (props.sinDatos || props.resumen.ahorrado === 0) return ''
  return props.resumen.ahorrado < 0 ? 'malo' : 'bueno'
})
</script>

<template>
  <div class="tarjetas">
    <div class="tarjeta">
      <span class="tarjeta-label">Gastado</span>
      <span class="tarjeta-total">{{ sinDatos ? '—' : euros(resumen.gastado) }}</span>
      <span v-if="!sinDatos" class="tarjeta-cambio neutro">en {{ anio }}</span>
    </div>
    <div class="tarjeta">
      <span class="tarjeta-label">Media al mes</span>
      <span class="tarjeta-total">{{ sinDatos ? '—' : media }}</span>
      <span v-if="!sinDatos" class="tarjeta-cambio neutro">{{ detalleMedia }}</span>
    </div>
    <div class="tarjeta">
      <span class="tarjeta-label">Ahorrado</span>
      <span class="tarjeta-total" :class="tonoAhorrado">{{ sinDatos ? '—' : euros(resumen.ahorrado) }}</span>
      <span v-if="!sinDatos" class="tarjeta-cambio neutro">{{ resumen.hayIngresos ? 'ingresos − gastos' : 'sin ingresos' }}</span>
    </div>
  </div>

  <p v-if="!sinDatos" class="caro">
    <span>Mes más caro: {{ resumen.mesMasCaro ? nombreMes(resumen.mesMasCaro.mes) : '—' }}</span>
    <span v-if="resumen.mesMasCaro">{{ euros(resumen.mesMasCaro.gastos) }}</span>
  </p>
</template>

<style scoped src="../../estilos/tonos.css"></style>

<style scoped src="../../estilos/tarjetas-resumen.css"></style>

<style scoped>
.caro {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  margin: 6px 2px 0;
  font-size: 0.72rem;
  line-height: 18px;
  color: var(--muted);
}
</style>
