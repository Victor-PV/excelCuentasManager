<script setup lang="ts">
// Pantalla "Nuevo": alta de un movimiento. Este componente guarda lo que se va rellenando,
// valida y monta lo que se envía; cada bloque de la pantalla está en components/nuevo/ y la
// lógica en composables/ (token, catálogo, resultado, envío y cola sin conexión).
// Expone abrirAjustes(), que App.vue llama cuando Registros pide el token.
import { computed, ref } from 'vue'
import AppIcon from './AppIcon.vue'
import AvisoFallo from './AvisoFallo.vue'
import FranjaPendientes from './cola/FranjaPendientes.vue'
import BarraCantidad from './nuevo/BarraCantidad.vue'
import CampoConcepto from './nuevo/CampoConcepto.vue'
import DialogoConfirmar from './nuevo/DialogoConfirmar.vue'
import PanelAjustes from './nuevo/PanelAjustes.vue'
import RejillaCategorias from './nuevo/RejillaCategorias.vue'
import SelectorFecha from './nuevo/SelectorFecha.vue'
import SelectorTipo from './nuevo/SelectorTipo.vue'
import TarjetaResultado from './nuevo/TarjetaResultado.vue'
import { catalogoActual, type Catalogo } from '../catalogo'
import { iconoGasto } from '../categorias'
import { anotarConcepto } from '../conceptos'
import { useCatalogoRemoto } from '../composables/useCatalogoRemoto'
import { useCola } from '../composables/useCola'
import { useEnvio } from '../composables/useEnvio'
import { useResultado } from '../composables/useResultado'
import { useTema } from '../composables/useTema'
import { useToken } from '../composables/useToken'
import { MESES } from '../config'
import type { MovimientoEnvio } from '../envio'
import {
  fechaSeleccionada,
  parseCantidad,
  tipos,
  toInputDate,
  type CategoriaVista,
  type ModoFecha,
  type Tipo
} from '../formulario'

// ---- Token / ajustes ----
const { token, tokenInput, showAjustes, guardarToken, toggleAjustes, abrirAjustes } = useToken(() => cargarCatalogo())
defineExpose({ abrirAjustes })
const emit = defineEmits<{
  /** El usuario pide ver la pantalla Pendientes desde la franja. */
  pendientes: []
}>()

// Solo para volver a medir las categorías cuando aparece o desaparece la franja de pendientes
const { cola } = useCola()

// ---- Tema claro / oscuro ----
const { tema, alternarTema } = useTema()

// ---- Lo que se rellena ----
// Vive aquí, y no en cada bloque, para montar el envío y para vaciar solo lo que toca al guardar
const tipo = ref<Tipo>('gasto')

// Los "value" son los textos que el Apps Script busca en la hoja: vienen del backend (ver catalogo.ts)
const catalogo = catalogoActual
const categorias = computed<CategoriaVista[]>(() =>
  catalogo.value.gastos.map(g => ({ value: g.value, label: g.print, icon: iconoGasto(g.value) }))
)
const categoria = ref<string>(
  catalogo.value.gastos.some(g => g.value === 'VIDA DIARIA') ? 'VIDA DIARIA' : catalogo.value.gastos[0].value
)
const verTodas = ref(false)

const modoFecha = ref<ModoFecha>('hoy')
const fechaOtra = ref(toInputDate(new Date()))

const cantidadTexto = ref('')
const concepto = ref('')

// Valor final que se envía como "tipoGasto"
const tipoGasto = computed(() => {
  if (tipo.value === 'ingreso') return catalogo.value.ingreso
  if (tipo.value === 'inversion') return catalogo.value.inversion
  return categoria.value
})

const tipoLabel = computed(() => tipos.find(t => t.id === tipo.value)!.label)

// Concepto que se guarda si se deja vacío: el nombre de la categoría (o "Ingreso"/"Inversión").
// Se enseña como placeholder del campo para que se vea antes de enviar
const conceptoPorDefecto = computed(() =>
  tipo.value === 'gasto'
    ? categorias.value.find(c => c.value === categoria.value)?.label ?? categoria.value
    : tipoLabel.value
)
const textoBoton = computed(() => {
  if (loading.value) return 'Enviando…'
  return 'Guardar ' + tipos.find(t => t.id === tipo.value)!.label.toLowerCase()
})

// ---- Confirmación, envío y resultado ----
const resultado = useResultado()
const {
  showResult, resultEstado, resultConDatos, result, resultFecha, resultTipoGasto, resultConcepto,
  cantidadGuardada, cerrarResultado, mostrarResultado
} = resultado
// Categoría con su nombre e icono de la app, si se reconoce
const categoriaGuardada = computed(() => categorias.value.find(c => c.value === resultTipoGasto.value))

// Lo que se apuntará en las sugerencias si el movimiento queda guardado. null si el concepto se
// dejó vacío: el nombre por defecto no se apunta (aunque escrito a mano sí)
let porApuntar: { texto: string; tipoGasto: string } | null = null

const confirmacion = ref<InstanceType<typeof DialogoConfirmar> | null>(null)
const { loading, pendiente, pedirConfirmacion, confirmarEnvio } = useEnvio({
  resultado,
  abrirDialogo: () => confirmacion.value?.abrir(),
  cerrarDialogo: () => confirmacion.value?.cerrar(),
  // Se conservan tipo, categoría y fecha para apuntar varios seguidos
  alGuardar: () => {
    // Una vez por movimiento, en la hoja o en la cola; los reenvíos de la cola no pasan por aquí
    if (porApuntar) anotarConcepto(porApuntar.texto, porApuntar.tipoGasto)
    porApuntar = null
    concepto.value = ''
    cantidadTexto.value = ''
  }
})

