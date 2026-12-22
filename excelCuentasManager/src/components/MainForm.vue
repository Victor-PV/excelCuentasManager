<script setup lang="ts">
import { ref, shallowRef, computed, onMounted, onUnmounted } from 'vue'
import AppIcon from './AppIcon.vue'
import type { IconName } from '../icons'
import { CATALOGO_RESERVA, descargarCatalogo, leerCatalogoGuardado, type Catalogo, type FalloCatalogo } from '../catalogo'

const ENDPOINT = 'https://script.google.com/macros/s/AKfycbz1CX7gEDsORaHnbESVNJ4RtavX1T_WepWClnWsTdtnTUGwrjyha9hArFjej0eczH2H/exec'
const API_KEY_TITLE = 'api-cuentas-token'

// Abreviaturas de mes que espera el Apps Script (no cambiar)
const meses = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC']

// ---- Token / ajustes ----
const token = ref(localStorage.getItem(API_KEY_TITLE) ?? '')
const tokenInput = ref(token.value)
const showAjustes = ref(!token.value)

function guardarToken() {
  token.value = tokenInput.value.trim()
  localStorage.setItem(API_KEY_TITLE, token.value)
  showAjustes.value = !token.value
  cargarCatalogo()
}

function toggleAjustes() {
  tokenInput.value = token.value
  showAjustes.value = !showAjustes.value
}

// ---- Tipo de movimiento ----
type Tipo = 'gasto' | 'ingreso' | 'inversion'
const tipos: { id: Tipo; label: string }[] = [
  { id: 'gasto', label: 'Gasto' },
  { id: 'ingreso', label: 'Ingreso' },
  { id: 'inversion', label: 'Inversión' }
]
const tipo = ref<Tipo>('gasto')

// Los "value" son los textos que el Apps Script busca en la hoja: vienen del backend (ver catalogo.ts)
const catalogo = shallowRef<Catalogo>(leerCatalogoGuardado() ?? CATALOGO_RESERVA)

// Icono según el "value"; los que no estén aquí usan el genérico
const ICONOS = new Map<string, IconName>([
  ['COMIDA', 'cart'],
  ['VIDA DIARIA', 'sun'],
  ['COMIDAS FUERA', 'cutlery'],
  ['TRANSPORTE', 'bus'],
  ['HOGAR', 'home'],
  ['MENSUALIDADES', 'repeat'],
  ['OCIO', 'gamepad'],
  ['CAPRICHOS', 'star'],
  ['CACHARROS', 'plug'],
  ['SANIDAD', 'health'],
  ['ROPA', 'shirt'],
  ['VIAJES', 'suitcase'],
  ['REGALOS', 'gift'],
  ['OTROS', 'box']
])
const categorias = computed<{ value: string; label: string; icon: IconName }[]>(() =>
  catalogo.value.gastos.map(g => ({ value: g.value, label: g.print, icon: ICONOS.get(g.value) ?? 'tag' }))
)
const NUM_PRINCIPALES = 7
const categoria = ref<string>(
  catalogo.value.gastos.some(g => g.value === 'VIDA DIARIA') ? 'VIDA DIARIA' : catalogo.value.gastos[0].value
)
const verTodas = ref(false)

// En pantallas altas caben todas las categorías y no hace falta el botón "Más"
const consultaAlta = window.matchMedia('(min-height: 840px)')
const pantallaAlta = ref(consultaAlta.matches)
const actualizarAlta = () => { pantallaAlta.value = consultaAlta.matches }
onMounted(() => consultaAlta.addEventListener('change', actualizarAlta))
onUnmounted(() => consultaAlta.removeEventListener('change', actualizarAlta))

const listaCompleta = computed(() => verTodas.value || pantallaAlta.value)
const filasCategorias = computed(() => Math.ceil((listaCompleta.value ? categorias.value.length : NUM_PRINCIPALES + 1) / COLUMNAS))

// Plegada, la lista muestra las principales; si la elegida es otra, ocupa el último hueco
const categoriasVisibles = computed(() => {
  if (listaCompleta.value) return categorias.value
  const principales = categorias.value.slice(0, NUM_PRINCIPALES)
  const elegida = categorias.value.find(c => c.value === categoria.value)
  if (!elegida || principales.includes(elegida)) return principales
  return [...principales.slice(0, -1), elegida]
})

