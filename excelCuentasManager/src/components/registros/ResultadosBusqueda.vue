<script setup lang="ts">
// Resultados de la búsqueda: resumen (o mensaje de ayuda / sin resultados) y la lista por meses,
// con lo encontrado resaltado. Tocar un resultado avisa a RegistrosView.
import { computed } from 'vue'
import AppIcon from '../AppIcon.vue'
import { MINIMO_LETRAS, partirCoincidencia, type GrupoMes } from '../../busqueda'
import { nombreMes } from '../../calculos'
import { euros, eurosDeMovimiento } from '../../formato'
import type { MovimientoVista } from '../../registros'

const props = defineProps<{
  /** Año en el que se busca. */
  anio: number
  /** true si no hay datos de ese año. */
  sinDatos: boolean
  /** true mientras se descarga el año. */
  cargando: boolean
  /** Lo escrito, tal cual. */
  texto: string
  /** Lo escrito, normalizado. */
  consulta: string
  /** false si faltan letras para buscar. */
  suficiente: boolean
  /** Número de resultados. */
  numero: number
  /** Su suma; null si mezcla tipos. */
  suma: number | null
  /** Resultados por mes, del más reciente al más antiguo. */
  grupos: GrupoMes[]
}>()
const emit = defineEmits<{
  /** Se ha tocado un resultado. */
  elegir: [movimiento: MovimientoVista]
}>()

const mensaje = computed(() => {
  if (props.sinDatos) return props.cargando ? 'Cargando…' : `No hay datos de ${props.anio}`
  if (!props.suficiente) return `Escribe al menos ${MINIMO_LETRAS} caracteres para buscar en ${props.anio}`
  if (!props.numero) return `Ningún movimiento de ${props.anio} contiene «${props.texto.trim()}»`
  const cuantos = props.numero === 1 ? '1 resultado' : `${props.numero} resultados`
  const suma = props.suma === null ? '' : ` · ${euros(props.suma)}`
  return `${cuantos} en ${props.anio}${suma}`
})

const secciones = computed(() => props.grupos.map(g => {
  const nombre = nombreMes(g.mes)
  return {
    mes: g.mes,
    titulo: `${nombre.charAt(0).toUpperCase()}${nombre.slice(1)}`,
    suma: g.suma,
    filas: g.movimientos.map(m => ({
      movimiento: m,
      // Un concepto vacío (fila escrita a mano en la hoja) se muestra con el nombre de la categoría
      partes: partirCoincidencia(m.concepto.trim() || m.label, props.consulta),
      cuando: m.dia === null ? 'Sin día' : `${m.dia} ${m.mes.toLowerCase()}`
    }))
  }
}))
</script>

<template>
  <div>
    <!-- Siempre el mismo elemento, para que los lectores de pantalla anuncien los cambios -->
    <p class="mensaje" :class="{ vacio: !numero }" aria-live="polite">{{ mensaje }}</p>
    <section v-for="s in secciones" :key="s.mes">
      <h3>
        <span>{{ s.titulo }}</span>
        <span v-if="s.suma !== null">{{ euros(s.suma) }}</span>
      </h3>
      <ul>
        <li v-for="r in s.filas" :key="r.movimiento.clave">
          <button type="button" @click="emit('elegir', r.movimiento)">
            <span class="icono"><AppIcon :name="r.movimiento.icon" /></span>
            <span class="textos">
              <span class="concepto">{{ r.partes[0] }}<mark v-if="r.partes[1]">{{ r.partes[1] }}</mark>{{ r.partes[2] }}</span>
              <span class="detalle">{{ r.cuando }} · {{ r.movimiento.label }}</span>
            </span>
            <span class="importe" :class="{ bueno: r.movimiento.clase === 'ingreso' }">{{ eurosDeMovimiento(r.movimiento) }}</span>
          </button>
        </li>
      </ul>
    </section>
  </div>
</template>

<style scoped src="../../estilos/tonos.css"></style>

<style scoped>
.mensaje {
  margin: 8px 0 0;
  font-size: 0.8rem;
  color: var(--muted);
  overflow-wrap: anywhere;
}

.mensaje.vacio {
  margin: 32px 0;
  text-align: center;
  font-size: 1rem;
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

button {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  min-height: 52px;
  padding: 4px 0;
  border: none;
  background: none;
  color: inherit;
  font-family: inherit;
  font-size: 1rem;
  text-align: left;
  cursor: pointer;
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

mark {
  border-radius: 3px;
  background: var(--brand-soft);
  color: var(--brand-resalte-texto);
  font-weight: 700;
}

.detalle {
  font-size: 0.75rem;
  color: var(--muted);
}

.importe {
  font-weight: 600;
  white-space: nowrap;
}
</style>
