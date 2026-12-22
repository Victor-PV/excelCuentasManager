<script setup lang="ts">
import { computed, ref } from 'vue'
import AppIcon from './AppIcon.vue'
import { catalogoActual } from '../catalogo'
import { FILTRO_GASTOS, infoTipo } from '../categorias'
import type { IconName } from '../icons'
import { euros, type ResumenCategoria } from '../registros'

const props = defineProps<{
  seleccion: string[] // vacía = "Todos"
  otras: { value: string; label: string; icon: IconName }[] // ingresos e inversión del mes
  gastos: ResumenCategoria[] // categorías de gasto del mes
  numero: number
  total: number | null // null si lo filtrado mezcla tipos: no se muestra suma
}>()
const emit = defineEmits<{ 'update:seleccion': [valor: string[]] }>()

const abierto = ref(false)
const boton = ref<HTMLButtonElement | null>(null)
const altoMaximo = ref('')

function alternarPanel() {
  if (abierto.value) {
    abierto.value = false
    return
  }
  // El desplegable llega como mucho hasta la barra inferior
  const abajo = boton.value?.getBoundingClientRect().bottom ?? 0
  altoMaximo.value = `calc(100dvh - ${Math.round(abajo)}px - var(--nav-alto) - 12px)`
  abierto.value = true
}

const texto = computed(() => {
  if (!props.seleccion.length) return 'Todos'
  const nombres = props.seleccion.map(v => v === FILTRO_GASTOS ? 'Gastos' : infoTipo(v, catalogoActual.value).label)
  const juntos = nombres.join(', ')
  return nombres.length === 1 || juntos.length <= 22 ? juntos : `${nombres.length} categorías`
})

function gastoMarcado(value: string): boolean {
  return props.seleccion.includes(value) || props.seleccion.includes(FILTRO_GASTOS)
}

function alternar(value: string) {
  let actual = props.seleccion
  // Al tocar una categoría con "Gastos" puesto, se pasa a la lista de categorías del mes
  if (actual.includes(FILTRO_GASTOS) && props.gastos.some(g => g.value === value)) {
    actual = [...actual.filter(v => v !== FILTRO_GASTOS), ...props.gastos.map(g => g.value)]
  }
  emit('update:seleccion', actual.includes(value) ? actual.filter(v => v !== value) : [...actual, value])
}
</script>

<template>
  <div class="filtro">
    <div class="linea">
      <button
        ref="boton"
        type="button"
        class="boton"
        :class="{ on: seleccion.length > 0 }"
        :aria-expanded="abierto"
        @click="alternarPanel"
      >
        <AppIcon name="filter" />
        <span class="texto">{{ texto }}</span>
        <AppIcon name="chevronDown" />
      </button>
      <span class="resumen">{{ numero }} mov.<template v-if="total !== null"> · {{ euros(total) }}</template></span>
    </div>

    <template v-if="abierto">
      <div class="fondo" data-no-deslizar @click="abierto = false"></div>
      <div class="panel" data-no-deslizar :style="{ maxHeight: altoMaximo }">
        <div class="opciones">
          <button type="button" role="checkbox" class="opcion" :aria-checked="seleccion.length === 0" @click="emit('update:seleccion', [])">
            <span class="casilla"><AppIcon name="check" /></span>
            <span class="nombre">Todos</span>
          </button>

          <template v-if="otras.length">
            <hr />
            <button
              v-for="o in otras"
              :key="o.value"
              type="button"
              role="checkbox"
              class="opcion"
              :aria-checked="seleccion.includes(o.value)"
              @click="alternar(o.value)"
            >
              <span class="casilla"><AppIcon name="check" /></span>
              <AppIcon :name="o.icon" class="opcion-icono" />
              <span class="nombre">{{ o.label }}</span>
            </button>
          </template>

          <template v-if="gastos.length">
            <hr />
            <div class="titulo">Gastos</div>
            <button
              v-for="g in gastos"
              :key="g.value"
              type="button"
              role="checkbox"
              class="opcion"
              :aria-checked="gastoMarcado(g.value)"
              @click="alternar(g.value)"
            >
              <span class="casilla"><AppIcon name="check" /></span>
              <AppIcon :name="g.icon" class="opcion-icono" />
              <span class="nombre">{{ g.label }}</span>
              <span class="numero">{{ g.numero }}</span>
            </button>
          </template>
        </div>

        <div class="pie">
          <button type="button" @click="emit('update:seleccion', [])">Quitar filtro</button>
          <button type="button" class="listo" @click="abierto = false">Listo</button>
        </div>
      </div>
    </template>
  </div>
</template>

<style scoped>
button {
  font-family: inherit;
  color: inherit;
  cursor: pointer;
}

.filtro {
  position: relative;
  margin-top: 10px;
}

.linea {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.boton {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  min-height: 44px;
  padding: 0 12px;
  border: 1px solid var(--line);
  border-radius: 999px;
  background: #ffffff;
  font-size: 0.9rem;
}

.boton.on {
  border-color: var(--brand);
  background: var(--brand-soft);
  color: var(--brand);
  font-weight: 600;
}

.texto {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.resumen {
  flex-shrink: 0;
  font-size: 0.8rem;
  color: var(--muted);
}

/* Capa invisible: tocar fuera cierra */
.fondo {
  position: fixed;
  inset: 0;
  z-index: 5;
}

.panel {
  position: absolute;
  top: calc(100% + 4px);
  left: 0;
  z-index: 6;
  width: min(100%, 320px);
  min-height: 220px;
  display: flex;
  flex-direction: column;
  border: 1px solid var(--line);
  border-radius: 12px;
  background: #ffffff;
  box-shadow: 0 12px 32px rgba(26, 39, 68, 0.2);
}

.opciones {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 4px 0;
}

.opcion {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  min-height: 44px;
  padding: 0 12px;
  border: none;
  background: none;
  font-size: 0.95rem;
  text-align: left;
}

.casilla {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 18px;
  height: 18px;
  border: 1.5px solid var(--line);
  border-radius: 5px;
  color: transparent;
  font-size: 0.9rem;
}

.opcion[aria-checked='true'] .casilla {
  border-color: var(--brand);
  background: var(--brand);
  color: #ffffff;
}

.opcion-icono {
  color: var(--brand);
  font-size: 1.2rem;
}

.nombre {
  flex: 1;
  min-width: 0;
  overflow-wrap: anywhere;
}

.numero,
.titulo {
  font-size: 0.8rem;
  color: var(--muted);
}

.titulo {
  padding: 4px 12px;
  font-weight: 600;
}

hr {
  margin: 4px 0;
  border: none;
  border-top: 1px solid #e3e6eb;
}

.pie {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  padding: 6px 8px;
  border-top: 1px solid #e3e6eb;
}

.pie button {
  min-height: 44px;
  padding: 0 14px;
  border: none;
  border-radius: 10px;
  background: none;
  font-weight: 600;
}

.pie .listo {
  background: var(--brand);
  color: #ffffff;
}
</style>