// Filas de abajo arriba: las primeras de la lista (las más usadas) quedan junto al pulgar.
// null es el botón "Más"
const COLUMNAS = 4
const celdas = computed(() => {
  const lista = listaCompleta.value ? categoriasVisibles.value : [...categoriasVisibles.value, null]
  const filas: (typeof lista)[] = []
  for (let i = 0; i < lista.length; i += COLUMNAS) filas.unshift(lista.slice(i, i + COLUMNAS))
  return filas.flatMap(fila => fila.map((cat, i) => ({ cat, inicioFila: i === 0 })))
})

function elegirCategoria(value: string) {
  categoria.value = value
  verTodas.value = false
}

// Valor final que se envía como "tipoGasto"
const tipoGasto = computed(() => {
  if (tipo.value === 'ingreso') return catalogo.value.ingreso
  if (tipo.value === 'inversion') return catalogo.value.inversion
  return categoria.value
})

const textoBoton = computed(() => {
  if (loading.value) return 'Enviando…'
  return 'Guardar ' + tipos.find(t => t.id === tipo.value)!.label.toLowerCase()
})

// ---- Fecha ----
type ModoFecha = 'hoy' | 'ayer' | 'otra'
const modoFecha = ref<ModoFecha>('hoy')

function toInputDate(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}
const fechaOtra = ref(toInputDate(new Date()))

function fechaSeleccionada(): Date {
  const d = new Date()
  if (modoFecha.value === 'ayer') d.setDate(d.getDate() - 1)
  if (modoFecha.value === 'otra' && fechaOtra.value) {
    const [y = d.getFullYear(), m = d.getMonth() + 1, day = d.getDate()] = fechaOtra.value.split('-').map(Number)
    return new Date(y, m - 1, day)
  }
  return d
}

// ---- Campos ----
const cantidadTexto = ref('')
const concepto = ref('')

function parseCantidad(): number | null {
  const n = Number(cantidadTexto.value.replace(',', '.').trim())
  return cantidadTexto.value.trim() !== '' && Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : null
}

// ---- Resultado ----
const loading = ref(false)
const showResult = ref(false)
const resultOk = ref(false)
const resultConDatos = ref(false) // si la tarjeta muestra los datos del movimiento
const result = ref('')
const resultFecha = ref('')
const resultTipoGasto = ref('')
const resultCantidad = ref('')
const resultConcepto = ref('')
let resultTimer: ReturnType<typeof setTimeout> | null = null

// "12.5" → "12,50"; si el servidor devuelve otra cosa, se muestra tal cual
const cantidadGuardada = computed(() => {
  const n = Number(resultCantidad.value)
  return Number.isFinite(n)
    ? n.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    : resultCantidad.value
})
// Categoría con su nombre e icono de la app, si se reconoce
const categoriaGuardada = computed(() => categorias.value.find(c => c.value === resultTipoGasto.value))

function cerrarResultado() {
  if (resultTimer) clearTimeout(resultTimer)
  showResult.value = false
}

// El éxito se cierra solo; el error se queda hasta que se cierre o se vuelva a enviar
function mostrarResultado(ok: boolean, mensaje: string, conDatos = true) {
  resultConDatos.value = conDatos
  resultOk.value = ok
  result.value = mensaje
  showResult.value = true
  if (resultTimer) clearTimeout(resultTimer)
  if (ok) resultTimer = setTimeout(cerrarResultado, 6000)
}

// ---- Envío ----
interface Movimiento {
  token: string
  anio: number
  mes: string | undefined
  dia: number
  tipoGasto: string
  concepto: string
  cantidad: number
}
// Movimiento a la espera de que se confirme en el diálogo
const pendiente = ref<Movimiento | null>(null)
const dialogo = ref<HTMLDialogElement | null>(null)
const tipoLabel = computed(() => tipos.find(t => t.id === tipo.value)!.label)

// ---- Catálogo remoto ----
function aplicarCatalogo(nuevo: Catalogo) {
  catalogo.value = nuevo
  const gastos = nuevo.gastos.map(g => g.value)
  if (!gastos.includes(categoria.value)) categoria.value = nuevo.gastos[0].value
  // Si el movimiento a confirmar usa un valor que ya no existe, se cierra el diálogo sin enviar
  const validos = [...gastos, nuevo.ingreso, nuevo.inversion]
  if (pendiente.value && !validos.includes(pendiente.value.tipoGasto)) dialogo.value?.close()
}

