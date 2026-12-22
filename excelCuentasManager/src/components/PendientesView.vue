<script setup lang="ts">
// Pantalla "Pendientes": lo que no consta que esté en la hoja. Rechazados arriba ("No guardados") y
// pendientes de enviar debajo, cada grupo en el orden de la cola. Reintentar y descartar. Los datos
// salen de composables/useCola.ts y cada fila es components/cola/ItemCola.vue. Lo que el formulario
// está enviando en ese momento no aparece. Expone enfocar() para quien llega desde la franja "Ver".
import { computed, ref, watch } from 'vue'
import AppIcon from './AppIcon.vue'
import ItemCola from './cola/ItemCola.vue'
import { useCola } from '../composables/useCola'
import { CLAVE_TOKEN } from '../config'

const props = defineProps<{
  /** true cuando esta pantalla está a la vista (siempre existe, solo se oculta). */
  activa: boolean
}>()

const { movimientosEnCola, enviando, enLinea, ultimoFallo, reintentar, reintentarUno, descartar } = useCola()

const sinToken = ref(false)
const titulo = ref<HTMLElement | null>(null)

const grupos = computed(() =>
  [
    { titulo: 'No guardados', lista: movimientosEnCola.value.filter(m => m.motivo !== null) },
    { titulo: 'Pendientes de enviar', lista: movimientosEnCola.value.filter(m => m.motivo === null) }
  ].filter(g => g.lista.length)
)

// La línea bajo la cabecera; con solo rechazados y red no hay nada que decir
const estado = computed(() => {
  const hayPendientes = movimientosEnCola.value.some(m => m.motivo === null)
  if (enviando.value) return 'Enviando…'
  if (!enLinea.value) return hayPendientes ? 'Sin conexión · se enviarán solos al volver la red' : 'Sin conexión'
  if (ultimoFallo.value) return `No se ha podido enviar: ${ultimoFallo.value}`
  return hayPendientes ? 'Se enviarán solos' : ''
})

// Sin token la tanda no haría nada: se dice por qué
function conToken(accion: () => void) {
  sinToken.value = !localStorage.getItem(CLAVE_TOKEN)
  if (!sinToken.value) accion()
}

// Al salir y volver, el aviso del token puede estar ya resuelto
watch(() => props.activa, () => {
  sinToken.value = false
})

// preventScroll: la pantalla todavía está entrando desde un lado
defineExpose({ enfocar: () => titulo.value?.focus({ preventScroll: true }) })
</script>

<template>
  <main class="pendientes">
    <header class="top">
      <h2 ref="titulo" tabindex="-1">Pendientes</h2>
      <button
        v-if="movimientosEnCola.length"
        type="button"
        class="todo"
        :disabled="enviando"
        @click="conToken(reintentar)"
      ><AppIcon name="refresh" />Reintentar todo</button>
    </header>

    <template v-if="movimientosEnCola.length">
      <p v-if="estado" class="conexion" role="status">{{ estado }}</p>
      <p v-if="sinToken" class="aviso" role="alert">Falta el token: guárdalo en Ajustes.</p>

      <section v-for="g in grupos" :key="g.titulo">
        <h3>{{ g.titulo }} · {{ g.lista.length }}</h3>
        <ul>
          <ItemCola
            v-for="m in g.lista"
            :key="m.id"
            :movimiento="m"
            :ocupado="enviando"
            @reintentar="conToken(() => reintentarUno(m.id))"
            @descartar="descartar(m.id)"
          />
        </ul>
      </section>
    </template>

    <div v-else class="vacia">
      <span class="hecho"><AppIcon name="check" /></span>
      <p class="principal">Todo está guardado en la hoja</p>
      <p>Aquí aparecerá lo que se apunte sin conexión o no se pueda guardar.</p>
    </div>
  </main>
</template>

<style scoped src="../estilos/botones.css"></style>

<style scoped>
.pendientes {
  flex: 1;
  width: 100%;
  max-width: 480px;
  min-width: 300px;
  margin: 0 auto;
  padding: calc(8px + env(safe-area-inset-top)) 16px 16px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  text-align: left;
  color: var(--ink);
  background: var(--fondo);
}

.top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

h2 {
  margin: 0;
  color: var(--brand);
  font-size: 1.4rem;
  font-weight: 600;
  line-height: 44px;
}

/* Recibe el foco por código al llegar desde "Ver"; no es un control, así que sin recuadro */
h2:focus {
  outline: none;
}

.todo {
  display: flex;
  align-items: center;
  gap: 6px;
  min-height: 44px;
  padding: 0 14px;
  border: none;
  border-radius: 12px;
  background: var(--brand-soft);
  color: var(--brand);
  font-size: 0.85rem;
  font-weight: 600;
  cursor: pointer;
}

.todo:disabled {
  opacity: 0.4;
  cursor: default;
}

.conexion {
  margin: 4px 0;
  font-size: 0.85rem;
  color: var(--muted);
  overflow-wrap: anywhere;
}

.aviso {
  margin: 4px 0;
  font-size: 0.85rem;
  color: var(--ambar);
}

h3 {
  margin: 14px 0 0;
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

.vacia {
  margin-top: 64px;
  text-align: center;
  color: var(--muted);
}

.hecho {
  display: inline-grid;
  place-items: center;
  width: 64px;
  height: 64px;
  border-radius: 50%;
  background: var(--verde-suave);
  color: var(--verde);
  font-size: 2rem;
}

.principal {
  margin-bottom: 4px;
  font-weight: 600;
  color: var(--ink);
}

.vacia p:last-child {
  margin-top: 0;
  font-size: 0.85rem;
}
</style>
