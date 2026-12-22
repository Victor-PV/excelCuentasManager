// Tema claro u oscuro. index.html ya ha puesto data-tema en <html> antes de pintar; aquí se cambia
// con el botón, se recuerda la elección y, mientras no la haya, se sigue el tema del sistema.
// Los colores de cada tema están en style.css.
import { ref } from 'vue'

export type Tema = 'claro' | 'oscuro'

// La clave y el color oscuro están repetidos en index.html: cambiarlos en los dos sitios
const CLAVE_TEMA = 'api-cuentas-tema'
// Color de la barra del sistema (meta theme-color); en claro, el que trae index.html
const COLOR_BARRA: Record<Tema, string> = { claro: 'transparent', oscuro: '#121619' }

function hayEleccionGuardada(): boolean {
  try {
    const guardado = localStorage.getItem(CLAVE_TEMA)
    return guardado === 'claro' || guardado === 'oscuro'
  } catch {
    return false
  }
}

const tema = ref<Tema>(document.documentElement.dataset.tema === 'oscuro' ? 'oscuro' : 'claro')
// true en cuanto el usuario elige, aunque no se haya podido guardar: el sistema ya no manda
let elegido = hayEleccionGuardada()

function aplicar(nuevo: Tema) {
  tema.value = nuevo
  document.documentElement.dataset.tema = nuevo
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', COLOR_BARRA[nuevo])
}

window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', e => {
  if (!elegido) aplicar(e.matches ? 'oscuro' : 'claro')
})

/**
 * Tema en uso y cambio de tema.
 * Efectos: cambia data-tema y la meta theme-color; al alternar, escribe en localStorage.
 */
export function useTema() {
  function alternarTema() {
    const nuevo: Tema = tema.value === 'oscuro' ? 'claro' : 'oscuro'
    elegido = true
    aplicar(nuevo)
    try {
      localStorage.setItem(CLAVE_TEMA, nuevo)
    } catch {
      // Sin almacenamiento, la elección vale hasta cerrar la app
    }
  }

  return { tema, alternarTema }
}