// Aviso si no se ha podido actualizar el catálogo (se sigue con la copia o la reserva)
const falloCatalogo = ref<FalloCatalogo | null>(null)
const cargandoCatalogo = ref(false)
const avisoCatalogo = computed(() => {
  const f = falloCatalogo.value
  if (!f) return null
  if (f.motivo === 'red') return 'Lista sin actualizar: no hay conexión'
  if (f.motivo === 'servidor') return `Lista sin actualizar: ${f.mensaje}`
  return 'Lista sin actualizar: respuesta no válida del servidor'
})

async function cargarCatalogo() {
  if (!token.value) {
    falloCatalogo.value = null
    return
  }
  cargandoCatalogo.value = true
  const resultado = await descargarCatalogo(ENDPOINT, token.value)
  cargandoCatalogo.value = false
  if (resultado.ok) {
    falloCatalogo.value = null
    aplicarCatalogo(resultado.catalogo)
  } else {
    falloCatalogo.value = resultado
  }
}
onMounted(cargarCatalogo)

// Valida y pide confirmación; no envía nada
function handleSubmit() {
  if (!token.value) {
    showAjustes.value = true
    return
  }
  const cantidad = parseCantidad()
  if (cantidad === null) {
    mostrarResultado(false, 'Escribe una cantidad válida', false)
    return
  }

  const fecha = fechaSeleccionada()
  const payload: Movimiento = {
    token: token.value,
    anio: fecha.getFullYear(),
    mes: meses[fecha.getMonth()],
    dia: fecha.getDate(),
    tipoGasto: tipoGasto.value,
    concepto: concepto.value.trim(),
    cantidad
  }

  cerrarResultado()
  // La tarjeta parte de lo enviado; si va bien, se sustituye por lo que devuelva el servidor.
  // La fecha es siempre la elegida en el formulario
  resultFecha.value = fecha.toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' })
  resultTipoGasto.value = payload.tipoGasto
  resultCantidad.value = String(payload.cantidad)
  resultConcepto.value = payload.concepto

  pendiente.value = payload
  dialogo.value?.showModal()
}

