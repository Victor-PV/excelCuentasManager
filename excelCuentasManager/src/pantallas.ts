// Las pantallas de la app y lo que muestra de cada una la barra inferior. No hay router:
// App.vue enseña una u otra. El orden de la lista es el orden de izquierda a derecha.
import type { IconName } from './icons'

/** Identificador de cada pantalla. */
export type Pantalla = 'nuevo' | 'registros'

/** Botones de la barra inferior. */
export const pantallas: { id: Pantalla; label: string; icon: IconName }[] = [
  { id: 'nuevo', label: 'Nuevo', icon: 'plus' },
  { id: 'registros', label: 'Registros', icon: 'list' }
]
