# Plan: Refactor de legibilidad (componentes, comentarios y guía)

Requisitos: .claude/requirements/refactor-legibilidad.md

Raíz del proyecto: `D:\Desarrollo\excelCuentasManager\excelCuentasManager`. Todas las rutas de este plan son relativas a ella.

## Solución elegida

Refactor puro, sin cambios de comportamiento ni de aspecto:

- La lógica con estado sale a composables (`src/composables/`); las funciones puras, a módulos `.ts`.
- El marcado se reparte en componentes pequeños (`src/components/nuevo/` y `src/components/registros/`). `MainForm.vue` y `RegistrosView.vue` siguen donde están y coordinan las piezas.
- Los estilos que comparten varios componentes van a `src/estilos/*.css` y se cargan con `<style scoped src="...">`: cada componente recibe su propia copia "scoped", con la misma especificidad que antes.
- El gesto sale a `useDeslizar.ts` y la transición a `estilos/transicion-pantallas.css`, ambos usados desde `App.vue`.

Descartado:
- Un componente contenedor para el deslizamiento: obliga a meter un `div` envolviendo cada pantalla (cambia el DOM) o a reescribir los estilos con `:slotted`.
- Estilos compartidos globales en `style.css`: cambian la especificidad y pueden alterar el aspecto.
- Un store (Pinia u otro): dependencia nueva.

## Reglas para el worker

- Antes de empezar: `git branch --show-current` debe decir `develop`. Si no, para.
- No hagas commit, no cambies de rama, no uses `git add`, `git mv`, `git stash`, `git checkout` ni `git restore`.
- Hay un servidor de desarrollo en el puerto 5173: no lo pares ni arranques otro. Es normal que dé errores mientras hay cambios a medias.
- Crea y edita archivos SOLO con las herramientas Write y Edit (los textos llevan tildes, `€`, `¿`, `—`, `…`, `›`; los comandos de PowerShell pueden romper la codificación).
- "Copiar tal cual" significa: mismos selectores, mismas declaraciones, mismos valores y los comentarios CSS que ya tengan, en el mismo orden relativo.
- Cuando copies estilos de un archivo que después vas a reescribir, hazlo ANTES de reescribirlo (el orden de los pasos ya lo respeta). El original siempre se puede consultar con `git show HEAD:<ruta>`.
- En las plantillas `.vue` no añadas comentarios HTML fuera del elemento raíz ni envuelvas nada en `div` nuevos: la transición entre pantallas exige un único nodo raíz en `MainForm` y `RegistrosView`.
- Comentarios en español, llanos. No añadas comentarios que no estén en este plan.

## Contratos que no se pueden romper

- `POST` a `ENDPOINT` con `fetch(ENDPOINT, { method: 'POST', body: JSON.stringify(payload) })`: sin `headers`, sin `Content-Type`.
- Payload con las claves en este orden: `token`, `anio`, `mes`, `dia`, `tipoGasto`, `concepto`, `cantidad`.
- `GET` `first_load` y `records`: no se toca el código de `descargarCatalogo` ni `descargarRegistros` (solo se añaden comentarios).
- `localStorage`: `api-cuentas-token`, `api-cuentas-catalogo`, `api-cuentas-registros-<anio>`.
- `ENE`…`DIC`, los `value` del catálogo y los `title` `Gasto`, `Ingresos`, `Ahorro`.
- Atributos `data-no-deslizar` (los dos del desplegable del filtro).
- `MainForm` expone `abrirAjustes`; `App.vue` lo llama por `ref`.
- `v-show` (no `v-if`) para las dos pantallas en `App.vue`.
- Textos visibles idénticos carácter a carácter.

## No tocar

- `vite.config.ts`, `index.html`, `package.json`, `package-lock.json`, `tsconfig*.json`, `public/`, `src/assets/`, `README.md`, `CLAUDE.md`, `.claude/agents/`, `.claude/requirements/`.
- El código (no los comentarios) de `catalogo.ts`, `registros.ts`, `categorias.ts`, `config.ts`, `icons.ts`, `main.ts`.
- No corrijas bugs ni "mejores" nada. En particular, el error del servidor con clave `messsage` (tres `s`) sigue igual.

## Estructura final

```
src/
  main.ts  App.vue  style.css  config.ts  icons.ts  catalogo.ts  registros.ts  categorias.ts
  formulario.ts            (nuevo)
  pantallas.ts             (nuevo)
  composables/   useDeslizar  useToken  useCatalogoRemoto  useResultado  useEnvio  useRegistros  useResumenMes   (.ts, nuevos)
  estilos/       transicion-pantallas  botones  campos  tarjeta  registros   (.css, nuevos)
  components/    AppIcon  AvisoFallo  MainForm  RegistrosView  BarraNavegacion(nuevo)   (.vue)
  components/nuevo/      PanelAjustes  SelectorTipo  RejillaCategorias  SelectorFecha  BarraCantidad  DialogoConfirmar  TarjetaResultado
  components/registros/  TarjetasResumen  SelectorVista  SelectorMes  FiltroTipos  PanelFiltro  ListaMovimientos  DesgloseGastos
```

## Pasos

### Fase 0: línea base

1. **Comprobar rama y build; guardar el CSS original.** En PowerShell:
   ```powershell
   git branch --show-current
   npm run build
   New-Item -ItemType Directory -Force "$env:TEMP\refactor-gastos\antes" | Out-Null
   Copy-Item dist\assets\*.css "$env:TEMP\refactor-gastos\antes\"
   ```
   - Comprobación: rama `develop`, build sin errores, hay al menos un `.css` en la carpeta `antes`. Si `npm` no se encuentra, para y avisa.

### Fase 1: comentarios en los módulos que no se mueven

2. **src/config.ts** — Sustituye la primera línea (`// Constantes compartidas entre pantallas`) por:
   ```ts
   // Configuración compartida por toda la app: la dirección del Apps Script, la clave donde se
   // guarda el token y las abreviaturas de mes. Los tres valores forman parte del acuerdo con la
   // hoja de cálculo (ver .claude/knowledge/contracts.md).
   ```
   Encima de `export const ENDPOINT` añade:
   ```ts
   /** URL de la web app de Apps Script. Atiende el POST (guardar) y los GET (catálogo y registros). */
   ```
   Encima de `export const CLAVE_TOKEN` añade:
   ```ts
   /** Clave de localStorage del token. No renombrar: quien tenga la app instalada perdería el token. */
   ```
   Sustituye el comentario de `MESES` por:
   ```ts
   /** Abreviaturas de mes que espera y devuelve el Apps Script, de enero a diciembre (no cambiar). */
   ```
   - Comprobación: las tres constantes no han cambiado.

3. **src/icons.ts** — Sustituye la primera línea de comentario por:
   ```ts
   // Dibujos de todos los iconos de la app, como trazos SVG (viewBox 24x24). Los pinta
   // components/AppIcon.vue; el color lo heredan del texto (currentColor). Son propios para no
   // añadir una librería de iconos.
   ```
   Encima de `export type IconName` añade:
   ```ts
   /** Nombre válido de icono: cualquiera de las claves de `icons`. */
   ```

4. **src/main.ts** — Añade al principio:
   ```ts
   // Punto de entrada: carga los estilos globales y monta App.vue en el <div id="app"> de index.html.
   ```

5. **src/style.css** — Añade al principio:
   ```css
   /* Estilos globales: colores (variables), fuente y foco. Los estilos de cada pieza van en su
      .vue, y los que comparten varias, en src/estilos/. */
   ```
   Cambia el comentario `/* Alto del selector inferior de pantallas (App.vue) */` por `/* Alto del selector inferior de pantallas (BarraNavegacion.vue) */`.

6. **src/categorias.ts**
   - Sustituye la primera línea de comentario por:
     ```ts
     // Cómo se muestra cada "tipoGasto" (nombre, icono y clase: gasto, ingreso o inversión).
     // Lo comparten las pantallas Nuevo y Registros. Los datos vienen de catalogo.ts.
     ```
   - Encima de `export function iconoGasto`:
     ```ts
     /**
      * Icono de una categoría de gasto.
      * @param value texto "tipoGasto" de la categoría
      * @returns el icono asignado, o el genérico `tag` si no tiene uno propio
      */
     ```
   - Encima de `export type Clase`: `/** Los tres grandes tipos de movimiento, sin tilde porque se usan en el código. */`
   - Encima de `export interface InfoTipo`: `/** Lo necesario para pintar un "tipoGasto". */`
   - Sustituye el comentario de `infoTipo` por:
     ```ts
     /**
      * Nombre, icono y clase de un "tipoGasto".
      * Uno que no esté en el catálogo (una categoría antigua o escrita a mano en la hoja) se trata
      * como gasto, con su propio texto y el icono genérico.
      * @param value texto "tipoGasto"
      * @param catalogo catálogo en uso
      */
     ```
   - Sustituye el comentario de `FILTRO_GASTOS` por:
     ```ts
     /** Valor especial del filtro de Registros: "todas las categorías de gasto". No es un "tipoGasto" real. */
     ```

7. **src/catalogo.ts** — Solo comentarios.
   - Sustituye las dos líneas de cabecera por:
     ```ts
     // Catálogo de tipos y categorías. Lo sirve el Apps Script (GET first_load); se guarda en
     // localStorage la última respuesta buena y hay una lista de reserva si no hay ninguna.
     // Las pantallas leen `catalogoActual`; MainForm lo actualiza (composables/useCatalogoRemoto.ts).
     ```
   - Encima de `export interface Opcion`: `/** Una categoría tal como la envía el Apps Script. */`
   - Encima de `export interface Catalogo`: `/** Catálogo ya validado: "tipoGasto" de ingreso e inversión y categorías de gasto (nunca vacías). */`
   - Sustituye el comentario de `CATALOGO_RESERVA` por `/** Solo se usa si no hay copia guardada. La fuente principal es el backend. */`
   - Encima de `export function esObjeto`: `/** Comprueba que un dato desconocido es un objeto (o array) y no null. También lo usa registros.ts. */`
   - Encima de `export function leerCatalogoGuardado`:
     ```ts
     /**
      * Lee la última copia buena del catálogo (localStorage).
      * @returns el catálogo, o null si no hay copia o no es válida
      */
     ```
   - Sustituye el comentario de `catalogoActual` por:
     ```ts
     /**
      * Catálogo en uso, compartido por las dos pantallas. Al cargar la app sale de la copia guardada
      * o de la reserva. Es un shallowRef: para que la interfaz se entere hay que asignar `.value`
      * entero, no modificar lo de dentro.
      */
     ```
   - Encima del comentario `// Por qué no se ha podido...` no cambies nada. Encima de `export type ResultadoCatalogo` añade `/** Resultado de una descarga: el catálogo nuevo o el motivo del fallo. */`
   - Sustituye el comentario `// Si falla, no toca la copia guardada` de `descargarCatalogo` por:
     ```ts
     /**
      * Pide el catálogo al Apps Script. Nunca lanza excepciones.
      * Efectos: un GET a la red (el token viaja en la URL) y, si la respuesta es válida, guarda la
      * copia en localStorage. Si falla, no toca la copia guardada.
      * @param endpoint URL del script
      * @param token token del usuario
      */
     ```

