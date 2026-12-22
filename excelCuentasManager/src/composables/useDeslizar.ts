// Gesto de deslizar en horizontal (dedo o ratón) para cambiar de pantalla. Solo entiende de
// punteros: qué pantallas hay y qué hacer al cambiar se lo dice quien lo usa (App.vue).
// Mientras se arrastra, la pantalla sigue al dedo. Al soltar, cambia si se ha arrastrado
// bastante o si ha sido un gesto rápido; si no, vuelve a su sitio.
import { ref } from 'vue'

const UMBRAL_DIRECCION = 10 // px antes de decidir si el gesto es horizontal o vertical
const FRACCION_CAMBIO = 0.3 // arrastrar un 30 % del ancho cambia de pantalla
const DISTANCIA_RAPIDO = 50 // px: o un gesto rápido de al menos esto...
const DURACION_RAPIDO = 300 // ms: ...hecho en menos de esto
const MARGEN_BORDE = 24 // px: junto a los bordes manda el gesto "atrás" del sistema

// Donde no debe empezar un gesto: campos de texto (seleccionar texto), diálogos y todo lo marcado
// con data-no-deslizar (el desplegable del filtro)
const ZONAS_EXCLUIDAS = 'input, textarea, select, [contenteditable], dialog, [data-no-deslizar]'

/**
 * Estado y manejadores de eventos del gesto de deslizar.
 * Los manejadores se enganchan al elemento que cubre las pantallas: `alPulsarCaptura` en
 * pointerdown.capture, `alPulsar` en pointerdown, `alMover` en pointermove, `alSoltar` en
 * pointerup, `terminarArrastre` en pointercancel y `alClicar` en click.capture.
 * Efectos: puede borrar la selección de texto y anular el clic que sigue a un arrastre.
 * @param destinoDe devuelve a qué pantalla se iría moviéndose dx píxeles, o null si no hay
 * @param alCambiar se llama al soltar un gesto válido, con el destino y los px arrastrados
 * @returns `arrastre` (px desplazados), `arrastrando` (true mientras no debe haber animación)
 * y los manejadores
 */
export function useDeslizar<T>(
  destinoDe: (dx: number) => T | null,
  alCambiar: (destino: T, arrastrado: number) => void
) {
  let inicio: { id: number; x: number; y: number; t: number; modo: 'pendiente' | 'horizontal' } | null = null
  const arrastre = ref(0) // px que se ha movido la pantalla con el dedo
  const arrastrando = ref(false)
  let evitarClic = false

  function alPulsar(e: PointerEvent) {
    inicio = null
    if (!e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0)) return
    if (e.target instanceof Element && e.target.closest(ZONAS_EXCLUIDAS)) return
    if (e.pointerType !== 'mouse' && (e.clientX < MARGEN_BORDE || e.clientX > window.innerWidth - MARGEN_BORDE)) return
    inicio = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, modo: 'pendiente' }
  }

  function alMover(e: PointerEvent) {
    const i = inicio
    if (!i || e.pointerId !== i.id) return
    const dx = e.clientX - i.x
    const dy = e.clientY - i.y

    if (i.modo === 'pendiente') {
      if (Math.abs(dx) < UMBRAL_DIRECCION && Math.abs(dy) < UMBRAL_DIRECCION) return
      // Si va más en vertical que en horizontal es scroll: el gesto se abandona
      if (Math.abs(dx) < 1.5 * Math.abs(dy)) {
        inicio = null
        return
      }
      i.modo = 'horizontal'
      arrastrando.value = true
      window.getSelection()?.removeAllRanges() // con ratón, el arrastre puede haber seleccionado texto
    }

    // Hacia un lado sin pantalla, resistencia (1/4): se nota que responde pero que no hay nada más
    arrastre.value = destinoDe(dx) ? dx : dx / 4
  }

  function alSoltar(e: PointerEvent) {
    const i = inicio
    inicio = null
    if (!i || e.pointerId !== i.id || i.modo !== 'horizontal') return terminarArrastre()

    const dx = e.clientX - i.x
    const rapido = Math.abs(dx) >= DISTANCIA_RAPIDO && e.timeStamp - i.t < DURACION_RAPIDO
    const destino = destinoDe(dx)
    evitarClic = true // el clic que sigue al arrastre (con ratón) no debe pulsar nada

    if (destino && (rapido || Math.abs(dx) >= window.innerWidth * FRACCION_CAMBIO)) {
      // El contenedor vuelve a 0 sin animación (sigue "arrastrando") y las pantallas
      // arrancan su transición desde lo arrastrado; si no, se sumarían los dos desplazamientos.
      // La animación se reactiva en el siguiente fotograma, cuando ese salto a 0 ya se ha aplicado
      alCambiar(destino, arrastre.value)
      requestAnimationFrame(() => { arrastrando.value = false })
    } else {
      terminarArrastre()
    }
  }

  // Vuelve a su sitio con animación
  function terminarArrastre() {
    inicio = null
    arrastrando.value = false
    arrastre.value = 0
  }

  // En fase de captura: llega antes que el botón que hay debajo y le quita el clic
  function alClicar(e: MouseEvent) {
    if (!evitarClic) return
    evitarClic = false
    e.stopPropagation()
    e.preventDefault()
  }

  // Con el dedo, tras arrastrar no siempre llega un clic que consumir: cada pulsación nueva
  // olvida la marca para no anular un clic legítimo
  function alPulsarCaptura() {
    evitarClic = false
  }

  return { arrastre, arrastrando, alPulsar, alMover, alSoltar, terminarArrastre, alClicar, alPulsarCaptura }
}