// ---- Catálogo remoto ----
function aplicarCatalogo(nuevo: Catalogo) {
  catalogo.value = nuevo
  const gastos = nuevo.gastos.map(g => g.value)
  if (!gastos.includes(categoria.value)) categoria.value = nuevo.gastos[0].value
  // Si el movimiento a confirmar usa un valor que ya no existe, se cierra el diálogo sin enviar
  const validos = [...gastos, nuevo.ingreso, nuevo.inversion]
  if (pendiente.value && !validos.includes(pendiente.value.tipoGasto)) confirmacion.value?.cerrar()
}
const { avisoCatalogo, cargandoCatalogo, cargarCatalogo } = useCatalogoRemoto(token, aplicarCatalogo)

// Al elegir una sugerencia. Ingreso e Inversión no tienen categoría, y una que ya no existe se ignora
function elegirSugerencia(value: string) {
  if (tipo.value !== 'gasto' || !catalogo.value.gastos.some(g => g.value === value)) return
  categoria.value = value
  verTodas.value = false // como al elegirla en la rejilla: plegada, se ve la elegida
}

// Valida y pide confirmación; no envía nada
function handleSubmit() {
  if (!token.value) {
    showAjustes.value = true
    return
  }
  const cantidad = parseCantidad(cantidadTexto.value)
  if (cantidad === null) {
    mostrarResultado('err', 'Escribe una cantidad válida', false)
    return
  }

  const fecha = fechaSeleccionada(modoFecha.value, fechaOtra.value)
  const payload: MovimientoEnvio = {
    token: token.value,
    anio: fecha.getFullYear(),
    mes: MESES[fecha.getMonth()]!, // getMonth() siempre es 0-11
    dia: fecha.getDate(),
    tipoGasto: tipoGasto.value,
    concepto: concepto.value.trim() || conceptoPorDefecto.value,
    cantidad
  }

  const escrito = concepto.value.trim()
  porApuntar = escrito ? { texto: escrito, tipoGasto: payload.tipoGasto } : null
  pedirConfirmacion(payload, fecha)
}
</script>

<template>
  <div class="app">
    <header class="top">
      <h2>Gestor gastos</h2>
      <div class="acciones">
        <button
          type="button"
          class="icon-btn"
          :aria-label="tema === 'oscuro' ? 'Activar modo claro' : 'Activar modo oscuro'"
          @click="alternarTema"
        ><AppIcon :name="tema === 'oscuro' ? 'sun' : 'moon'" /></button>
        <button type="button" class="icon-btn" aria-label="Ajustes" @click="toggleAjustes"><AppIcon name="settings" /></button>
      </div>
    </header>

    <PanelAjustes v-if="showAjustes" v-model="tokenInput" :sin-token="!token" @guardar="guardarToken" />

    <AvisoFallo v-if="avisoCatalogo" :mensaje="avisoCatalogo" :cargando="cargandoCatalogo" @reintentar="cargarCatalogo" />

    <FranjaPendientes @ver="emit('pendientes')" />

    <form :class="{ enviando: loading }" @submit.prevent="handleSubmit">
      <fieldset :disabled="loading">
        <!-- Orden pensado para el pulgar: lo menos usado arriba, lo principal en la barra inferior -->
        <SelectorTipo v-model="tipo" />

        <RejillaCategorias
          v-if="tipo === 'gasto'"
          v-model="categoria"
          v-model:verTodas="verTodas"
          :categorias="categorias"
          :bloques-encima="Number(showAjustes) + Number(!!avisoCatalogo) + Number(cola.length > 0)"
        />

        <SelectorFecha v-model:modo="modoFecha" v-model:fecha="fechaOtra" :abajo="tipo !== 'gasto'" />

        <CampoConcepto v-model="concepto" :tipo="tipo" :placeholder="conceptoPorDefecto" @elegir="elegirSugerencia" />

        <BarraCantidad v-model="cantidadTexto" :texto-boton="textoBoton" />
      </fieldset>
    </form>

    <DialogoConfirmar
      ref="confirmacion"
      :tipo="tipo"
      :tipo-label="tipoLabel"
      :cantidad="cantidadGuardada"
      :concepto="resultConcepto"
      :categoria="categoriaGuardada"
      :fecha="resultFecha"
      @enviar="confirmarEnvio"
      @cerrado="pendiente = null"
    />

    <TarjetaResultado
      :visible="showResult"
      :estado="resultEstado"
      :mensaje="result"
      :con-datos="resultConDatos"
      :cantidad="cantidadGuardada"
      :concepto="resultConcepto"
      :fecha="resultFecha"
      :tipo-gasto="resultTipoGasto"
      :categoria="categoriaGuardada"
      @cerrar="cerrarResultado"
    />
  </div>
</template>

<style scoped src="../estilos/botones.css"></style>

<style scoped>
.app {
  flex: 1;
  width: 100%;
  max-width: 480px;
  min-width: 300px;
  margin: 0 auto;
  padding: env(safe-area-inset-top) 16px 0;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  text-align: left;
  color: var(--ink);
  background: var(--fondo);
}

.top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 0 0;
}

/* El formulario ocupa todo el alto: tipo arriba, el resto hacia abajo */
form {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.top h2 {
  margin: 0;
  color: var(--brand);
  font-size: 1.4rem;
  font-weight: 600;
}

.acciones {
  display: flex;
  margin-right: -11px;
}

.icon-btn {
  color: var(--brand);
  cursor: pointer;
  background: none;
  border: none;
  padding: 11px;
  font-size: 1.4rem;
  line-height: 1;
}

/* Solo sirve para deshabilitar los campos al enviar; un fieldset no estira bien su contenido */
fieldset {
  display: contents;
}

form.enviando {
  opacity: 0.6;
}
</style>