8. **src/registros.ts** — Solo comentarios.
   - Sustituye la primera línea por:
     ```ts
     // Movimientos guardados en la hoja. Los sirve el Apps Script (GET records), un año entero cada
     // vez, y se guarda una copia por año en localStorage para verlos al momento y sin conexión.
     // También están aquí la suma y el formato de importes.
     ```
   - Encima de `export interface Movimiento`: `/** Un movimiento tal como lo devuelve el script. "fila" es la fila de la hoja. */`
   - Encima de `export type MovimientoVista`: `/** Movimiento listo para pintar: con nombre, icono, clase y una clave única para las listas. */`
   - Encima de `export interface ResumenCategoria`: `/** Total y número de movimientos de una categoría de gasto en el mes. */`
   - Encima de `export function leerRegistrosGuardados`:
     ```ts
     /**
      * Lee la copia guardada de un año (localStorage).
      * @returns los movimientos, o null si no hay copia o no es válida
      */
     ```
   - Encima de `export type ResultadoRegistros`: `/** Resultado de una descarga: los movimientos o el motivo del fallo. */`
   - Sustituye el comentario `// Si falla, no toca la copia guardada` de `descargarRegistros` por:
     ```ts
     /**
      * Pide al Apps Script todos los movimientos de un año. Nunca lanza excepciones.
      * Efectos: un GET a la red (el token viaja en la URL) y, si la respuesta es válida, guarda la
      * copia del año en localStorage. Si falla, no toca la copia guardada.
      */
     ```
   - Sustituye el comentario de `sumar` por `/** Suma las cantidades en céntimos para no arrastrar errores de decimales. */`
   - Encima de `export function euros`: `/** Importe con formato español, p. ej. "12,50 €". */`

9. **src/components/AppIcon.vue** — En `<script setup>`, sustituye la línea `defineProps<{ name: IconName }>()` por:
   ```ts
   defineProps<{
     /** Nombre del icono (una clave de `icons` en icons.ts). */
     name: IconName
   }>()
   ```
   y añade como primeras líneas del script:
   ```ts
   // Pinta un icono de línea por su nombre. Mide 1em y hereda el color: el tamaño y el color se
   // cambian con font-size y color desde quien lo usa. Es decorativo (aria-hidden).
   ```

10. **src/components/AvisoFallo.vue** — Sustituye las dos líneas de `defineProps` y `defineEmits` por:
    ```ts
    // Franja ámbar "no se ha podido actualizar" con botón Reintentar. La usan Nuevo (catálogo) y
    // Registros (movimientos); quien la usa decide el texto y qué significa reintentar.
    defineProps<{
      /** Texto del aviso. */
      mensaje: string
      /** Mientras es true, el botón se desactiva y dice "Reintentando…". */
      cargando: boolean
    }>()
    const emit = defineEmits<{
      /** Se ha pulsado "Reintentar". */
      reintentar: []
    }>()
    ```
    - Comprobación de la fase: `npm run build` sin errores.

### Fase 2: App.vue (gesto, barra inferior, transición)

11. **Crear src/pantallas.ts**:
    ```ts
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
    ```

12. **Crear src/composables/useDeslizar.ts**:
    ```ts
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
    ```

13. **Crear src/estilos/transicion-pantallas.css**:
    ```css
    /* Deslizamiento entre pantallas. Lo carga App.vue (scoped).
       Las clases a-registros-* y a-nuevo-* las pone <Transition> de Vue según su "name". */
    .pantallas {
      position: relative;
      flex: 1;
      display: flex;
      flex-direction: column;
      transition: transform 0.25s ease;
    }

    /* Mientras se arrastra, la pantalla sigue al dedo sin retraso */
    .pantallas.arrastrando {
      transition: none;
      user-select: none;
    }

    .a-registros-enter-active,
    .a-registros-leave-active,
    .a-nuevo-enter-active,
    .a-nuevo-leave-active {
      transition: transform 0.3s cubic-bezier(0.2, 0.8, 0.2, 1);
    }

    /* La que sale se superpone (no empuja a la que entra) */
    .a-registros-leave-active,
    .a-nuevo-leave-active {
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
    }

    /* Arrancan desde donde quedó el dedo (--desde) */
    .a-registros-enter-from {
      transform: translateX(calc(100% + var(--desde)));
    }

    .a-registros-leave-from,
    .a-nuevo-leave-from {
      transform: translateX(var(--desde));
    }

    .a-registros-leave-to {
      transform: translateX(-100%);
    }

    .a-nuevo-enter-from {
      transform: translateX(calc(-100% + var(--desde)));
    }

    .a-nuevo-leave-to {
      transform: translateX(100%);
    }

    @media (prefers-reduced-motion: reduce) {
      .pantallas,
      .a-registros-enter-active,
      .a-registros-leave-active,
      .a-nuevo-enter-active,
      .a-nuevo-leave-active {
        transition: none;
      }
    }
    ```

14. **Crear src/components/BarraNavegacion.vue** con este script y plantilla:
    ```vue
    <script setup lang="ts">
    // Barra inferior fija con los botones de pantalla y la pastilla que se desliza bajo el activo.
    // No cambia de pantalla por sí misma: avisa a App.vue, que es quien manda.
    // La pastilla (.selector::before) está pensada para exactamente dos botones.
    import AppIcon from './AppIcon.vue'
    import { pantallas, type Pantalla } from '../pantallas'

    defineProps<{
      /** Pantalla que se está viendo. */
      pantalla: Pantalla
    }>()
    const emit = defineEmits<{
      /** Se ha pulsado el botón de una pantalla. */
      cambiar: [id: Pantalla]
    }>()
    </script>

    <template>
      <nav class="nav" aria-label="Pantallas">
        <div class="selector" :class="{ segunda: pantalla === 'registros' }">
          <button
            v-for="p in pantallas"
            :key="p.id"
            type="button"
            :class="{ on: pantalla === p.id }"
            :aria-current="pantalla === p.id ? 'page' : undefined"
            @click="emit('cambiar', p.id)"
          ><AppIcon :name="p.icon" class="nav-icon" />{{ p.label }}</button>
        </div>
      </nav>
    </template>
    ```
    Después añade `<style scoped>` y copia tal cual de `src/App.vue`: `.nav`, `.selector`, `.selector::before` (con su comentario), `.selector.segunda::before`, `.selector button`, `.selector button.on`, `.nav-icon`. Al final del mismo bloque:
    ```css
    @media (prefers-reduced-motion: reduce) {
      .selector::before,
      .selector button {
        transition: none;
      }
    }
    ```

15. **Reescribir src/App.vue** (Write, contenido completo):
    ```vue
    <script setup lang="ts">
    // Marco de la app. Muestra una de las dos pantallas (MainForm = Nuevo, RegistrosView =
    // Registros) y la barra inferior. Se cambia con la barra o deslizando (composables/useDeslizar.ts),
    // siempre a través de cambiarPantalla().
    import { ref } from 'vue'
    import BarraNavegacion from './components/BarraNavegacion.vue'
    import MainForm from './components/MainForm.vue'
    import RegistrosView from './components/RegistrosView.vue'
    import { useDeslizar } from './composables/useDeslizar'
    import type { Pantalla } from './pantallas'

    const pantalla = ref<Pantalla>('nuevo')
    const formulario = ref<InstanceType<typeof MainForm> | null>(null)

    // Las pantallas están "una al lado de la otra": Nuevo a la izquierda, Registros a la derecha.
    // La transición desliza la que sale y la que entra en el sentido que toca.
    const transicion = ref<'a-registros' | 'a-nuevo'>('a-registros')
    const desde = ref(0) // px desde los que arranca la transición (lo arrastrado al soltar)

    // La pantalla a la que se iría arrastrando en ese sentido (o null si no hay)
    const destinoDe = (dx: number): Pantalla | null =>
      dx < 0 ? (pantalla.value === 'nuevo' ? 'registros' : null) : (pantalla.value === 'registros' ? 'nuevo' : null)

    const { arrastre, arrastrando, alPulsar, alMover, alSoltar, terminarArrastre, alClicar, alPulsarCaptura } =
      useDeslizar(destinoDe, cambiarPantalla)

    function cambiarPantalla(id: Pantalla, arrastrado = 0) {
      if (id === pantalla.value) return
      transicion.value = id === 'registros' ? 'a-registros' : 'a-nuevo'
      desde.value = arrastrado
      arrastre.value = 0
      pantalla.value = id
      window.scrollTo(0, 0)
    }

    // Registros pide ir a Ajustes cuando falta el token; Ajustes vive dentro de Nuevo
    function irAAjustes() {
      cambiarPantalla('nuevo')
      formulario.value?.abrirAjustes()
    }
    </script>

    <template>
      <div
        class="marco"
        @pointerdown.capture="alPulsarCaptura"
        @pointerdown="alPulsar"
        @pointermove="alMover"
        @pointerup="alSoltar"
        @pointercancel="terminarArrastre"
        @click.capture="alClicar"
      >
        <div
          class="pantallas"
          :class="{ arrastrando }"
          :style="{ transform: arrastre ? `translateX(${arrastre}px)` : undefined, '--desde': `${desde}px` }"
        >
          <!-- v-show y no v-if: así no se pierde lo escrito al cambiar de pantalla.
               Cada pantalla debe tener un único elemento raíz para que la transición funcione -->
          <Transition :name="transicion">
            <MainForm ref="formulario" v-show="pantalla === 'nuevo'" />
          </Transition>
          <Transition :name="transicion">
            <RegistrosView v-show="pantalla === 'registros'" :activa="pantalla === 'registros'" @ajustes="irAAjustes" />
          </Transition>
        </div>

        <BarraNavegacion :pantalla="pantalla" @cambiar="cambiarPantalla" />
      </div>
    </template>

    <style scoped src="./estilos/transicion-pantallas.css"></style>

    <style scoped>
    .marco {
      min-height: 100vh;
      min-height: 100dvh;
      display: flex;
      flex-direction: column;
      /* El scroll vertical y el zoom siguen siendo del navegador; el arrastre horizontal llega como gesto */
      touch-action: pan-y pinch-zoom;
      /* Recorta lo que se sale por los lados al deslizar; "clip" y no "hidden" porque "hidden"
         crea un contenedor de scroll y rompería los elementos sticky (barras inferiores) */
      overflow-x: clip;
    }
    </style>
    ```
    - Comprobación de la fase: `npm run build` sin errores.

### Fase 3: pantalla Nuevo (MainForm.vue)

No modifiques `MainForm.vue` hasta el paso 29: de él se copian los estilos.

16. **Crear src/estilos/botones.css**:
    ```css
    /* Base de los botones de la pantalla Nuevo y botón principal (Guardar / Enviar).
       Se carga con <style scoped src> en cada componente de Nuevo que tiene botones. */
    button {
      font-family: inherit;
      color: inherit;
    }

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
    ```

17. **Crear src/estilos/campos.css**:
    ```css
    /* Etiquetas de sección y campos de texto de la pantalla Nuevo. Se carga con <style scoped src>. */
    .section-label {
      font-size: 0.8rem;
      font-weight: 500;
      color: var(--muted);
      margin: 14px 0 6px;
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

    .date-input:focus,
    .text-input:focus,
    .ajustes input:focus {
      outline: none;
      border-color: var(--brand);
    }

    /* En pantallas bajas se aprietan los espacios para que quepa todo */
    @media (max-height: 700px) {
      .section-label {
        margin: 8px 0 4px;
      }
    }
    ```

18. **Crear src/estilos/tarjeta.css**:
    ```css
    /* Cantidad, concepto y etiquetas de un movimiento. Los comparten el diálogo de confirmación y
       la tarjeta de resultado. Se carga con <style scoped src>. */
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
    ```

