// Las pantallas de la app y lo que muestra de cada una la barra inferior. No hay router:
// App.vue enseña una u otra. El orden de la lista es el orden de izquierda a derecha, y de él salen
// el gesto de deslizar, el sentido de la transición y la pastilla de la barra.
import type { IconName } from './icons'

/** Identificador de cada pantalla. */
export type Pantalla = 'nuevo' | 'registros' | 'pendientes'

/** Botones de la barra inferior. */
export const pantallas: { id: Pantalla; label: string; icon: IconName }[] = [
  { id: 'nuevo', label: 'Nuevo', icon: 'plus' },
  { id: 'registros', label: 'Registros', icon: 'list' },
  { id: 'pendientes', label: 'Pendientes', icon: 'nube' }
]