async function confirmarEnvio() {
  const payload = pendiente.value
  if (!payload) return
  pendiente.value = null // evita un segundo envío con un doble toque
  dialogo.value?.close()

  loading.value = true
  try {
    const res = await fetch(ENDPOINT, { method: 'POST', body: JSON.stringify(payload) })
    const json = await res.json()

    if (json.ok) {
      if (json.tipoGasto) resultTipoGasto.value = String(json.tipoGasto).replace(/#/g, '').trim()
      if (json.cantidad != null) resultCantidad.value = String(json.cantidad)
      if (json.concepto) resultConcepto.value = String(json.concepto)
      mostrarResultado(true, json.message ?? 'Guardado')
      concepto.value = ''
      cantidadTexto.value = ''
    } else {
      mostrarResultado(false, String(json.error))
    }
  } catch (error) {
    mostrarResultado(false, (error as Error).message)
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="app">
    <header class="top">
      <h2>Gestor gastos</h2>
      <button type="button" class="icon-btn" aria-label="Ajustes" @click="toggleAjustes"><AppIcon name="settings" /></button>
    </header>

    <section v-if="showAjustes" class="ajustes">
      <label for="token">Token de acceso</label>
      <div class="ajustes-row">
        <input id="token" type="password" v-model="tokenInput" placeholder="Pega aquí tu token" autocomplete="off" />
        <button type="button" class="btn-sec" @click="guardarToken">Guardar</button>
      </div>
      <p v-if="!token" class="hint">Necesitas un token para poder guardar movimientos.</p>
    </section>

    <div v-if="avisoCatalogo" class="aviso-catalogo" role="status">
      <span>{{ avisoCatalogo }}</span>
      <button type="button" :disabled="cargandoCatalogo" @click="cargarCatalogo">
        {{ cargandoCatalogo ? 'Reintentando…' : 'Reintentar' }}
      </button>
    </div>

    <form :class="{ enviando: loading }" @submit.prevent="handleSubmit">
      <fieldset :disabled="loading">
        <!-- Orden pensado para el pulgar: lo menos usado arriba, lo principal en la barra inferior -->
        <div class="seg" role="radiogroup" aria-label="Tipo de movimiento">
          <button
            v-for="t in tipos"
            :key="t.id"
            type="button"
            role="radio"
            :aria-checked="tipo === t.id"
            :class="{ on: tipo === t.id }"
            @click="tipo = t.id"
          >{{ t.label }}</button>
        </div>

        <div v-if="tipo === 'gasto'" class="categorias" :style="{ '--filas': filasCategorias }">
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

        <div class="section-label" :class="{ 'bloque-inferior': tipo !== 'gasto' }">Fecha</div>
        <div class="chips">
          <button type="button" class="chip" :class="{ on: modoFecha === 'hoy' }" @click="modoFecha = 'hoy'">Hoy</button>
          <button type="button" class="chip" :class="{ on: modoFecha === 'ayer' }" @click="modoFecha = 'ayer'">Ayer</button>
          <button type="button" class="chip" :class="{ on: modoFecha === 'otra' }" @click="modoFecha = 'otra'"><AppIcon name="calendar" />Otra</button>
          <input v-if="modoFecha === 'otra'" v-model="fechaOtra" type="date" class="date-input" aria-label="Fecha" required />
        </div>

        <label for="concepto" class="section-label">Concepto</label>
        <input id="concepto" v-model="concepto" type="text" class="text-input" required placeholder="Café con leche" />

        <div class="dock">
          <label class="amount">
            <input
              id="cantidad"
              v-model="cantidadTexto"
              type="text"
              inputmode="decimal"
              placeholder="0,00"
              aria-label="Cantidad"
              autocomplete="off"
              required
            />
            <span class="eur">€</span>
          </label>

          <button type="submit" class="submit">{{ textoBoton }}</button>
        </div>
      </fieldset>
    </form>

    <dialog ref="dialogo" class="confirmar" aria-labelledby="confirmar-titulo" @close="pendiente = null">
      <h3 id="confirmar-titulo">¿Guardar {{ tipo === 'gasto' ? 'este gasto' : tipo === 'ingreso' ? 'este ingreso' : 'esta inversión' }}?</h3>
      <span class="result-amount">{{ cantidadGuardada }} €</span>
      <span class="result-concept">{{ resultConcepto }}</span>
      <span class="result-tags">
        <span class="tag">
          <AppIcon v-if="categoriaGuardada" :name="categoriaGuardada.icon" />
          {{ categoriaGuardada?.label ?? tipoLabel }}
        </span>
        <span class="tag"><AppIcon name="calendar" />{{ resultFecha }}</span>
      </span>
      <div class="confirmar-botones">
        <button type="button" class="btn-cancelar" @click="dialogo?.close()">Cerrar</button>
        <button type="button" class="submit" @click="confirmarEnvio">Enviar</button>
      </div>
    </dialog>

    <!-- En body, para que se vea aunque se cambie de pantalla mientras se envía -->
    <Teleport to="body">
    <Transition name="aviso">
      <div v-if="showResult" class="result" :class="resultOk ? 'ok' : 'err'" :role="resultOk ? 'status' : 'alert'">
        <span class="result-icon"><AppIcon :name="resultOk ? 'check' : 'alert'" /></span>
        <div class="result-body">
          <span class="result-title">{{ resultOk ? result : 'No se ha podido guardar' }}</span>
          <span v-if="!resultOk" class="result-reason">{{ result }}</span>
          <span v-if="resultConDatos" class="result-amount">{{ cantidadGuardada }} €</span>
          <span v-if="resultConDatos" class="result-concept">{{ resultConcepto }}</span>
          <span v-if="resultConDatos" class="result-tags">
            <span class="tag">
              <AppIcon v-if="categoriaGuardada" :name="categoriaGuardada.icon" />
              {{ categoriaGuardada?.label ?? resultTipoGasto }}
            </span>
            <span class="tag"><AppIcon name="calendar" />{{ resultFecha }}</span>
          </span>
        </div>
        <button type="button" class="result-close" aria-label="Cerrar" @click="cerrarResultado"><AppIcon name="close" /></button>
      </div>
    </Transition>
    </Teleport>
  </div>
</template>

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
  background: #ffffff;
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

.section-label.bloque-inferior {
  margin-top: auto;
  padding-top: 14px;
}

/* Las categorías crecen para aprovechar el hueco, hasta un máximo por fila */
.categorias {
  margin-top: auto;
  flex: 1 0 auto;
  max-height: calc(var(--filas) * 92px + 40px);
  display: flex;
  flex-direction: column;
}

.top h2 {
  margin: 0;
  color: var(--brand);
  font-size: 1.4rem;
  font-weight: 600;
}

button {
  font-family: inherit;
  color: inherit;
}

.icon-btn {
  color: var(--brand);
  cursor: pointer;
  background: none;
  border: none;
  padding: 11px;
  margin-right: -11px;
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

/* Ajustes */
.ajustes {
  background: #f4f6f8;
  border-radius: 10px;
  padding: 12px;
  margin: 8px 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 0.85rem;
}

.ajustes-row {
  display: flex;
  gap: 8px;
}

.hint {
  margin: 0;
  color: var(--muted);
  font-size: 0.8rem;
}

/* Aviso: no se ha podido actualizar el catálogo */
.aviso-catalogo {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 6px 10px;
  border-radius: 8px;
  background: #fff6e5;
  color: #7a4b00;
  font-size: 0.8rem;
}

.aviso-catalogo button {
  flex-shrink: 0;
  border: none;
  background: none;
  padding: 2px 0;
  color: inherit;
  font: inherit;
  font-weight: 600;
  text-decoration: underline;
  cursor: pointer;
}

/* Barra inferior: cantidad y guardar, siempre al alcance del pulgar */
.dock {
  position: sticky;
  bottom: var(--nav-alto);
  display: flex;
  flex-direction: column;
  gap: 28px; /* separa la cantidad de guardar, para no pulsar el botón sin querer */
  margin: 14px -16px 0;
  padding: 10px 16px 16px;
  background: #ffffff;
  border-top: 1px solid #e3e6eb;
}

/* Selector de tipo */
.seg {
  display: flex;
  background: #f0f2f5;
  border-radius: 12px;
  padding: 3px;
  margin-top: 8px;
}

.seg button {
  flex: 1;
  border: none;
  background: transparent;
  border-radius: 10px;
  min-height: 44px;
  padding: 0;
  font-size: 0.95rem;
  color: var(--muted);
  cursor: pointer;
}

.seg button.on {
  background: #ffffff;
  color: var(--brand);
  font-weight: 600;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.12);
}

/* Cantidad */
.amount {
  display: flex;
  align-items: baseline;
  justify-content: center;
  gap: 6px;
  cursor: text;
}

.amount input {
  width: 6ch;
  height: 52px; /* fija, para que el formulario no se mueva al escribir */
  box-sizing: border-box;
  max-width: 85%;
  border: none;
  border-bottom: 2px solid transparent;
  text-align: right;
  font-size: 2.4rem;
  line-height: 1.2;
  font-weight: 600;
  color: var(--ink);
  background: transparent;
  padding: 0;
  font-family: inherit;
}

/* El campo crece con el número y así queda centrado */
@supports (field-sizing: content) {
  .amount input {
    field-sizing: content;
    width: auto;
    min-width: 2ch;
  }
}

.amount input:focus {
  outline: none;
  border-bottom-color: var(--brand);
}

.eur {
  font-size: 1.4rem;
  color: #878787;
}

/* Secciones */
.section-label {
  font-size: 0.8rem;
  font-weight: 500;
  color: var(--muted);
  margin: 14px 0 6px;
}

.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  align-items: center;
}

.chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  border: 1px solid var(--line);
  background: #ffffff;
  border-radius: 999px;
  min-height: 44px;
  padding: 0 18px;
  font-size: 0.95rem;
  cursor: pointer;
}

.chip.on {
  border-color: var(--brand);
  background: var(--brand-soft);
  color: #0b5468;
  font-weight: 600;
}

.date-input,
.text-input,
.ajustes input {
  border: 1px solid var(--line);
  border-radius: 8px;
  min-height: 44px;
  padding: 9px 12px;
  font-size: 16px; /* por debajo de 16px, iOS hace zoom al enfocar */
  color: var(--ink);
  background: #ffffff;
  font-family: inherit;
  box-sizing: border-box;
}

.ajustes input {
  flex: 1;
  min-width: 0;
}

.text-input {
  width: 100%;
  scroll-margin-bottom: 220px; /* que la barra inferior no lo tape al enfocarlo */
}

.date-input:focus,
.text-input:focus,
.ajustes input:focus {
  outline: none;
  border-color: var(--brand);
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
  border: 1px solid #e3e6eb;
  background: #ffffff;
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
  background: var(--brand);
  border-color: var(--brand);
  color: #ffffff;
}

.cat.on .cat-icon {
  color: #ffffff;
}

/* Botones */
.submit {
  border: none;
  border-radius: 12px;
  min-height: 52px;
  padding: 0 14px;
  background: var(--brand);
  color: #ffffff;
  font-size: 1rem;
  font-weight: 600;
  cursor: pointer;
}

.submit:hover {
  background: var(--brand-dark);
}

.btn-sec {
  border: none;
  border-radius: 8px;
  padding: 0 14px;
  background: var(--brand);
  color: #ffffff;
  font-weight: 600;
  cursor: pointer;
}

/* Confirmación: cerca del pulgar, pero por encima del botón de guardar,
   para que un doble toque no confirme sin querer */
.confirmar {
  width: min(448px, calc(100% - 32px));
  box-sizing: border-box;
  margin: auto auto calc(84px + var(--nav-alto));
  padding: 20px;
  border: none;
  border-radius: 20px;
  background: #ffffff;
  color: var(--ink);
  box-shadow: 0 12px 32px rgba(26, 39, 68, 0.3);
}

.confirmar[open] {
  display: flex;
  flex-direction: column;
}

.confirmar::backdrop {
  background: rgba(26, 39, 68, 0.45);
}

.confirmar h3 {
  margin: 0 0 8px;
  font-size: 1.1rem;
  font-weight: 600;
  color: var(--brand);
}

.confirmar .tag {
  background: var(--brand-soft);
  color: #0b5468;
}

.confirmar-botones {
  display: flex;
  gap: 16px;
  margin-top: 20px;
}

.confirmar-botones button {
  flex: 1;
}

.btn-cancelar {
  min-height: 52px;
  border: 1px solid var(--line);
  border-radius: 12px;
  background: #ffffff;
  font-size: 1rem;
  font-weight: 600;
  cursor: pointer;
}

/* Resultado: aviso flotante arriba, para no mover los controles ni taparlos */
.result {
  position: fixed;
  top: calc(8px + env(safe-area-inset-top));
  left: 50%;
  transform: translateX(-50%);
  z-index: 10;
  width: min(448px, calc(100% - 32px));
  box-sizing: border-box;
  /* Verde; .err cambia los mismos tonos a rojo */
  --tono: #2e7d32;
  --tono-fondo: rgba(190, 233, 193, 0.55);
  --tono-borde: #5fae64;
  --tono-texto: #0f3d14;
  display: flex;
  align-items: flex-start;
  gap: 14px;
  padding: 16px;
  color: var(--tono-texto);
  background: var(--tono-fondo);
  /* Deja entrever lo de detrás; el desenfoque justo para que el texto se lea */
  -webkit-backdrop-filter: blur(3px);
  backdrop-filter: blur(3px);
  border: 1.5px solid var(--tono-borde);
  border-radius: 18px;
  box-shadow: 0 12px 32px rgba(26, 39, 68, 0.2);
}

.result.err {
  --tono: #b3261e;
  --tono-fondo: rgba(252, 198, 194, 0.55);
  --tono-borde: #dc7a73;
  --tono-texto: #5c110c;
}

.result-icon {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 44px;
  height: 44px;
  border-radius: 50%;
  background: var(--tono);
  color: #ffffff;
  font-size: 1.6rem;
}

.result-body {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.result-title {
  font-size: 1rem;
  font-weight: 600;
}

.result-reason {
  font-size: 0.95rem;
  overflow-wrap: anywhere;
}

.result-amount {
  font-size: 1.9rem;
  font-weight: 600;
  line-height: 1.2;
}

.result-concept {
  font-size: 1rem;
  overflow-wrap: anywhere;
}

.result-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 8px;
}

.tag {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 10px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.7);
  font-size: 0.85rem;
  font-weight: 600;
}

.result-close {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 44px;
  height: 44px;
  margin: -8px -8px 0 0;
  padding: 0;
  border: none;
  background: none;
  font-size: 1.3rem;
  cursor: pointer;
}

.aviso-enter-active,
.aviso-leave-active {
  transition: opacity 0.25s ease, transform 0.25s ease;
}

.aviso-enter-from,
.aviso-leave-to {
  opacity: 0;
  transform: translate(-50%, -16px);
}

@media (prefers-reduced-motion: reduce) {
  .aviso-enter-active,
  .aviso-leave-active {
    transition: none;
  }
}

/* En pantallas bajas se aprietan los espacios para que quepa todo */
@media (max-height: 700px) {
  .section-label {
    margin: 8px 0 4px;
  }

  .seg {
    margin-top: 2px;
  }

  .dock {
    gap: 22px;
    margin-top: 10px;
    padding: 4px 16px 12px;
  }

  .grid {
    grid-auto-rows: minmax(52px, 1fr);
  }
}
</style>