19. **Crear src/formulario.ts**:
    ```ts
    // Tipos y funciones puras del formulario de alta (pantalla Nuevo): tipo de movimiento, fecha
    // elegida y cantidad escrita. No tocan la red ni localStorage.
    import type { IconName } from './icons'

    /** Tipo de movimiento elegido en el selector. */
    export type Tipo = 'gasto' | 'ingreso' | 'inversion'

    /** Opciones del selector de tipo. Las etiquetas son del cliente, no vienen del backend. */
    export const tipos: { id: Tipo; label: string }[] = [
      { id: 'gasto', label: 'Gasto' },
      { id: 'ingreso', label: 'Ingreso' },
      { id: 'inversion', label: 'Inversión' }
    ]

    /** Opción de fecha elegida. */
    export type ModoFecha = 'hoy' | 'ayer' | 'otra'

    /** Categoría de gasto lista para pintar. */
    export interface CategoriaVista {
      value: string
      label: string
      icon: IconName
    }

    /** Fecha local en formato AAAA-MM-DD, el que usa <input type="date">. */
    export function toInputDate(d: Date): string {
      const m = String(d.getMonth() + 1).padStart(2, '0')
      const day = String(d.getDate()).padStart(2, '0')
      return `${d.getFullYear()}-${m}-${day}`
    }

    /**
     * Fecha del movimiento según lo elegido.
     * El texto AAAA-MM-DD se trocea a mano: `new Date('AAAA-MM-DD')` lo interpretaría como UTC y
     * podría salir el día anterior.
     * @param modo Hoy, Ayer u Otra
     * @param fechaOtra valor del campo de fecha; solo se usa con "otra" y si no está vacío
     */
    export function fechaSeleccionada(modo: ModoFecha, fechaOtra: string): Date {
      const d = new Date()
      if (modo === 'ayer') d.setDate(d.getDate() - 1)
      if (modo === 'otra' && fechaOtra) {
        const [y = d.getFullYear(), m = d.getMonth() + 1, day = d.getDate()] = fechaOtra.split('-').map(Number)
        return new Date(y, m - 1, day)
      }
      return d
    }

    /**
     * Convierte la cantidad escrita a número. Acepta coma o punto decimal.
     * @returns la cantidad redondeada a 2 decimales, o null si está vacía, no es un número o no es > 0
     */
    export function parseCantidad(texto: string): number | null {
      const n = Number(texto.replace(',', '.').trim())
      return texto.trim() !== '' && Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : null
    }
    ```

20. **Crear los cuatro composables de Nuevo.**

    `src/composables/useToken.ts`:
    ```ts
    // Token de acceso y panel de Ajustes de la pantalla Nuevo.
    import { ref } from 'vue'
    import { CLAVE_TOKEN } from '../config'

    /**
     * Estado del token y del panel de Ajustes.
     * Efectos: lee el token de localStorage al crearse y lo escribe al guardar.
     * @param alGuardar se llama después de guardar el token (para volver a pedir el catálogo)
     * @returns `token` (el guardado), `tokenInput` (lo escrito en el panel), `showAjustes`, y las
     * funciones `guardarToken`, `toggleAjustes` y `abrirAjustes`
     */
    export function useToken(alGuardar: () => void) {
      const token = ref(localStorage.getItem(CLAVE_TOKEN) ?? '')
      const tokenInput = ref(token.value)
      const showAjustes = ref(!token.value) // sin token, el panel se abre solo

      function guardarToken() {
        token.value = tokenInput.value.trim()
        localStorage.setItem(CLAVE_TOKEN, token.value)
        showAjustes.value = !token.value
        alGuardar()
      }

      function toggleAjustes() {
        tokenInput.value = token.value // descarta lo escrito y no guardado
        showAjustes.value = !showAjustes.value
      }

      // La usa la pantalla Registros (a través de App.vue) cuando falta el token
      function abrirAjustes() {
        tokenInput.value = token.value
        showAjustes.value = true
      }

      return { token, tokenInput, showAjustes, guardarToken, toggleAjustes, abrirAjustes }
    }
    ```

    `src/composables/useCatalogoRemoto.ts`:
    ```ts
    // Descarga del catálogo desde la pantalla Nuevo y aviso si falla. La petición y la validación
    // están en catalogo.ts; aquí está el estado de la interfaz.
    import { computed, onMounted, ref, type Ref } from 'vue'
    import { descargarCatalogo, type Catalogo, type FalloCatalogo } from '../catalogo'
    import { ENDPOINT } from '../config'

    /**
     * Pide el catálogo al montar el componente y cada vez que se llame a `cargarCatalogo`.
     * Efectos: un GET a la red (solo si hay token) y la copia en localStorage (ver catalogo.ts).
     * Debe llamarse dentro de <script setup>, porque usa onMounted.
     * @param token token guardado
     * @param aplicar se llama con el catálogo nuevo cuando la descarga sale bien
     * @returns `avisoCatalogo` (texto del aviso o null), `cargandoCatalogo` y `cargarCatalogo`
     */
    export function useCatalogoRemoto(token: Ref<string>, aplicar: (nuevo: Catalogo) => void) {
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
          aplicar(resultado.catalogo)
        } else {
          falloCatalogo.value = resultado
        }
      }
      onMounted(cargarCatalogo)

      return { avisoCatalogo, cargandoCatalogo, cargarCatalogo }
    }
    ```

    `src/composables/useResultado.ts`:
    ```ts
    // Datos de la tarjeta de resultado (éxito o error) de un envío. El diálogo de confirmación
    // muestra los mismos datos, así que también salen de aquí.
    import { computed, ref } from 'vue'

    /**
     * Estado de la tarjeta de resultado.
     * Efectos: la tarjeta de éxito programa un temporizador para cerrarse sola a los 6 s.
     * @returns las refs que pinta la interfaz, `cantidadGuardada` (con formato), `cerrarResultado`
     * y `mostrarResultado(ok, mensaje, conDatos)`
     */
    export function useResultado() {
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
        // Se anula el temporizador anterior para que no cierre antes de tiempo la tarjeta nueva
        if (resultTimer) clearTimeout(resultTimer)
        if (ok) resultTimer = setTimeout(cerrarResultado, 6000)
      }

      return {
        showResult, resultOk, resultConDatos, result, resultFecha, resultTipoGasto, resultCantidad, resultConcepto,
        cantidadGuardada, cerrarResultado, mostrarResultado
      }
    }
    ```

    `src/composables/useEnvio.ts`:
    ```ts
    // Envío de un movimiento a la hoja en dos tiempos: primero se pide confirmación (no se envía
    // nada) y, al confirmar, se hace el POST. El formulario valida y monta los datos antes de
    // llamar aquí. El formato de lo que se envía está en .claude/knowledge/contracts.md.
    import { ref } from 'vue'
    import { ENDPOINT } from '../config'
    import type { useResultado } from './useResultado'

    /** Lo que se envía al Apps Script. No cambiar nombres ni tipos sin cambiar también el script. */
    export interface MovimientoEnvio {
      token: string
      anio: number
      mes: string | undefined
      dia: number
      tipoGasto: string
      concepto: string
      cantidad: number
    }

    interface Opciones {
      /** Tarjeta de resultado donde se vuelca lo enviado y la respuesta. */
      resultado: ReturnType<typeof useResultado>
      /** Abre el diálogo de confirmación. */
      abrirDialogo: () => void
      /** Cierra el diálogo de confirmación. */
      cerrarDialogo: () => void
      /** Se llama solo cuando el servidor confirma que ha guardado. */
      alGuardar: () => void
    }

    /**
     * Confirmación y envío de un movimiento.
     * @returns `loading` (envío en curso), `pendiente` (movimiento sin confirmar),
     * `pedirConfirmacion(payload, fecha)` y `confirmarEnvio()`, que hace el POST a la red
     */
    export function useEnvio({ resultado, abrirDialogo, cerrarDialogo, alGuardar }: Opciones) {
      const loading = ref(false)
      // Movimiento a la espera de que se confirme en el diálogo
      const pendiente = ref<MovimientoEnvio | null>(null)

      function pedirConfirmacion(payload: MovimientoEnvio, fecha: Date) {
        resultado.cerrarResultado()
        // La tarjeta parte de lo enviado; si va bien, se sustituye por lo que devuelva el servidor.
        // La fecha es siempre la elegida en el formulario
        resultado.resultFecha.value = fecha.toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' })
        resultado.resultTipoGasto.value = payload.tipoGasto
        resultado.resultCantidad.value = String(payload.cantidad)
        resultado.resultConcepto.value = payload.concepto

        pendiente.value = payload
        abrirDialogo()
      }

      async function confirmarEnvio() {
        const payload = pendiente.value
        if (!payload) return
        pendiente.value = null // evita un segundo envío con un doble toque
        cerrarDialogo()

        loading.value = true
        try {
          // Sin cabecera Content-Type a propósito: el cuerpo viaja como text/plain y así el navegador
          // no hace la petición previa (preflight) de CORS, que Apps Script no admite
          const res = await fetch(ENDPOINT, { method: 'POST', body: JSON.stringify(payload) })
          const json = await res.json()

          if (json.ok) {
            // El servidor repite lo que ha guardado; lo que falte se queda con lo enviado
            if (json.tipoGasto) resultado.resultTipoGasto.value = String(json.tipoGasto).replace(/#/g, '').trim()
            if (json.cantidad != null) resultado.resultCantidad.value = String(json.cantidad)
            if (json.concepto) resultado.resultConcepto.value = String(json.concepto)
            resultado.mostrarResultado(true, json.message ?? 'Guardado')
            alGuardar()
          } else {
            resultado.mostrarResultado(false, String(json.error))
          }
        } catch (error) {
          resultado.mostrarResultado(false, (error as Error).message)
        } finally {
          loading.value = false
        }
      }

      return { loading, pendiente, pedirConfirmacion, confirmarEnvio }
    }
    ```

En los pasos 21 a 27 cada archivo se crea en `src/components/nuevo/`. El script y la plantilla se dan completos. Los estilos: primero las líneas `<style scoped src="...">` indicadas y después un `<style scoped>` con las reglas copiadas tal cual de `src/components/MainForm.vue`, en el orden listado.

21. **PanelAjustes.vue**
    ```vue
    <script setup lang="ts">
    // Panel de Ajustes de la pantalla Nuevo: pegar y guardar el token. El estado y el guardado
    // están en composables/useToken.ts.
    const tokenInput = defineModel<string>({ required: true }) // v-model: lo escrito, aún sin guardar

    defineProps<{
      /** true si no hay token guardado: se muestra la explicación. */
      sinToken: boolean
    }>()
    const emit = defineEmits<{
      /** Se ha pulsado "Guardar". */
      guardar: []
    }>()
    </script>

    <template>
      <section class="ajustes">
        <label for="token">Token de acceso</label>
        <div class="ajustes-row">
          <input id="token" type="password" v-model="tokenInput" placeholder="Pega aquí tu token" autocomplete="off" />
          <button type="button" class="btn-sec" @click="emit('guardar')">Guardar</button>
        </div>
        <p v-if="sinToken" class="hint">Necesitas un token para poder guardar movimientos.</p>
      </section>
    </template>

    <style scoped src="../../estilos/botones.css"></style>
    <style scoped src="../../estilos/campos.css"></style>
    ```
    Reglas a copiar: `.ajustes`, `.ajustes-row`, `.hint`, `.ajustes input` (la que tiene solo `flex: 1; min-width: 0;`), `.btn-sec`.

22. **SelectorTipo.vue**
    ```vue
    <script setup lang="ts">
    // Selector segmentado Gasto / Ingreso / Inversión.
    import { tipos, type Tipo } from '../../formulario'

    const tipo = defineModel<Tipo>({ required: true }) // v-model: tipo elegido
    </script>

    <template>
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
    </template>

    <style scoped src="../../estilos/botones.css"></style>
    ```
    Reglas a copiar: `.seg`, `.seg button`, `.seg button.on`; y al final:
    ```css
    /* En pantallas bajas se aprietan los espacios para que quepa todo */
    @media (max-height: 700px) {
      .seg {
        margin-top: 2px;
      }
    }
    ```

