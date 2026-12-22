<script setup lang="ts">
// Rejilla de categorías de gasto. Si todas caben sin scroll se ven todas; si no, las principales
// y el botón "Más".
// MainForm guarda la categoría elegida y si la lista está desplegada, porque este componente
// desaparece al elegir Ingreso o Inversión y no debe olvidarlas.
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import AppIcon from '../AppIcon.vue'
import type { CategoriaVista } from '../../formulario'

const props = defineProps<{
  /** Categorías en el orden del catálogo (las primeras son las más usadas). */
  categorias: CategoriaVista[]
  /** Cuántos bloques opcionales hay encima (ajustes, aviso): al cambiar, se vuelve a medir si caben. */
  bloquesEncima: number
}>()
const categoria = defineModel<string>({ required: true }) // v-model: "value" elegido
const verTodas = defineModel<boolean>('verTodas', { required: true }) // v-model:verTodas: lista desplegada

const NUM_PRINCIPALES = 7 // las que se ven plegadas; con "Más" hacen 8 huecos (2 filas)
const COLUMNAS = 4

// ---- ¿Caben todas sin hacer scroll? ----
// Se mide en vez de usar un alto de pantalla fijo: el espacio real depende del móvil, del tamaño de
// letra del sistema y de lo que haya encima (ajustes, avisos). Con un umbral fijo (840 px) había
// móviles en los que las filas crecían y empujaban el campo Concepto por debajo de la barra.
// Si no caben, se pliega a las principales más el botón "Más".
const caben = ref(true)
const raiz = ref<HTMLElement | null>(null)

async function comprobarSiCaben() {
  caben.value = true // se prueba con todas...
  await nextTick() // ...ya pintadas (antes de que se vean: no hay parpadeo)
  const app = raiz.value?.closest<HTMLElement>('.app')
  const nav = document.querySelector<HTMLElement>('.nav')
  // Con la pantalla Nuevo oculta no se puede medir: se vuelve a comprobar al mostrarla
  if (!app || !nav || app.offsetParent === null) return
  // La pantalla ocupa el alto de la ventana menos la barra inferior; si el contenido la supera, hay scroll
  caben.value = app.offsetHeight <= window.innerHeight - nav.offsetHeight + 1
}

// Se vuelve a medir al cambiar el tamaño de la ventana, el número de categorías o los bloques de
// encima, y cada vez que la pantalla pasa de oculta a visible (el ancho pasa de 0 a algo).
// No se vigila el alto de la pantalla: cambia al plegar o desplegar y se entraría en un bucle.
let anchoPrevio = 0
const observador = new ResizeObserver(([entrada]) => {
  const ancho = entrada?.contentRect.width ?? 0
  if (anchoPrevio === 0 && ancho > 0) comprobarSiCaben()
  anchoPrevio = ancho
})
onMounted(() => {
  window.addEventListener('resize', comprobarSiCaben)
  if (raiz.value) observador.observe(raiz.value)
  comprobarSiCaben()
})
onUnmounted(() => {
  window.removeEventListener('resize', comprobarSiCaben)
  observador.disconnect()
})
watch(() => [props.categorias.length, props.bloquesEncima], comprobarSiCaben)

const listaCompleta = computed(() => verTodas.value || caben.value)
const filasCategorias = computed(() => Math.ceil((listaCompleta.value ? props.categorias.length : NUM_PRINCIPALES + 1) / COLUMNAS))

// Plegada, la lista muestra las principales; si la elegida es otra, ocupa el último hueco
const categoriasVisibles = computed(() => {
  if (listaCompleta.value) return props.categorias
  const principales = props.categorias.slice(0, NUM_PRINCIPALES)
  const elegida = props.categorias.find(c => c.value === categoria.value)
  if (!elegida || principales.includes(elegida)) return principales
  return [...principales.slice(0, -1), elegida]
})

// Filas de abajo arriba: las primeras de la lista (las más usadas) quedan junto al pulgar.
// null es el botón "Más"
const celdas = computed(() => {
  const lista = listaCompleta.value ? categoriasVisibles.value : [...categoriasVisibles.value, null]
  const filas: (typeof lista)[] = []
  for (let i = 0; i < lista.length; i += COLUMNAS) filas.unshift(lista.slice(i, i + COLUMNAS))
  // inicioFila fuerza el salto de línea: la fila de arriba puede estar incompleta
  return filas.flatMap(fila => fila.map((cat, i) => ({ cat, inicioFila: i === 0 })))
})

function elegirCategoria(value: string) {
  categoria.value = value
  verTodas.value = false
}
</script>

<template>
  <div ref="raiz" class="categorias" :style="{ '--filas': filasCategorias }">
    <div class="section-label">Categoría</div>
    <div class="grid">
      <button
        v-for="{ cat, inicioFila } in celdas"
        :key="cat?.value ?? 'mas'"
        type="button"
        class="cat"
        :class="{ on: cat?.value === categoria, 'inicio-fila': inicioFila }"
        @click="cat ? elegirCategoria(cat.value) : (verTodas = true)"
      >
        <AppIcon :name="cat?.icon ?? 'more'" class="cat-icon" />
        <span class="cat-label">{{ cat?.label ?? 'Más' }}</span>
      </button>
    </div>
  </div>
</template>

<style scoped src="../../estilos/botones.css"></style>
<style scoped src="../../estilos/campos.css"></style>

<style scoped>
/* Las categorías crecen para aprovechar el hueco, hasta un máximo por fila */
.categorias {
  margin-top: auto;
  flex: 1 0 auto;
  max-height: calc(var(--filas) * 92px + 40px);
  display: flex;
  flex-direction: column;
}

/* Categorías */
.grid {
  display: grid;
  flex: 1;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  grid-auto-rows: minmax(57px, 1fr);
  gap: 6px;
}

.cat {
  border: 1px solid var(--line-suave);
  background: var(--superficie);
  border-radius: 10px;
  padding: 6px 2px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  cursor: pointer;
}

.cat-icon {
  font-size: 1.5rem;
  color: var(--brand);
}

.cat-label {
  font-size: 0.7rem;
  line-height: 1.2;
  text-align: center;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 100%;
}

.cat.inicio-fila {
  grid-column-start: 1;
}

.cat.on {
  background: var(--brand-fondo);
  border-color: var(--brand-fondo);
  color: var(--sobre-color);
}

.cat.on .cat-icon {
  color: var(--sobre-color);
}

/* En pantallas bajas se aprietan los espacios para que quepa todo */
@media (max-height: 700px) {
  .grid {
    grid-auto-rows: minmax(52px, 1fr);
  }
}
</style>
