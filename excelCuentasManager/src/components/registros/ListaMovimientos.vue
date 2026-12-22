<script setup lang="ts">
// Lista de movimientos del mes agrupados por día, lo más reciente arriba, con el total de gastos
// de cada día. Recibe los movimientos ya filtrados.
import { computed } from 'vue'
import AppIcon from '../AppIcon.vue'
import { euros, eurosDeMovimiento } from '../../formato'
import { sumar, type MovimientoVista } from '../../registros'

const props = defineProps<{
  /** Movimientos a mostrar, todos del mismo mes. */
  movimientos: MovimientoVista[]
  /** Año y mes (0-11) mostrados; sirven para saber el día de la semana. */
  anio: number
  mes: number
  /** true si encima hay movimientos sin guardar: no se dice "No hay movimientos". */
  ocultarVacio?: boolean
}>()

// "Jueves 18"; si el día no existe en el mes, solo el número
function tituloDia(dia: number | null): string {
  if (dia === null) return 'Sin día'
  const fecha = new Date(props.anio, props.mes, dia)
  if (fecha.getMonth() !== props.mes || fecha.getDate() !== dia) return String(dia)
  const nombre = fecha.toLocaleDateString('es-ES', { weekday: 'long' })
  return `${nombre.charAt(0).toUpperCase()}${nombre.slice(1)} ${dia}`
}

// Lo más reciente arriba y "Sin día" al final
const grupos = computed(() => {
  const porDia = new Map<number | null, MovimientoVista[]>()
  for (const m of props.movimientos) {
    const grupo = porDia.get(m.dia)
    if (grupo) grupo.push(m)
    else porDia.set(m.dia, [m])
  }
  return [...porDia]
    .sort(([a], [b]) => (a === null ? 1 : b === null ? -1 : b - a))
    .map(([dia, lista]) => {
      const gastos = lista.filter(m => m.clase === 'gasto')
      return {
        dia,
        titulo: tituloDia(dia),
        // Dentro del día, al revés que en la hoja: lo último apuntado arriba
        filas: [...lista].reverse(),
        gastos: gastos.length ? sumar(gastos) : null
      }
    })
})
</script>

<template>
  <div>
    <p v-if="!grupos.length && !ocultarVacio" class="vacio">No hay movimientos</p>
    <section v-for="g in grupos" :key="g.dia ?? 'sin-dia'">
      <h3>
        <span>{{ g.titulo }}</span>
        <span v-if="g.gastos !== null">{{ euros(g.gastos) }}</span>
      </h3>
      <ul>
        <li v-for="m in g.filas" :key="m.clave">
          <span class="icono"><AppIcon :name="m.icon" /></span>
          <span class="textos">
            <span class="concepto">{{ m.concepto }}</span>
            <span class="categoria">{{ m.label }}</span>
          </span>
          <span class="importe" :class="{ ingreso: m.clase === 'ingreso' }">{{ eurosDeMovimiento(m) }}</span>
        </li>
      </ul>
    </section>
  </div>
</template>

<style scoped>
.vacio {
  margin: 32px 0;
  text-align: center;
  color: var(--muted);
}

h3 {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  margin: 14px 0 4px;
  padding-bottom: 4px;
  border-bottom: 1px solid var(--line-suave);
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--muted);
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

.categoria {
  font-size: 0.75rem;
  color: var(--muted);
}

.importe {
  font-weight: 600;
  white-space: nowrap;
}

.importe.ingreso {
  color: var(--verde);
}
</style>