23. **RejillaCategorias.vue**
    ```vue
    <script setup lang="ts">
    // Rejilla de categorías de gasto, con el botón "Más" en pantallas bajas.
    // MainForm guarda la categoría elegida y si la lista está desplegada, porque este componente
    // desaparece al elegir Ingreso o Inversión y no debe olvidarlas.
    import { computed, onMounted, onUnmounted, ref } from 'vue'
    import AppIcon from '../AppIcon.vue'
    import type { CategoriaVista } from '../../formulario'

    const props = defineProps<{
      /** Categorías en el orden del catálogo (las primeras son las más usadas). */
      categorias: CategoriaVista[]
    }>()
    const categoria = defineModel<string>({ required: true }) // v-model: "value" elegido
    const verTodas = defineModel<boolean>('verTodas', { required: true }) // v-model:verTodas: lista desplegada

    const NUM_PRINCIPALES = 7 // las que se ven plegadas; con "Más" hacen 8 huecos (2 filas)
    const COLUMNAS = 4

    // En pantallas altas caben todas las categorías y no hace falta el botón "Más"
    const consultaAlta = window.matchMedia('(min-height: 840px)')
    const pantallaAlta = ref(consultaAlta.matches)
    const actualizarAlta = () => { pantallaAlta.value = consultaAlta.matches }
    onMounted(() => consultaAlta.addEventListener('change', actualizarAlta))
    onUnmounted(() => consultaAlta.removeEventListener('change', actualizarAlta))

    const listaCompleta = computed(() => verTodas.value || pantallaAlta.value)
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
      <div class="categorias" :style="{ '--filas': filasCategorias }">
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
    ```
    Reglas a copiar: `.categorias` (con su comentario), `.grid`, `.cat`, `.cat-icon`, `.cat-label`, `.cat.inicio-fila`, `.cat.on`, `.cat.on .cat-icon`; y al final:
    ```css
    /* En pantallas bajas se aprietan los espacios para que quepa todo */
    @media (max-height: 700px) {
      .grid {
        grid-auto-rows: minmax(52px, 1fr);
      }
    }
    ```

24. **SelectorFecha.vue** (tiene dos elementos raíz a propósito: no los envuelvas en un `div`)
    ```vue
    <script setup lang="ts">
    // Fecha del movimiento: botones Hoy / Ayer / Otra, y un campo de fecha con "Otra".
    // Tiene dos elementos raíz para que ambos sean hijos directos del formulario (es flexbox).
    import AppIcon from '../AppIcon.vue'
    import type { ModoFecha } from '../../formulario'

    const modo = defineModel<ModoFecha>('modo', { required: true }) // v-model:modo
    const fecha = defineModel<string>('fecha', { required: true }) // v-model:fecha, en formato AAAA-MM-DD

    defineProps<{
      /** true si no hay categorías encima: el bloque se empuja hacia abajo, cerca del pulgar. */
      abajo: boolean
    }>()
    </script>

    <template>
      <div class="section-label" :class="{ 'bloque-inferior': abajo }">Fecha</div>
      <div class="chips">
        <button type="button" class="chip" :class="{ on: modo === 'hoy' }" @click="modo = 'hoy'">Hoy</button>
        <button type="button" class="chip" :class="{ on: modo === 'ayer' }" @click="modo = 'ayer'">Ayer</button>
        <button type="button" class="chip" :class="{ on: modo === 'otra' }" @click="modo = 'otra'"><AppIcon name="calendar" />Otra</button>
        <input v-if="modo === 'otra'" v-model="fecha" type="date" class="date-input" aria-label="Fecha" required />
      </div>
    </template>

    <style scoped src="../../estilos/botones.css"></style>
    <style scoped src="../../estilos/campos.css"></style>
    ```
    Reglas a copiar: `.section-label.bloque-inferior`, `.chips`, `.chip`, `.chip.on`.

25. **BarraCantidad.vue**
    ```vue
    <script setup lang="ts">
    // Barra fija inferior del formulario: cantidad en euros y botón de guardar (submit del <form>
    // de MainForm).
    const cantidad = defineModel<string>({ required: true }) // v-model: texto escrito, sin convertir

    defineProps<{
      /** Texto del botón ("Guardar gasto", "Enviando…"…). */
      textoBoton: string
    }>()
    </script>

    <template>
      <div class="dock">
        <label class="amount">
          <input
            id="cantidad"
            v-model="cantidad"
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
    </template>

    <style scoped src="../../estilos/botones.css"></style>
    ```
    Reglas a copiar: `.dock` (con su comentario), `.amount`, `.amount input`, `@supports (field-sizing: content) { … }` (con su comentario), `.amount input:focus`, `.eur`; y al final:
    ```css
    /* En pantallas bajas se aprietan los espacios para que quepa todo */
    @media (max-height: 700px) {
      .dock {
        gap: 22px;
        margin-top: 10px;
        padding: 4px 16px 12px;
      }
    }
    ```

26. **DialogoConfirmar.vue**
    ```vue
    <script setup lang="ts">
    // Diálogo nativo que resume el movimiento antes de enviarlo (la app no puede borrar lo enviado).
    // Se abre y se cierra por ref con abrir() y cerrar(). Cerrar con su botón o con Escape emite
    // "cerrado". El gesto de deslizar no empieza sobre un <dialog>.
    import { ref } from 'vue'
    import AppIcon from '../AppIcon.vue'
    import type { CategoriaVista, Tipo } from '../../formulario'

    defineProps<{
      /** Tipo elegido; decide la pregunta del título. */
      tipo: Tipo
      /** Nombre del tipo, que se muestra si no hay categoría. */
      tipoLabel: string
      /** Cantidad ya con formato, sin el símbolo €. */
      cantidad: string
      concepto: string
      /** Categoría, si el movimiento es un gasto reconocido. */
      categoria?: CategoriaVista
      /** Fecha ya con formato. */
      fecha: string
    }>()
    const emit = defineEmits<{
      /** Se ha pulsado "Enviar". */
      enviar: []
      /** El diálogo se ha cerrado, por el motivo que sea. */
      cerrado: []
    }>()

    const dialogo = ref<HTMLDialogElement | null>(null)

    // abrir(): muestra el diálogo como modal. cerrar(): lo cierra (y se emite "cerrado")
    defineExpose({
      abrir: () => dialogo.value?.showModal(),
      cerrar: () => dialogo.value?.close()
    })
    </script>

    <template>
      <dialog ref="dialogo" class="confirmar" aria-labelledby="confirmar-titulo" @close="emit('cerrado')">
        <h3 id="confirmar-titulo">¿Guardar {{ tipo === 'gasto' ? 'este gasto' : tipo === 'ingreso' ? 'este ingreso' : 'esta inversión' }}?</h3>
        <span class="result-amount">{{ cantidad }} €</span>
        <span class="result-concept">{{ concepto }}</span>
        <span class="result-tags">
          <span class="tag">
            <AppIcon v-if="categoria" :name="categoria.icon" />
            {{ categoria?.label ?? tipoLabel }}
          </span>
          <span class="tag"><AppIcon name="calendar" />{{ fecha }}</span>
        </span>
        <div class="confirmar-botones">
          <button type="button" class="btn-cancelar" @click="dialogo?.close()">Cerrar</button>
          <button type="button" class="submit" @click="emit('enviar')">Enviar</button>
        </div>
      </dialog>
    </template>

    <style scoped src="../../estilos/botones.css"></style>
    <style scoped src="../../estilos/tarjeta.css"></style>
    ```
    Reglas a copiar: `.confirmar` (con su comentario), `.confirmar[open]`, `.confirmar::backdrop`, `.confirmar h3`, `.confirmar .tag`, `.confirmar-botones`, `.confirmar-botones button`, `.btn-cancelar`.

27. **TarjetaResultado.vue**
    ```vue
    <script setup lang="ts">
    // Tarjeta flotante con el resultado del envío (verde si se ha guardado, roja si no). No bloquea
    // el formulario. Los datos y el cierre automático están en composables/useResultado.ts.
    import AppIcon from '../AppIcon.vue'
    import type { CategoriaVista } from '../../formulario'

    defineProps<{
      /** Si la tarjeta se ve. */
      visible: boolean
      /** true = guardado; false = error. */
      ok: boolean
      /** Con éxito es el título; con error, el motivo. */
      mensaje: string
      /** Si se muestran los datos del movimiento (no, p. ej., con una cantidad no válida). */
      conDatos: boolean
      /** Cantidad ya con formato, sin el símbolo €. */
      cantidad: string
      concepto: string
      /** Fecha ya con formato. */
      fecha: string
      /** Texto "tipoGasto", que se muestra si no hay categoría. */
      tipoGasto: string
      /** Categoría, si se reconoce. */
      categoria?: CategoriaVista
    }>()
    const emit = defineEmits<{
      /** Se ha pulsado la X. */
      cerrar: []
    }>()
    </script>

    <template>
      <!-- En body, para que se vea aunque se cambie de pantalla mientras se envía. Además, dentro de
           una pantalla que se está deslizando (transform), position: fixed no iría fijo a la ventana -->
      <Teleport to="body">
      <Transition name="aviso">
        <div v-if="visible" class="result" :class="ok ? 'ok' : 'err'" :role="ok ? 'status' : 'alert'">
          <span class="result-icon"><AppIcon :name="ok ? 'check' : 'alert'" /></span>
          <div class="result-body">
            <span class="result-title">{{ ok ? mensaje : 'No se ha podido guardar' }}</span>
            <span v-if="!ok" class="result-reason">{{ mensaje }}</span>
            <span v-if="conDatos" class="result-amount">{{ cantidad }} €</span>
            <span v-if="conDatos" class="result-concept">{{ concepto }}</span>
            <span v-if="conDatos" class="result-tags">
              <span class="tag">
                <AppIcon v-if="categoria" :name="categoria.icon" />
                {{ categoria?.label ?? tipoGasto }}
              </span>
              <span class="tag"><AppIcon name="calendar" />{{ fecha }}</span>
            </span>
          </div>
          <button type="button" class="result-close" aria-label="Cerrar" @click="emit('cerrar')"><AppIcon name="close" /></button>
        </div>
      </Transition>
      </Teleport>
    </template>

    <style scoped src="../../estilos/botones.css"></style>
    <style scoped src="../../estilos/tarjeta.css"></style>
    ```
    Reglas a copiar: `.result` (con sus comentarios internos), `.result.err`, `.result-icon`, `.result-body`, `.result-title`, `.result-reason`, `.result-close`, `.aviso-enter-active, .aviso-leave-active`, `.aviso-enter-from, .aviso-leave-to`, `@media (prefers-reduced-motion: reduce) { … }`. La primera línea de este `<style scoped>` es el comentario `/* Resultado: aviso flotante arriba, para no mover los controles ni taparlos */`.

28. **Comprobación intermedia**: los 7 archivos existen en `src/components/nuevo/` y `npm run build` sigue sin errores. No continúes si falla.

29. **Reescribir src/components/MainForm.vue.** El `<script setup>` y `<template>` se sustituyen por estos. Del `<style scoped>` original solo quedan las reglas listadas debajo.
    ```vue
    <script setup lang="ts">
    // Pantalla "Nuevo": alta de un movimiento. Este componente guarda lo que se va rellenando,
    // valida y monta lo que se envía; cada bloque de la pantalla está en components/nuevo/ y la
    // lógica en composables/ (token, catálogo, resultado y envío).
    // Expone abrirAjustes(), que App.vue llama cuando Registros pide el token.
    import { computed, ref } from 'vue'
    import AppIcon from './AppIcon.vue'
    import AvisoFallo from './AvisoFallo.vue'
    import BarraCantidad from './nuevo/BarraCantidad.vue'
    import DialogoConfirmar from './nuevo/DialogoConfirmar.vue'
    import PanelAjustes from './nuevo/PanelAjustes.vue'
    import RejillaCategorias from './nuevo/RejillaCategorias.vue'
    import SelectorFecha from './nuevo/SelectorFecha.vue'
    import SelectorTipo from './nuevo/SelectorTipo.vue'
    import TarjetaResultado from './nuevo/TarjetaResultado.vue'
    import { catalogoActual, type Catalogo } from '../catalogo'
    import { iconoGasto } from '../categorias'
    import { useCatalogoRemoto } from '../composables/useCatalogoRemoto'
    import { useEnvio, type MovimientoEnvio } from '../composables/useEnvio'
    import { useResultado } from '../composables/useResultado'
    import { useToken } from '../composables/useToken'
    import { MESES } from '../config'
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
    const textoBoton = computed(() => {
      if (loading.value) return 'Enviando…'
      return 'Guardar ' + tipos.find(t => t.id === tipo.value)!.label.toLowerCase()
    })

    // ---- Confirmación, envío y resultado ----
    const resultado = useResultado()
    const {
      showResult, resultOk, resultConDatos, result, resultFecha, resultTipoGasto, resultConcepto,
      cantidadGuardada, cerrarResultado, mostrarResultado
    } = resultado
    // Categoría con su nombre e icono de la app, si se reconoce
    const categoriaGuardada = computed(() => categorias.value.find(c => c.value === resultTipoGasto.value))

    const confirmacion = ref<InstanceType<typeof DialogoConfirmar> | null>(null)
    const { loading, pendiente, pedirConfirmacion, confirmarEnvio } = useEnvio({
      resultado,
      abrirDialogo: () => confirmacion.value?.abrir(),
      cerrarDialogo: () => confirmacion.value?.cerrar(),
      // Se conservan tipo, categoría y fecha para apuntar varios seguidos
      alGuardar: () => {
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

    // Valida y pide confirmación; no envía nada
    function handleSubmit() {
      if (!token.value) {
        showAjustes.value = true
        return
      }
      const cantidad = parseCantidad(cantidadTexto.value)
      if (cantidad === null) {
        mostrarResultado(false, 'Escribe una cantidad válida', false)
        return
      }

      const fecha = fechaSeleccionada(modoFecha.value, fechaOtra.value)
      const payload: MovimientoEnvio = {
        token: token.value,
        anio: fecha.getFullYear(),
        mes: MESES[fecha.getMonth()],
        dia: fecha.getDate(),
        tipoGasto: tipoGasto.value,
        concepto: concepto.value.trim(),
        cantidad
      }

      pedirConfirmacion(payload, fecha)
    }
    </script>

    <template>
      <div class="app">
        <header class="top">
          <h2>Gestor gastos</h2>
          <button type="button" class="icon-btn" aria-label="Ajustes" @click="toggleAjustes"><AppIcon name="settings" /></button>
        </header>

        <PanelAjustes v-if="showAjustes" v-model="tokenInput" :sin-token="!token" @guardar="guardarToken" />

        <AvisoFallo v-if="avisoCatalogo" :mensaje="avisoCatalogo" :cargando="cargandoCatalogo" @reintentar="cargarCatalogo" />

        <form :class="{ enviando: loading }" @submit.prevent="handleSubmit">
          <fieldset :disabled="loading">
            <!-- Orden pensado para el pulgar: lo menos usado arriba, lo principal en la barra inferior -->
            <SelectorTipo v-model="tipo" />

            <RejillaCategorias v-if="tipo === 'gasto'" v-model="categoria" v-model:verTodas="verTodas" :categorias="categorias" />

            <SelectorFecha v-model:modo="modoFecha" v-model:fecha="fechaOtra" :abajo="tipo !== 'gasto'" />

            <label for="concepto" class="section-label">Concepto</label>
            <input id="concepto" v-model="concepto" type="text" class="text-input" required placeholder="Café con leche" />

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
          :ok="resultOk"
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
    <style scoped src="../estilos/campos.css"></style>
    ```
    El `<style scoped>` que queda contiene SOLO estas reglas, tal cual y en este orden: `.app`, `.top`, `form` (con su comentario), `.top h2`, `.icon-btn`, `fieldset` (con su comentario), `form.enviando`, `.text-input` (la que tiene `width: 100%` y `scroll-margin-bottom`). Se eliminan todas las demás, incluida la regla `button { … }` (ahora en botones.css).
    - Comprobación: `npm run build` sin errores. `MainForm.vue` tiene menos de 300 líneas.

### Fase 4: pantalla Registros

30. **Mover tres componentes** a `src/components/registros/`:
    ```powershell
    New-Item -ItemType Directory -Force src\components\registros | Out-Null
    Move-Item src\components\ListaMovimientos.vue src\components\registros\
    Move-Item src\components\DesgloseGastos.vue src\components\registros\
    Move-Item src\components\FiltroTipos.vue src\components\registros\
    ```
    Después, con Edit, en esos tres archivos cambia las rutas de los `import`: `'./AppIcon.vue'` → `'../AppIcon.vue'`, `'../registros'` → `'../../registros'`, `'../catalogo'` → `'../../catalogo'`, `'../categorias'` → `'../../categorias'`, `'../icons'` → `'../../icons'`. (El build fallará hasta el paso 39.)

31. **src/components/registros/ListaMovimientos.vue** — Solo comentarios. Primeras líneas del script:
    ```ts
    // Lista de movimientos del mes agrupados por día, lo más reciente arriba, con el total de gastos
    // de cada día. Recibe los movimientos ya filtrados.
    ```
    Sustituye el bloque `defineProps` por:
    ```ts
    const props = defineProps<{
      /** Movimientos a mostrar, todos del mismo mes. */
      movimientos: MovimientoVista[]
      /** Año y mes (0-11) mostrados; sirven para saber el día de la semana. */
      anio: number
      mes: number
    }>()
    ```
    Encima de `filas: [...lista].reverse(),` añade `// Dentro del día, al revés que en la hoja: lo último apuntado arriba`.

32. **src/components/registros/DesgloseGastos.vue** — Solo comentarios. Primeras líneas del script:
    ```ts
    // Desglose de gastos del mes por categoría, de mayor a menor, con porcentaje y barra.
    ```
    Sustituye las líneas de `defineProps` y `defineEmits` por:
    ```ts
    const props = defineProps<{
      /** Categorías de gasto con movimientos en el mes. */
      categorias: ResumenCategoria[]
      /** Total de gastos del mes (el 100 %). */
      total: number
    }>()
    const emit = defineEmits<{
      /** Se ha tocado una categoría (su "value"), para filtrar por ella. */
      elegir: [value: string]
    }>()
    ```
    Encima de la línea `return { ...c, porcentaje: ...` añade `// El ancho se limita a 0-100: con devoluciones (importes negativos) la parte puede salirse`.

33. **Crear src/components/registros/PanelFiltro.vue** (dos elementos raíz a propósito). Cópialo ANTES de modificar FiltroTipos.vue (paso 34).
    ```vue
    <script setup lang="ts">
    // Desplegable del filtro de movimientos: casillas de selección múltiple y capa de fondo que lo
    // cierra al tocar fuera. FiltroTipos.vue decide cuándo existe. Los dos elementos llevan
    // data-no-deslizar para que arrastrar sobre ellos no cambie de pantalla.
    import AppIcon from '../AppIcon.vue'
    import { FILTRO_GASTOS } from '../../categorias'
    import type { IconName } from '../../icons'
    import type { ResumenCategoria } from '../../registros'

    const props = defineProps<{
      /** Valores marcados; vacía = "Todos". */
      seleccion: string[]
      /** Ingresos e inversión, si hay en el mes. */
      otras: { value: string; label: string; icon: IconName }[]
      /** Categorías de gasto del mes. */
      gastos: ResumenCategoria[]
      /** Alto máximo CSS, calculado al abrir. */
      altoMaximo: string
    }>()
    const emit = defineEmits<{
      /** Nueva selección. */
      'update:seleccion': [valor: string[]]
      /** Cerrar el desplegable. */
      cerrar: []
    }>()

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
      <div class="fondo" data-no-deslizar @click="emit('cerrar')"></div>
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
          <button type="button" class="listo" @click="emit('cerrar')">Listo</button>
        </div>
      </div>
    </template>
    ```
    Después añade `<style scoped>` copiando tal cual de `FiltroTipos.vue`, en este orden: `button`, `.fondo` (con su comentario), `.panel`, `.opciones`, `.opcion`, `.casilla`, `.opcion[aria-checked='true'] .casilla`, `.opcion-icono`, `.nombre`, `.numero, .titulo`, `.titulo`, `hr`, `.pie`, `.pie button`, `.pie .listo`.

34. **Reescribir el script y la plantilla de src/components/registros/FiltroTipos.vue**:
    ```vue
    <script setup lang="ts">
    // Botón del filtro de movimientos con su resumen ("3 mov. · 12,00 €"). El desplegable con las
    // opciones es PanelFiltro.vue. La selección la guarda quien usa este componente.
    import { computed, ref } from 'vue'
    import AppIcon from '../AppIcon.vue'
    import PanelFiltro from './PanelFiltro.vue'
    import { catalogoActual } from '../../catalogo'
    import { FILTRO_GASTOS, infoTipo } from '../../categorias'
    import type { IconName } from '../../icons'
    import { euros, type ResumenCategoria } from '../../registros'

    const props = defineProps<{
      /** Valores marcados; vacía = "Todos". Se usa con v-model:seleccion. */
      seleccion: string[]
      /** Ingresos e inversión, si hay en el mes. */
      otras: { value: string; label: string; icon: IconName }[]
      /** Categorías de gasto del mes. */
      gastos: ResumenCategoria[]
      /** Número de movimientos que pasan el filtro. */
      numero: number
      /** Su suma; null si lo filtrado mezcla tipos: no se muestra. */
      total: number | null
    }>()
    const emit = defineEmits<{
      /** Nueva selección. */
      'update:seleccion': [valor: string[]]
    }>()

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
      // Si los nombres no caben en el botón, se dice cuántos hay
      return nombres.length === 1 || juntos.length <= 22 ? juntos : `${nombres.length} categorías`
    })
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

        <PanelFiltro
          v-if="abierto"
          :seleccion="seleccion"
          :otras="otras"
          :gastos="gastos"
          :alto-maximo="altoMaximo"
          @update:seleccion="emit('update:seleccion', $event)"
          @cerrar="abierto = false"
        />
      </div>
    </template>
    ```
    Del `<style scoped>` de FiltroTipos.vue quedan SOLO: `button`, `.filtro`, `.linea`, `.boton`, `.boton.on`, `.texto`, `.resumen`. Elimina el resto.

35. **Crear src/composables/useRegistros.ts**:
    ```ts
    // Estado de la pantalla Registros: mes mostrado y movimientos del año (copia guardada y
    // descarga). La petición y la validación están en registros.ts.
    import { computed, ref, shallowRef, watch } from 'vue'
    import type { FalloCatalogo } from '../catalogo'
    import { CLAVE_TOKEN, ENDPOINT } from '../config'
    import { descargarRegistros, leerRegistrosGuardados, type Movimiento } from '../registros'

    /**
     * Mes mostrado y datos de su año. Cada vez que se entra en la pantalla se vuelve al mes actual y
     * se pide el año de nuevo (así se ve lo editado a mano en la hoja). Cambiar de mes dentro del
     * mismo año no hace peticiones.
     * Efectos: lee el token y las copias de localStorage; hace GET a la red. Usa watch, así que debe
     * llamarse dentro de <script setup>.
     * @param activa devuelve true cuando la pantalla Registros está a la vista
     * @returns `anio`, `mes` (0-11), `hayToken`, `movimientos` (null = no hay datos del año),
     * `cargando`, `aviso` (texto o null), `descargar`, `mover(paso)`, `enMesActual`, `irAMesActual`
     */
    export function useRegistros(activa: () => boolean) {
      // ---- Mes mostrado ----
      const inicio = new Date()
      const anio = ref(inicio.getFullYear())
      const mes = ref(inicio.getMonth()) // 0-11

      // ---- Datos del año mostrado ----
      const hayToken = ref(!!localStorage.getItem(CLAVE_TOKEN))
      // shallowRef: la lista se cambia entera, no hace falta vigilar cada movimiento
      const movimientos = shallowRef<Movimiento[] | null>(leerRegistrosGuardados(anio.value))
      const cargando = ref(false)
      const fallo = ref<FalloCatalogo | null>(null)

      const memoria = new Map<number, Movimiento[]>() // lo descargado en esta sesión
      let peticion = 0 // número de la última petición; las respuestas de números anteriores no se pintan

      // Mientras llega la respuesta se sigue viendo la copia
      async function descargar() {
        // El token se lee cada vez: se puede haber guardado en Ajustes después de crear la pantalla
        const token = localStorage.getItem(CLAVE_TOKEN) ?? ''
        hayToken.value = token !== ''
        if (!token) return

        const pedido = anio.value
        const id = ++peticion
        cargando.value = true

        const resultado = await descargarRegistros(ENDPOINT, token, pedido)
        if (resultado.ok) memoria.set(pedido, resultado.movimientos)
        // Ya hay una petición más nueva o se muestra otro año: pintar esta respuesta enseñaría
        // datos de un año equivocado
        if (id !== peticion) return

        cargando.value = false
        if (resultado.ok) {
          movimientos.value = resultado.movimientos
          fallo.value = null
        } else {
          fallo.value = resultado
        }
      }

      // Cambia el mes mostrado; devuelve true si además cambia el año
      function irA(nuevoAnio: number, nuevoMes: number): boolean {
        mes.value = nuevoMes
        if (nuevoAnio === anio.value) return false
        anio.value = nuevoAnio
        peticion++ // se descarta la respuesta pendiente del año anterior
        cargando.value = false
        fallo.value = null
        movimientos.value = memoria.get(nuevoAnio) ?? leerRegistrosGuardados(nuevoAnio)
        return true
      }

      function mover(paso: number) {
        const fecha = new Date(anio.value, mes.value + paso, 1) // Date ajusta el año al pasar de diciembre o enero
        if (irA(fecha.getFullYear(), fecha.getMonth())) descargar()
      }

      // Para el botón flotante "Mes actual", que solo se ve si se está en otro mes
      const enMesActual = computed(() => {
        const hoy = new Date()
        return anio.value === hoy.getFullYear() && mes.value === hoy.getMonth()
      })

      function irAMesActual() {
        const hoy = new Date()
        if (irA(hoy.getFullYear(), hoy.getMonth())) descargar()
      }

      // Cada vez que se entra en la pantalla: mes actual y se vuelve a pedir el año
      watch(activa, esActiva => {
        if (!esActiva) return
        const hoy = new Date()
        irA(hoy.getFullYear(), hoy.getMonth())
        descargar()
      })

      const aviso = computed(() => {
        const f = fallo.value
        if (!f) return null
        if (f.motivo === 'red') return 'Movimientos sin actualizar: no hay conexión'
        if (f.motivo === 'servidor') return `Movimientos sin actualizar: ${f.mensaje}`
        return 'Movimientos sin actualizar: respuesta no válida del servidor'
      })

      return { anio, mes, hayToken, movimientos, cargando, aviso, descargar, mover, enMesActual, irAMesActual }
    }
    ```

36. **Crear src/composables/useResumenMes.ts**:
    ```ts
    // Cálculos de la pantalla Registros sobre el mes mostrado: totales, filtro y desglose. No pide
    // nada a la red: trabaja con los movimientos del año ya cargados.
    import { computed, ref, type Ref } from 'vue'
    import { catalogoActual } from '../catalogo'
    import { FILTRO_GASTOS, infoTipo, type Clase } from '../categorias'
    import { MESES } from '../config'
    import { sumar, type Movimiento, type MovimientoVista, type ResumenCategoria } from '../registros'

    /** Pestaña visible bajo las tarjetas. */
    export type Vista = 'movimientos' | 'desglose'

    /**
     * Resumen, filtro y desglose del mes. La vista y el filtro se mantienen al cambiar de mes.
     * @param movimientos movimientos del año, o null si no hay datos
     * @param mes mes mostrado (0-11)
     * @returns `tarjetas`, `totalGastos`, `vista`, `seleccion` (vacía = "Todos"), `filtrarPor(value)`,
     * `filtrados`, `sumaFiltrada`, `otrasOpciones` y `categoriasDelMes`
     */
    export function useResumenMes(movimientos: Ref<Movimiento[] | null>, mes: Ref<number>) {
      const delMes = computed<MovimientoVista[]>(() =>
        (movimientos.value ?? [])
          .filter(m => m.mes === MESES[mes.value])
          .map(m => ({ ...m, ...infoTipo(m.tipoGasto, catalogoActual.value), clave: `${m.mes}-${m.tipoGasto}-${m.fila}` }))
      )

      const totalDe = (clase: Clase) => sumar(delMes.value.filter(m => m.clase === clase))
      const totalGastos = computed(() => totalDe('gasto'))

      // "filtro" es lo que se marca en el filtro al tocar la tarjeta
      const tarjetas = computed(() => [
        { label: 'Gastos', filtro: FILTRO_GASTOS, total: totalGastos.value },
        { label: 'Ingresos', filtro: catalogoActual.value.ingreso, total: totalDe('ingreso') },
        { label: 'Invertido', filtro: catalogoActual.value.inversion, total: totalDe('inversion') }
      ])

      const vista = ref<Vista>('movimientos')
      const seleccion = ref<string[]>([]) // vacía = "Todos"

      function filtrarPor(value: string) {
        seleccion.value = [value]
        vista.value = 'movimientos'
      }

      const filtrados = computed(() => {
        const s = seleccion.value
        if (!s.length) return delMes.value
        return delMes.value.filter(m => s.includes(m.tipoGasto) || (m.clase === 'gasto' && s.includes(FILTRO_GASTOS)))
      })

      // Solo hay suma si el filtro es de un único tipo; con "Todos" o mezcla, null (sumar gastos con
      // ingresos daría una cifra sin sentido)
      const sumaFiltrada = computed(() => {
        const clases = new Set(
          seleccion.value.map(v => v === FILTRO_GASTOS ? 'gasto' : infoTipo(v, catalogoActual.value).clase)
        )
        return clases.size === 1 ? sumar(filtrados.value) : null
      })

      // Ingresos e inversión para el filtro, solo si hay alguno en el mes
      const otrasOpciones = computed(() =>
        [catalogoActual.value.ingreso, catalogoActual.value.inversion]
          .filter(value => delMes.value.some(m => m.tipoGasto === value))
          .map(value => ({ value, ...infoTipo(value, catalogoActual.value) }))
      )

      // Categorías de gasto con movimientos, en el orden del catálogo (las desconocidas, al final)
      const categoriasDelMes = computed<ResumenCategoria[]>(() => {
        const grupos = new Map<string, MovimientoVista[]>()
        for (const m of delMes.value) {
          if (m.clase !== 'gasto') continue
          const grupo = grupos.get(m.tipoGasto)
          if (grupo) grupo.push(m)
          else grupos.set(m.tipoGasto, [m])
        }
        const orden = catalogoActual.value.gastos.map(g => g.value)
        const posicion = (value: string) => {
          const i = orden.indexOf(value)
          return i === -1 ? orden.length : i
        }
        return [...grupos]
          .flatMap(([value, lista]) => {
            const primero = lista[0]
            if (!primero) return []
            return [{ value, label: primero.label, icon: primero.icon, total: sumar(lista), numero: lista.length }]
          })
          .sort((a, b) => posicion(a.value) - posicion(b.value))
      })

      return { tarjetas, totalGastos, vista, seleccion, filtrarPor, filtrados, sumaFiltrada, otrasOpciones, categoriasDelMes }
    }
    ```

37. **Crear src/estilos/registros.css**:
    ```css
    /* Base de los botones de la pantalla Registros y botón de icono. Se carga con <style scoped src>. */
    button {
      font-family: inherit;
      color: inherit;
      cursor: pointer;
    }

    button:disabled {
      cursor: default;
    }

    .icon-btn {
      display: grid;
      place-items: center;
      width: 44px;
      height: 44px;
      padding: 0;
      border: none;
      background: none;
      color: var(--brand);
      font-size: 1.4rem;
    }

    .icon-btn:disabled {
      opacity: 0.4;
    }
    ```

38. **Crear tres componentes** en `src/components/registros/`. Los estilos se copian tal cual de `src/components/RegistrosView.vue` (todavía sin modificar).

    `TarjetasResumen.vue`:
    ```vue
    <script setup lang="ts">
    // Las tres tarjetas del mes (Gastos, Ingresos, Invertido). Al tocar una se filtra la lista.
    import { euros } from '../../registros'

    defineProps<{
      /** Una por tarjeta; "filtro" es el valor que se emite al tocarla. */
      tarjetas: { label: string; filtro: string; total: number }[]
      /** true si no hay datos del año: se muestra "—" y no se puede tocar. */
      sinDatos: boolean
    }>()
    const emit = defineEmits<{
      /** Se ha tocado una tarjeta. */
      elegir: [filtro: string]
    }>()
    </script>

    <template>
      <div class="tarjetas">
        <button
          v-for="t in tarjetas"
          :key="t.label"
          type="button"
          class="tarjeta"
          :disabled="sinDatos"
          @click="emit('elegir', t.filtro)"
        >
          <span class="tarjeta-label">{{ t.label }}</span>
          <span class="tarjeta-total">{{ sinDatos ? '—' : euros(t.total) }}</span>
        </button>
      </div>
    </template>

    <style scoped src="../../estilos/registros.css"></style>
    ```
    Más un `<style scoped>` con: `.tarjetas`, `.tarjeta`, `.tarjeta-label`, `.tarjeta-total`.

    `SelectorVista.vue`:
    ```vue
    <script setup lang="ts">
    // Selector Movimientos / Desglose, con pastilla deslizante.
    import type { Vista } from '../../composables/useResumenMes'

    const vista = defineModel<Vista>({ required: true }) // v-model: pestaña visible
    </script>

    <template>
      <div class="vistas" :class="{ segunda: vista === 'desglose' }">
        <button type="button" :class="{ on: vista === 'movimientos' }" :aria-pressed="vista === 'movimientos'" @click="vista = 'movimientos'">Movimientos</button>
        <button type="button" :class="{ on: vista === 'desglose' }" :aria-pressed="vista === 'desglose'" @click="vista = 'desglose'">Desglose</button>
      </div>
    </template>

    <style scoped src="../../estilos/registros.css"></style>
    ```
    Más un `<style scoped>` con: `.vistas` (con su comentario), `.vistas::before`, `.vistas.segunda::before`, `.vistas button`, `.vistas button.on`, y al final:
    ```css
    @media (prefers-reduced-motion: reduce) {
      .vistas::before {
        transition: none;
      }
    }
    ```

    `SelectorMes.vue`:
    ```vue
    <script setup lang="ts">
    // Selector de mes (‹ Mes Año ›) fijo abajo, sobre la barra de pantallas, para usarlo con el
    // pulgar. Incluye el botón flotante "Mes actual". No cambia el mes: avisa a RegistrosView.
    import AppIcon from '../AppIcon.vue'

    const NOMBRES_MES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre']

    defineProps<{
      anio: number
      /** 0-11 */
      mes: number
      /** Si es false se muestra el botón "Mes actual". */
      enMesActual: boolean
    }>()
    const emit = defineEmits<{
      /** Avanzar (1) o retroceder (-1) un mes. */
      mover: [paso: number]
      /** Volver al mes de hoy. */
      mesActual: []
    }>()
    </script>

    <template>
      <div class="meses">
        <Transition name="flotante">
          <button v-if="!enMesActual" type="button" class="volver-hoy" @click="emit('mesActual')">
            <AppIcon name="calendar" />Mes actual
          </button>
        </Transition>
        <button type="button" class="icon-btn" aria-label="Mes anterior" @click="emit('mover', -1)"><AppIcon name="chevronLeft" /></button>
        <span aria-live="polite">{{ NOMBRES_MES[mes] }} {{ anio }}</span>
        <button type="button" class="icon-btn" aria-label="Mes siguiente" @click="emit('mover', 1)"><AppIcon name="chevronRight" /></button>
      </div>
    </template>

    <style scoped src="../../estilos/registros.css"></style>
    ```
    Más un `<style scoped>` que empieza con esta regla:
    ```css
    .meses {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    ```
    y sigue con, tal cual: la regla `.meses` del original (con su comentario), `.volver-hoy` (con su comentario), `.volver-hoy:active`, `.flotante-enter-active, .flotante-leave-active`, `.flotante-enter-from, .flotante-leave-to`, y al final:
    ```css
    @media (prefers-reduced-motion: reduce) {
      .flotante-enter-active,
      .flotante-leave-active {
        transition: none;
      }
    }
    ```

39. **Reescribir src/components/RegistrosView.vue** (script y plantilla):
    ```vue
    <script setup lang="ts">
    // Pantalla "Registros": consulta (solo lectura) de los movimientos guardados. Este componente
    // solo une las piezas: los datos vienen de composables/useRegistros.ts, los cálculos del mes de
    // composables/useResumenMes.ts y cada bloque está en components/registros/.
    import AppIcon from './AppIcon.vue'
    import AvisoFallo from './AvisoFallo.vue'
    import DesgloseGastos from './registros/DesgloseGastos.vue'
    import FiltroTipos from './registros/FiltroTipos.vue'
    import ListaMovimientos from './registros/ListaMovimientos.vue'
    import SelectorMes from './registros/SelectorMes.vue'
    import SelectorVista from './registros/SelectorVista.vue'
    import TarjetasResumen from './registros/TarjetasResumen.vue'
    import { useRegistros } from '../composables/useRegistros'
    import { useResumenMes } from '../composables/useResumenMes'

    const props = defineProps<{
      /** true cuando esta pantalla está a la vista (siempre existe, solo se oculta). */
      activa: boolean
    }>()
    const emit = defineEmits<{
      /** El usuario pide ir a Ajustes porque no hay token. */
      ajustes: []
    }>()

    const { anio, mes, hayToken, movimientos, cargando, aviso, descargar, mover, enMesActual, irAMesActual } =
      useRegistros(() => props.activa)

    const { tarjetas, totalGastos, vista, seleccion, filtrarPor, filtrados, sumaFiltrada, otrasOpciones, categoriasDelMes } =
      useResumenMes(movimientos, mes)
    </script>

    <template>
      <main class="registros">
        <header class="top">
          <h2>Registros</h2>
          <button v-if="hayToken" type="button" class="icon-btn" aria-label="Actualizar" :disabled="cargando" @click="descargar">
            <AppIcon name="refresh" />
          </button>
        </header>

        <div v-if="!hayToken" class="sin-token">
          <p>Para ver tus registros, guarda tu token en Ajustes.</p>
          <button type="button" @click="emit('ajustes')">Ir a Ajustes</button>
        </div>

        <template v-else>
          <AvisoFallo v-if="aviso" :mensaje="aviso" :cargando="cargando" @reintentar="descargar" />

          <TarjetasResumen :tarjetas="tarjetas" :sin-datos="movimientos === null" @elegir="filtrarPor" />

          <SelectorVista v-model="vista" />

          <p v-if="movimientos === null" class="vacio">{{ cargando ? 'Cargando…' : `No hay datos de ${anio}` }}</p>

          <template v-else-if="vista === 'movimientos'">
            <FiltroTipos
              v-model:seleccion="seleccion"
              :otras="otrasOpciones"
              :gastos="categoriasDelMes"
              :numero="filtrados.length"
              :total="sumaFiltrada"
            />
            <ListaMovimientos :movimientos="filtrados" :anio="anio" :mes="mes" />
          </template>

          <DesgloseGastos v-else :categorias="categoriasDelMes" :total="totalGastos" @elegir="filtrarPor" />

          <!-- Abajo, fijo sobre la barra de pantallas: al alcance del pulgar -->
          <SelectorMes :anio="anio" :mes="mes" :en-mes-actual="enMesActual" @mover="mover" @mes-actual="irAMesActual" />
        </template>
      </main>
    </template>

    <style scoped src="../estilos/registros.css"></style>
    ```
    El `<style scoped>` que queda contiene SOLO:
    - `.registros` (tal cual);
    - una regla `.top { display: flex; align-items: center; justify-content: space-between; }` (sustituye a `.top, .meses`);
    - tal cual: `h2`, `.sin-token`, `.sin-token button`, `.registros :deep(.aviso-fallo button)` (con su comentario), `.vacio`.
    Se elimina todo lo demás (`button`, `button:disabled`, `.icon-btn`, `.icon-btn:disabled`, `.meses`, `.volver-hoy`, `.flotante-*`, `.tarjeta*`, `.vistas*`, `@media`).
    - Comprobación de la fase: `npm run build` sin errores.

### Fase 5: knowledge

40. **Actualizar knowledge.**

    a) `.claude/knowledge/architecture.md`: sustituye TODO el archivo (Write) por:
    ````markdown
    # Arquitectura y guía para tocar el código

    Verificado: 2026-12-22

    ## Piezas

    ```
    [PWA Vue (GitHub Pages)] --POST JSON / GET catálogo y registros--> [Google Apps Script (web app)] --> [Google Sheets]
    ```

    ## Cómo está organizado

    - **Componentes** (`.vue`): lo que se ve. Cada uno lleva sus estilos.
    - **Composables** (`src/composables/use*.ts`): el estado y la lógica de una parte de la interfaz.
    - **Módulos** (`src/*.ts`): datos, peticiones y funciones sin interfaz.
    - **Estilos compartidos** (`src/estilos/*.css`): los cargan varios componentes con `<style scoped src>`, así que cada uno recibe su propia copia. Cambiar uno afecta a todos los que lo cargan.

    Cada archivo empieza con un comentario que explica para qué sirve.

    ## Dónde está cada cosa

    ### Marco de la app

    | Archivo | Papel |
    |---|---|
    | [src/main.ts](../../src/main.ts) | Monta la app y carga `style.css` |
    | [src/App.vue](../../src/App.vue) | Cambia entre las dos pantallas. Usa `v-show` para no perder lo escrito; no hay router |
    | [src/pantallas.ts](../../src/pantallas.ts) | Lista de pantallas de la barra inferior |
    | [src/components/BarraNavegacion.vue](../../src/components/BarraNavegacion.vue) | Barra inferior Nuevo / Registros |
    | [src/composables/useDeslizar.ts](../../src/composables/useDeslizar.ts) | Gesto de deslizar |
    | [src/estilos/transicion-pantallas.css](../../src/estilos/transicion-pantallas.css) | Animación entre pantallas |

    ### Pantalla Nuevo

    | Archivo | Papel |
    |---|---|
    | [src/components/MainForm.vue](../../src/components/MainForm.vue) | Coordina la pantalla: lo que se rellena, validación y datos a enviar |
    | [src/components/nuevo/PanelAjustes.vue](../../src/components/nuevo/PanelAjustes.vue) | Panel del token |
    | [src/components/nuevo/SelectorTipo.vue](../../src/components/nuevo/SelectorTipo.vue) | Gasto / Ingreso / Inversión |
    | [src/components/nuevo/RejillaCategorias.vue](../../src/components/nuevo/RejillaCategorias.vue) | Categorías y botón "Más" |
    | [src/components/nuevo/SelectorFecha.vue](../../src/components/nuevo/SelectorFecha.vue) | Hoy / Ayer / Otra |
    | [src/components/nuevo/BarraCantidad.vue](../../src/components/nuevo/BarraCantidad.vue) | Cantidad y botón de guardar |
    | [src/components/nuevo/DialogoConfirmar.vue](../../src/components/nuevo/DialogoConfirmar.vue) | Confirmación antes de enviar |
    | [src/components/nuevo/TarjetaResultado.vue](../../src/components/nuevo/TarjetaResultado.vue) | Tarjeta de éxito o error |
    | [src/formulario.ts](../../src/formulario.ts) | Tipos de movimiento, fecha elegida y lectura de la cantidad |
    | [src/composables/useToken.ts](../../src/composables/useToken.ts) | Token y apertura de Ajustes |
    | [src/composables/useCatalogoRemoto.ts](../../src/composables/useCatalogoRemoto.ts) | Descarga del catálogo y su aviso |
    | [src/composables/useEnvio.ts](../../src/composables/useEnvio.ts) | Confirmación y `POST` |
    | [src/composables/useResultado.ts](../../src/composables/useResultado.ts) | Datos de la tarjeta de resultado |

    ### Pantalla Registros

    | Archivo | Papel |
    |---|---|
    | [src/components/RegistrosView.vue](../../src/components/RegistrosView.vue) | Une las piezas de la pantalla |
    | [src/components/registros/TarjetasResumen.vue](../../src/components/registros/TarjetasResumen.vue) | Gastos, Ingresos, Invertido |
    | [src/components/registros/SelectorVista.vue](../../src/components/registros/SelectorVista.vue) | Movimientos / Desglose |
    | [src/components/registros/FiltroTipos.vue](../../src/components/registros/FiltroTipos.vue) | Botón del filtro y resumen |
    | [src/components/registros/PanelFiltro.vue](../../src/components/registros/PanelFiltro.vue) | Desplegable del filtro |
    | [src/components/registros/ListaMovimientos.vue](../../src/components/registros/ListaMovimientos.vue) | Lista por días |
    | [src/components/registros/DesgloseGastos.vue](../../src/components/registros/DesgloseGastos.vue) | Gastos por categoría |
    | [src/components/registros/SelectorMes.vue](../../src/components/registros/SelectorMes.vue) | Selector de mes y botón "Mes actual" |
    | [src/composables/useRegistros.ts](../../src/composables/useRegistros.ts) | Mes mostrado y descarga del año |
    | [src/composables/useResumenMes.ts](../../src/composables/useResumenMes.ts) | Totales, filtro y desglose |

    ### Común

    | Archivo | Papel |
    |---|---|
    | [src/config.ts](../../src/config.ts) | `ENDPOINT`, clave del token y abreviaturas de mes |
    | [src/catalogo.ts](../../src/catalogo.ts) | Catálogo: `GET first_load`, validación, copia, reserva y catálogo en uso (`catalogoActual`) |
    | [src/registros.ts](../../src/registros.ts) | Movimientos: `GET records`, validación, copia por año y formato de importes |
    | [src/categorias.ts](../../src/categorias.ts) | Nombre, icono y clase de cada `tipoGasto` |
    | [src/components/AvisoFallo.vue](../../src/components/AvisoFallo.vue) | Franja ámbar con "Reintentar" |
    | [src/components/AppIcon.vue](../../src/components/AppIcon.vue) / [src/icons.ts](../../src/icons.ts) | Iconos de línea |
    | [src/style.css](../../src/style.css) | Colores y estilos globales |
    | [vite.config.ts](../../vite.config.ts) / [index.html](../../index.html) | `base`, manifest PWA y metas |

    ## Flujo de un envío

    `handleSubmit` (MainForm.vue) hace los pasos 1 a 4; `pedirConfirmacion` y `confirmarEnvio` (useEnvio.ts), el resto.

    1. Si no hay token → abre Ajustes y no envía nada.
    2. Convierte la cantidad a número; si no es válida, muestra un error y no envía.
    3. Calcula la fecha (Hoy/Ayer/Otra) y la descompone en `anio`, `mes` (abreviatura) y `dia`.
    4. Calcula `tipoGasto`: si es un gasto, el `value` de la categoría; si no, el que da el catálogo.
    5. Abre el diálogo de confirmación.
    6. Al confirmar, `POST` a `ENDPOINT`, y muestra la respuesta (ver [contracts.md](contracts.md)).

    ## Recetas para cambios típicos

    Después de cualquier cambio: `npm run build` (comprueba los tipos) y probarlo con `npm run dev`. Antes de tocar datos que viajan o se guardan, leer [contracts.md](contracts.md).

    ### Añadir una categoría de gasto
    1. En el Apps Script (fuera de este repo), añadirla a `MAIN_COMBO` y crear su bloque en la hoja. El `value` debe coincidir letra por letra con el título del bloque.
    2. Opcional, icono propio: añadir el dibujo en [icons.ts](../../src/icons.ts) y asociarlo al `value` en el mapa `ICONOS` de [categorias.ts](../../src/categorias.ts).
    3. Opcional: añadirla a `CATALOGO_RESERVA` en [catalogo.ts](../../src/catalogo.ts) (solo se usa si nunca se ha podido descargar).
    4. Para cambiar cuáles se ven sin pulsar "Más": el orden en `MAIN_COMBO` y `NUM_PRINCIPALES` en [RejillaCategorias.vue](../../src/components/nuevo/RejillaCategorias.vue).

    ### Cambiar la URL del script
    Cambiar `ENDPOINT` en [config.ts](../../src/config.ts). La nueva web app debe cumplir [contracts.md](contracts.md).

    ### Añadir una pantalla
    Hoy todo está pensado para dos. Hay que tocar:
    1. [pantallas.ts](../../src/pantallas.ts): el identificador y el botón.
    2. [App.vue](../../src/App.vue): su `Transition` con `v-show`, `destinoDe` (a dónde lleva cada deslizamiento) y el cálculo de `transicion` en `cambiarPantalla`. El componente debe tener un único elemento raíz.
    3. [transicion-pantallas.css](../../src/estilos/transicion-pantallas.css): la animación depende del sentido (izquierda o derecha).
    4. [BarraNavegacion.vue](../../src/components/BarraNavegacion.vue): la pastilla mide la mitad y solo tiene dos posiciones.

    ### Cambiar colores
    Variables `--brand`, `--ink`… en `:root` de [style.css](../../src/style.css). Hay tonos escritos a mano (grises `#f0f2f5` y `#e3e6eb`, verde y rojo de la tarjeta de resultado, ámbar de [AvisoFallo.vue](../../src/components/AvisoFallo.vue)): buscarlos en `src/`.

    ### Tocar el gesto de deslizar
    Los umbrales son las constantes de [useDeslizar.ts](../../src/composables/useDeslizar.ts). Para que no empiece sobre un elemento, ponerle el atributo `data-no-deslizar`. Probar con dedo y con ratón.

    ### Cambiar un texto
    Buscar la frase en `src/`. Los textos fijos están en la plantilla del componente de la tabla de arriba; los de avisos, en `useCatalogoRemoto.ts` y `useRegistros.ts`; los de validación, en `MainForm.vue`. Los mensajes "Registro guardado" o "Token incorrecto…" vienen del Apps Script. **No** cambiar `title` ni `value` del catálogo: no son textos de pantalla.

    ### Añadir un campo al formulario
    Guardar el valor en [MainForm.vue](../../src/components/MainForm.vue), añadirlo al `payload` y a `MovimientoEnvio` ([useEnvio.ts](../../src/composables/useEnvio.ts)). El Apps Script y la hoja tienen que aceptarlo: es un cambio de contrato.
    ````

    b) `.claude/knowledge/features.md`:
    - Sustituye la línea 3 por:
      `Verificado: 2026-12-22 · Código: [src/components/MainForm.vue](../../src/components/MainForm.vue), [src/components/RegistrosView.vue](../../src/components/RegistrosView.vue) y sus piezas (ver [architecture.md](architecture.md))`
    - En la línea del gesto, sustituye `en [App.vue](../../src/App.vue)` por `en [useDeslizar.ts](../../src/composables/useDeslizar.ts)`.

    c) `.claude/knowledge/contracts.md`: cambia SOLO la lista de archivos de la línea `Verificado:`. Sustituye `contra MainForm.vue, config.ts, catalogo.ts y registros.ts` por `contra MainForm.vue, useEnvio.ts, config.ts, catalogo.ts y registros.ts`. Nada más.

    d) `.claude/knowledge/decisions.md`: inserta justo antes de `## 2026-12-22 · Pantalla de Registros: año entero en el cliente`:
    ```markdown
    ## 2026-12-22 · Código repartido en componentes, composables y estilos compartidos
    - **Decisión**: cada bloque de pantalla es un componente, el estado vive en composables y los estilos comunes en `src/estilos/`, cargados con `<style scoped src>`. Sin router ni store.
    - **Motivo**: que se pueda modificar la app sin haberla escrito, sin cambiar su comportamiento ni su aspecto.
    - **Descartado**: estilos compartidos globales (cambian la especificidad); un componente contenedor para el deslizamiento (añade nodos al DOM); Pinia (dependencia nueva).
    ```

## Verificación final

1. `npm run build` → termina sin errores ni avisos de tipos.
2. `git status --porcelain` → solo cambios en `src/`, `.claude/knowledge/` y los `.md` de `.claude/` que ya estaban sin seguimiento. `package.json` no aparece.
3. **Comparación de CSS.** Crea con Write el archivo `<TEMP>\refactor-gastos\comparar-css.mjs` (sustituye `<TEMP>` por el valor de `$env:TEMP`):
   ```js
   import { readFileSync, readdirSync } from 'node:fs'
   import { join } from 'node:path'

   // Descompone el CSS compilado en tríos "contexto | selector | declaración", sin los data-v
   function atomos(dir) {
     const css = readdirSync(dir).filter(f => f.endsWith('.css')).map(f => readFileSync(join(dir, f), 'utf8')).join('')
       .replace(/\/\*[\s\S]*?\*\//g, '')
       .replace(/\[data-v-[0-9a-f]+\]/g, '')
     const set = new Set()
     const pila = []
     let buffer = ''
     for (const c of css) {
       if (c === '{') { pila.push(buffer.trim()); buffer = '' }
       else if (c === '}') {
         const selector = pila.pop()
         const contexto = pila.join(' ')
         for (const d of buffer.split(';')) {
           if (!d.trim()) continue
           for (const s of selector.split(',')) set.add(`${contexto} | ${s.trim()} | ${d.trim()}`)
         }
         buffer = ''
       } else buffer += c
     }
     return set
   }
   const [antes, despues] = process.argv.slice(2).map(atomos)
   for (const a of antes) if (!despues.has(a)) console.log('FALTA', a)
   for (const a of despues) if (!antes.has(a)) console.log('SOBRA', a)
   console.log('fin')
   ```
   Ejecuta `node "$env:TEMP\refactor-gastos\comparar-css.mjs" "$env:TEMP\refactor-gastos\antes" dist\assets`.
   Resultado esperado: solo `fin`. Si sale `FALTA` o `SOBRA`, es una regla mal copiada: corrígela comparando con `git show HEAD:<archivo original>` para que quede igual que el original, repite build y comparación; si no sabes a qué regla corresponde, anota la salida completa en Incidencias.
4. **Textos visibles** (no debe imprimir ningún `FALTA`):
   ```powershell
   $cadenas = 'Gestor gastos','Ajustes','Token de acceso','Pega aquí tu token','Guardar','Necesitas un token para poder guardar movimientos.','Tipo de movimiento','Gasto','Ingreso','Inversión','Categoría','Más','Fecha','Hoy','Ayer','Otra','Concepto','Café con leche','0,00','Cantidad','Enviando…','Guardar ','¿Guardar ','este gasto','este ingreso','esta inversión','Cerrar','Enviar','No se ha podido guardar','Guardado','Escribe una cantidad válida','Lista sin actualizar: no hay conexión','Lista sin actualizar: respuesta no válida del servidor','Lista sin actualizar: ','Reintentando…','Reintentar','Nuevo','Registros','Pantallas','Actualizar','Para ver tus registros, guarda tu token en Ajustes.','Ir a Ajustes','Gastos','Ingresos','Invertido','Movimientos','Desglose','Cargando…','No hay datos de ','Movimientos sin actualizar: no hay conexión','Movimientos sin actualizar: respuesta no válida del servidor','Mes actual','Mes anterior','Mes siguiente','No hay movimientos','No hay gastos este mes','Sin día','Todos','Quitar filtro','Listo','mov.','categorías','Error desconocido'
   $archivos = Get-ChildItem src -Recurse -Include *.vue,*.ts
   foreach ($c in $cadenas) { if (-not ($archivos | Select-String -SimpleMatch -CaseSensitive -Encoding utf8 $c)) { "FALTA: $c" } }
   ```
5. **Contratos** (con Grep sobre `src/`):
   - `headers` → 0 resultados.
   - `method: 'POST', body: JSON.stringify(payload)` → 1 resultado, en `composables/useEnvio.ts`.
   - `api-cuentas-token` en `config.ts`, `api-cuentas-catalogo` en `catalogo.ts`, `api-cuentas-registros-` en `registros.ts`.
   - `data-no-deslizar` en la plantilla de `PanelFiltro.vue` dos veces y en `ZONAS_EXCLUIDAS` de `useDeslizar.ts`.
   - `v-show="pantalla ===` → 2 resultados en `App.vue`.
6. **Tamaño**: ningún `.vue` ni `.ts` de `src/` supera 300 líneas:
   ```powershell
   Get-ChildItem src -Recurse -Include *.vue,*.ts | ForEach-Object { "{0} {1}" -f (Get-Content $_.FullName).Count, $_.Name } | Sort-Object { [int]($_ -split ' ')[0] } -Descending | Select-Object -First 5
   ```
7. Checklist de requisitos: RF1-RF4 → verificaciones 3-5 y comprobaciones manuales; RF5 → pasos 11-39; RF6-RF9 → cabeceras y comentarios de los pasos 2-39; RF10 → paso 40a.

## Comprobaciones manuales (las hace el agente principal en el navegador, NO el worker)

Preparación: anotar lo que haya en `localStorage`; poner copias de prueba del catálogo y de los registros y un token inventado. Al terminar, borrar las claves de prueba. Consola sin errores ni avisos de Vue en todo el recorrido.

Nuevo:
1. Sin token: Ajustes abierto con la frase "Necesitas un token…"; el botón de ajustes lo cierra y abre; al reabrir se descarta lo escrito sin guardar.
2. Guardar token inventado: se cierra el panel, sale `GET first_load` y la franja ámbar; "Reintentar" repite el GET.
3. Cambiar tipo: Ingreso/Inversión ocultan categorías, Fecha baja junto a concepto, el botón cambia de texto.
4. Categorías en ventana baja (< 840 px de alto): 7 + "Más"; pulsar "Más", pasar a Ingreso y volver a Gasto (la lista sigue desplegada); elegir una de las ocultas (se pliega y queda visible). En ventana alta, las 14-15.
5. Fecha "Otra": aparece el campo; cambiar de tipo conserva la fecha.
6. Cantidad "abc" con concepto: tarjeta roja "Escribe una cantidad válida" sin datos.
7. Cantidad "12,5": diálogo con cantidad, concepto, categoría y fecha; "Cerrar" y Escape no pierden lo escrito; "Enviar" hace un POST (cuerpo con las 7 claves en orden; `Content-Type` `text/plain` puesto por el navegador), tarjeta roja con el mensaje del servidor, formulario intacto; la X cierra la tarjeta.
8. Aspecto en 375x667 y 375x900, y en PC: cabecera, selector, rejilla, barra de cantidad fija sobre la barra inferior, diálogo, tarjeta con desenfoque.

Registros:
9. Al entrar: mes actual, un `GET records`; la copia de prueba se ve aunque falle la red; franja ámbar con botón de 44 px.
10. Flechas: dentro del año no hay peticiones; al cruzar de año, una. "Mes actual" aparece con transición y vuelve.
11. Tarjetas filtran; Desglose con barras; tocar una categoría deja ese único filtro.
12. Filtro: abrir, marcar varias, "Gastos" y después una categoría, "Todos", "Quitar filtro", "Listo", tocar fuera. El panel no tapa la barra inferior.
13. Actualizar se desactiva mientras carga. Sin token: texto e "Ir a Ajustes" lleva a Nuevo con Ajustes abierto.

Marco:
14. Escribir en Nuevo, ir a Registros y volver: se conserva. Barra inferior con pastilla animada.
15. Deslizar con ratón y con táctil: sigue al puntero, resistencia en el lado sin pantalla, cambia con 30 % o gesto rápido, transición desde donde se suelta sin salto; arrastrar empezando sobre un botón no lo pulsa; no empieza en inputs, diálogo ni filtro abierto.
16. Con "reducir movimiento" activado, sin animaciones.

## Riesgos

- **Estilo mal copiado** → lo detecta la comparación de CSS (verificación 3), salvo que una regla falte en un componente pero exista en otro: revisar el aspecto (comprobaciones 8-13).
- **`v-model` con nombre** (`verTodas`, `modo`, `fecha`) mal escrito → comprobaciones 4 y 5.
- **Ref del diálogo** (`confirmacion`) → si "Guardar" no abre nada, revisar `abrir` en `DialogoConfirmar.vue`.
- **Raíz múltiple en una pantalla** → la transición deja de verse y Vue avisa en consola.
- **Codificación de tildes** al editar → verificación 4.
- **Vista previa en caliente**: tras mover archivos, recargar la página antes de probar.
