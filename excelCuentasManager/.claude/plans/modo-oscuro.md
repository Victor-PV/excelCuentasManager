# Plan: Modo oscuro

Requisitos (no hay documento; son la petición y las decisiones ya tomadas):

- RF1. Botón en la cabecera de la pantalla Nuevo (`MainForm.vue`), al lado del de Ajustes, con icono de sol o luna (SVG propio en `src/icons.ts`), accesible.
- RF2. La primera vez se sigue el tema del sistema; cuando el usuario elige, se recuerda en `localStorage` (clave nueva con prefijo `api-cuentas-`, documentada en `contracts.md`). Si `localStorage` falla, sigue funcionando durante la sesión.
- RF3. Sin destello blanco al abrir: el tema se aplica antes del primer pintado.
- RF4. El tema claro se ve exactamente igual que ahora (salvo el botón nuevo).
- RF5. Todos los colores escritos a mano pasan a variables CSS con nombres por su papel.
- RF6. Contraste AA de los textos en oscuro.
- RF7. Revisados `color-scheme`, diálogo y backdrop, tarjeta de resultado, barras fijas, gráfico anual, resaltado de búsqueda y meta `theme-color`.
- RF8. Sin dependencias nuevas, sin tocar el payload ni las claves existentes.

## Solución elegida

- El atributo `data-tema="claro"|"oscuro"` en `<html>` decide el tema. `src/style.css` define todas las variables de color en `:root` (claro) y las redefine en `:root[data-tema='oscuro']`. Ningún `.vue` ni `src/estilos/*.css` vuelve a tener un color literal.
- Un script en línea en `index.html` pone el atributo antes del primer pintado (clave guardada o, si no, tema del sistema). Un `<style>` en línea pinta el fondo oscuro aunque el CSS de la app aún no haya cargado (pasa en `npm run dev`).
- `src/composables/useTema.ts` gestiona el botón, el guardado, la meta `theme-color` y los cambios del tema del sistema mientras el usuario no haya elegido.
- El color de marca se separa en dos papeles: `--brand` (texto, iconos, bordes, barras; en oscuro se aclara) y `--brand-fondo` (rellenos con texto blanco; en oscuro sigue `#107490`). Así los dos cumplen AA.

Descartado:
- Solo `@media (prefers-color-scheme: dark)`: no permite elegir a mano.
- Media query más atributo: obliga a escribir dos veces la paleta oscura.
- `light-dark()` de CSS: no lo admiten navegadores de hace pocos años.
- `filter: invert()`: estropea los verdes, rojos y la marca.

Detalles menores ya decididos:
- El botón enseña el tema al que se va a cambiar: luna en claro, sol en oscuro (se reutiliza el icono `sun`, que ya existe).
- Mientras no haya elección guardada, la app sigue en vivo los cambios del tema del sistema.
- En claro, la meta `theme-color` conserva `transparent`; en oscuro pasa a `#121619`.

## Contratos que no se pueden romper

- Claves de `localStorage` existentes (`api-cuentas-token`, `-catalogo`, `-registros-<anio>`, `-pendientes`): no se renombran ni se tocan.
- Payload del Apps Script, `tipoGasto`, `mes`, envío sin `Content-Type`: no se tocan.
- Contrato nuevo: `localStorage['api-cuentas-tema']` = `'claro'` o `'oscuro'`. Solo se escribe al pulsar el botón. Cualquier otro valor se ignora. La clave está escrita en dos sitios que deben coincidir: `index.html` y `src/composables/useTema.ts`.
- El color oscuro de fondo `#121619` está en tres sitios que deben coincidir: `src/style.css` (`--fondo`), `index.html` y `useTema.ts`.

## No tocar

- `.claude/requirements/autocompletar-concepto.md` (es de otra tarea, sin commit).
- `vite.config.ts`: `theme_color: '#ffffff'` y `background_color: '#107490'` del manifest son estáticos y se quedan como están.
- `src/envio.ts`, `src/cola.ts`, `src/catalogo.ts`, `src/registros.ts`, `src/config.ts`, `src/main.ts`, `src/App.vue`.
- `src/estilos/transicion-pantallas.css`, `src/assets/`, `public/`, `package.json`.
- Tamaños, márgenes, animaciones y textos existentes. En los `.vue` y `.css` solo se cambian los valores de color indicados (y la cabecera de `MainForm.vue`).
- No hacer commits.

## Pasos

### 1. `src/style.css`: sustituir TODO el contenido por este

```css
/* Estilos globales: colores (variables), fuente y foco. Los estilos de cada pieza van en su
   .vue, y los que comparten varias, en src/estilos/.
   TODOS los colores de la app se definen aquí, con nombre por su papel: en :root los del tema
   claro y en :root[data-tema='oscuro'] los del oscuro. Un color nuevo necesita los dos valores.
   data-tema lo pone index.html antes de pintar y lo cambia composables/useTema.ts. */
:root {
  /* Fondos */
  --fondo: #ffffff; /* página y barras fijas */
  --superficie: #ffffff; /* tarjetas, botones con borde, campos, diálogo, desplegable */
  --panel: #f4f6f8; /* panel de Ajustes */
  --carril: #f0f2f5; /* fondo de selectores, barras de progreso y chips neutros */
  --pastilla: #ffffff; /* opción activa dentro de un carril */

  /* Textos y líneas */
  --ink: #1a2744;
  --muted: #5e6b7a;
  --tenue: #878787; /* símbolo € junto a la cantidad */
  --line: #d0d5dd; /* bordes de campos y botones */
  --line-suave: #e3e6eb; /* separadores y bordes de tarjetas */

  /* Marca */
  --brand: #107490; /* texto, iconos, bordes y barras */
  --brand-fondo: #107490; /* rellenos con texto blanco */
  --brand-fondo-activo: #095266; /* esos rellenos al pasar o pulsar */
  --brand-soft: #e6f1f4;
  --brand-soft-texto: #0b5468; /* texto sobre --brand-soft */
  --brand-resalte-texto: #095266; /* coincidencia resaltada en la búsqueda */
  --sobre-color: #ffffff; /* texto e iconos sobre un relleno de color */
  --grafico-barra: #9fc7d2; /* meses que no son el actual */

  /* Estados */
  --verde: #2e7d32;
  --verde-suave: #e8f5e9;
  --rojo: #c62828; /* cifras negativas y marca "No guardado" */
  --rojo-error: #b3261e; /* errores y "Descartar" en Pendientes */
  --rojo-suave: #fdecea;
  --insignia-fondo: #c62828;
  --ambar: #7a4b00;
  --ambar-suave: #fff6e5;

  /* Tarjeta de resultado: éxito, error y guardado en el móvil */
  --ok-tono: #2e7d32;
  --ok-fondo: rgba(190, 233, 193, 0.55);
  --ok-borde: #5fae64;
  --ok-texto: #0f3d14;
  --err-tono: #b3261e;
  --err-fondo: rgba(252, 198, 194, 0.55);
  --err-borde: #dc7a73;
  --err-texto: #5c110c;
  --movil-fondo: rgba(185, 222, 236, 0.6);
  --movil-borde: #4f9db6;
  --movil-texto: #08394a;
  --etiqueta-fondo: rgba(255, 255, 255, 0.7);

  /* Sombras */
  --sombra-pastilla: rgba(0, 0, 0, 0.12);
  --sombra-dialogo: rgba(26, 39, 68, 0.3);
  --sombra-flotante: rgba(26, 39, 68, 0.2);
  --sombra-boton: rgba(9, 82, 102, 0.35);

  /* Alto del selector inferior de pantallas (BarraNavegacion.vue) */
  --nav-alto: calc(62px + env(safe-area-inset-bottom));

  font-family: system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
  line-height: 1.5;
  font-weight: 400;

  color-scheme: light;
  color: var(--ink);
  background-color: var(--fondo);

  font-synthesis: none;
  text-rendering: optimizeLegibility;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  -webkit-tap-highlight-color: transparent;
}

:root[data-tema='oscuro'] {
  color-scheme: dark;

  --fondo: #121619; /* el mismo valor está en index.html y en useTema.ts */
  --superficie: #1b2126;
  --panel: #20272d;
  --carril: #242b31;
  --pastilla: #333c44;

  --ink: #e7ecf2;
  --muted: #a3b0bd;
  --tenue: #8b97a3;
  --line: #3a444e;
  --line-suave: #2a323a;

  --brand: #4fb8d4;
  --brand-fondo: #107490;
  --brand-fondo-activo: #0c627a;
  --brand-soft: #173540;
  --brand-soft-texto: #a5e0ee;
  --brand-resalte-texto: #c3eef8;
  --sobre-color: #ffffff;
  --grafico-barra: #3d7686;

  --verde: #7bcf80;
  --verde-suave: #1a3320;
  --rojo: #ff8a80;
  --rojo-error: #ff8a80;
  --rojo-suave: #3d1f1e;
  --insignia-fondo: #c62828;
  --ambar: #f2c46d;
  --ambar-suave: #372a10;

  --ok-tono: #2e7d32;
  --ok-fondo: rgba(25, 56, 30, 0.92);
  --ok-borde: #4e9a54;
  --ok-texto: #d7f0d9;
  --err-tono: #b3261e;
  --err-fondo: rgba(72, 28, 25, 0.92);
  --err-borde: #c4605a;
  --err-texto: #ffdcd8;
  --movil-fondo: rgba(16, 50, 62, 0.92);
  --movil-borde: #3d8ba3;
  --movil-texto: #d3f1f9;
  --etiqueta-fondo: rgba(255, 255, 255, 0.12);

  --sombra-pastilla: rgba(0, 0, 0, 0.45);
  --sombra-dialogo: rgba(0, 0, 0, 0.6);
  --sombra-flotante: rgba(0, 0, 0, 0.55);
  --sombra-boton: rgba(0, 0, 0, 0.5);
}

/* El fondo de los diálogos va aparte: en navegadores algo antiguos ::backdrop no hereda las
   variables de :root */
::backdrop {
  --velo: rgba(26, 39, 68, 0.45);
}

[data-tema='oscuro'] ::backdrop {
  --velo: rgba(0, 0, 0, 0.65);
}

body {
  margin: 0;
  min-height: 100vh;
  background-color: var(--fondo);
}

#app {
  width: 100%;
}

button:focus-visible,
input:focus-visible {
  outline: 2px solid var(--brand);
  outline-offset: 2px;
}
```

- Comprobación: `--brand-dark` ya no se define (sus usos se sustituyen en los pasos 3, 8 y 9).

### 2. `index.html`: añadir el tema antes del primer pintado

Justo después de la línea `<title>Gastos</title>` y antes de `</head>`, insertar:

```html
    <!-- Fondo oscuro desde el primer pintado, aunque el CSS de la app aún no haya cargado -->
    <style>
      html[data-tema='oscuro'] {
        color-scheme: dark;
        background-color: #121619;
      }
    </style>
    <!-- Tema antes del primer pintado: el elegido o, si no hay, el del sistema. La clave y el color
         deben coincidir con src/composables/useTema.ts -->
    <script>
      ;(function () {
        var tema = null
        try {
          tema = localStorage.getItem('api-cuentas-tema')
        } catch (e) {}
        if (tema !== 'claro' && tema !== 'oscuro') {
          tema = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'oscuro' : 'claro'
        }
        document.documentElement.setAttribute('data-tema', tema)
        if (tema === 'oscuro') {
          document.querySelector('meta[name="theme-color"]').setAttribute('content', '#121619')
        }
      })()
    </script>
```

No cambiar ninguna otra línea (la meta `theme-color` sigue con `content="transparent"`). El script no lleva `type="module"`.

### 3. `src/estilos/*.css`: reemplazar colores

| Archivo | Selector | Antes | Después |
|---|---|---|---|
| `botones.css` | `.submit` | `background: var(--brand);` | `background: var(--brand-fondo);` |
| `botones.css` | `.submit` | `color: #ffffff;` | `color: var(--sobre-color);` |
| `botones.css` | `.submit:hover` | `background: var(--brand-dark);` | `background: var(--brand-fondo-activo);` |
| `campos.css` | `.date-input, .text-input, .ajustes input` | `background: #ffffff;` | `background: var(--superficie);` |
| `tarjeta.css` | `.tag` | `background: rgba(255, 255, 255, 0.7);` | `background: var(--etiqueta-fondo);` |
| `tarjetas-resumen.css` | `.tarjeta` | `border: 1px solid #e3e6eb;` | `border: 1px solid var(--line-suave);` |
| `tarjetas-resumen.css` | `.tarjeta` | `background: #ffffff;` | `background: var(--superficie);` |
| `tonos.css` | `.bueno` | `color: #2e7d32;` | `color: var(--verde);` |
| `tonos.css` | `.malo` | `color: #c62828;` | `color: var(--rojo);` |

`registros.css` no se toca (no tiene colores literales).

### 4. Componentes comunes y de la cola

| Archivo (en `src/components/`) | Selector | Antes | Después |
|---|---|---|---|
| `AvisoFallo.vue` | `.aviso-fallo` | `background: #fff6e5;` | `background: var(--ambar-suave);` |
| `AvisoFallo.vue` | `.aviso-fallo` | `color: #7a4b00;` | `color: var(--ambar);` |
| `BarraNavegacion.vue` | `.nav` | `background: #ffffff;` | `background: var(--fondo);` |
| `BarraNavegacion.vue` | `.nav` | `border-top: 1px solid #e3e6eb;` | `border-top: 1px solid var(--line-suave);` |
| `BarraNavegacion.vue` | `.selector` | `background: #f0f2f5;` | `background: var(--carril);` |
| `BarraNavegacion.vue` | `.selector::before` | `background: var(--brand);` | `background: var(--brand-fondo);` |
| `BarraNavegacion.vue` | `.selector button.on` | `color: #ffffff;` | `color: var(--sobre-color);` |
| `BarraNavegacion.vue` | `.insignia` | `border: 1px solid #ffffff;` | `border: 1px solid var(--fondo);` |
| `BarraNavegacion.vue` | `.insignia` | `background: #c62828;` | `background: var(--insignia-fondo);` |
| `BarraNavegacion.vue` | `.insignia` | `color: #ffffff;` | `color: var(--sobre-color);` |
| `PendientesView.vue` | `.pendientes` | `background: #ffffff;` | `background: var(--fondo);` |
| `PendientesView.vue` | `.aviso` | `color: #7a4b00;` | `color: var(--ambar);` |
| `PendientesView.vue` | `h3` | `border-bottom: 1px solid #e3e6eb;` | `border-bottom: 1px solid var(--line-suave);` |
| `PendientesView.vue` | `.hecho` | `background: #e8f5e9;` | `background: var(--verde-suave);` |
| `PendientesView.vue` | `.hecho` | `color: #2e7d32;` | `color: var(--verde);` |
| `cola/FranjaPendientes.vue` | `.franja-cola` | `color: #0b5468;` | `color: var(--brand-soft-texto);` |
| `cola/ItemCola.vue` | `li` | `border-bottom: 1px solid #e3e6eb;` | `border-bottom: 1px solid var(--line-suave);` |
| `cola/ItemCola.vue` | `.estado.pendiente` | `color: #7a4b00;` | `color: var(--ambar);` |
| `cola/ItemCola.vue` | `.estado.rechazado` | `color: #b3261e;` | `color: var(--rojo-error);` |
| `cola/ItemCola.vue` | `.pregunta` | `color: #b3261e;` | `color: var(--rojo-error);` |
| `cola/ItemCola.vue` | `.acciones button.descartar` | `color: #b3261e;` | `color: var(--rojo-error);` |

### 5. Pantalla Nuevo (menos la tarjeta de resultado y la cabecera)

| Archivo (en `src/components/`) | Selector | Antes | Después |
|---|---|---|---|
| `MainForm.vue` | `.app` | `background: #ffffff;` | `background: var(--fondo);` |
| `nuevo/BarraCantidad.vue` | `.dock` | `background: #ffffff;` | `background: var(--fondo);` |
| `nuevo/BarraCantidad.vue` | `.dock` | `border-top: 1px solid #e3e6eb;` | `border-top: 1px solid var(--line-suave);` |
| `nuevo/BarraCantidad.vue` | `.eur` | `color: #878787;` | `color: var(--tenue);` |
| `nuevo/DialogoConfirmar.vue` | `.confirmar` | `background: #ffffff;` | `background: var(--superficie);` |
| `nuevo/DialogoConfirmar.vue` | `.confirmar` | `box-shadow: 0 12px 32px rgba(26, 39, 68, 0.3);` | `box-shadow: 0 12px 32px var(--sombra-dialogo);` |
| `nuevo/DialogoConfirmar.vue` | `.confirmar::backdrop` | `background: rgba(26, 39, 68, 0.45);` | `background: var(--velo);` |
| `nuevo/DialogoConfirmar.vue` | `.confirmar .tag` | `color: #0b5468;` | `color: var(--brand-soft-texto);` |
| `nuevo/DialogoConfirmar.vue` | `.btn-cancelar` | `background: #ffffff;` | `background: var(--superficie);` |
| `nuevo/PanelAjustes.vue` | `.ajustes` | `background: #f4f6f8;` | `background: var(--panel);` |
| `nuevo/PanelAjustes.vue` | `.btn-sec` | `background: var(--brand);` | `background: var(--brand-fondo);` |
| `nuevo/PanelAjustes.vue` | `.btn-sec` | `color: #ffffff;` | `color: var(--sobre-color);` |
| `nuevo/RejillaCategorias.vue` | `.cat` | `border: 1px solid #e3e6eb;` | `border: 1px solid var(--line-suave);` |
| `nuevo/RejillaCategorias.vue` | `.cat` | `background: #ffffff;` | `background: var(--superficie);` |
| `nuevo/RejillaCategorias.vue` | `.cat.on` | `background: var(--brand);` | `background: var(--brand-fondo);` |
| `nuevo/RejillaCategorias.vue` | `.cat.on` | `border-color: var(--brand);` | `border-color: var(--brand-fondo);` |
| `nuevo/RejillaCategorias.vue` | `.cat.on` | `color: #ffffff;` | `color: var(--sobre-color);` |
| `nuevo/RejillaCategorias.vue` | `.cat.on .cat-icon` | `color: #ffffff;` | `color: var(--sobre-color);` |
| `nuevo/SelectorFecha.vue` | `.chip` | `background: #ffffff;` | `background: var(--superficie);` |
| `nuevo/SelectorFecha.vue` | `.chip.on` | `color: #0b5468;` | `color: var(--brand-soft-texto);` |
| `nuevo/SelectorTipo.vue` | `.seg` | `background: #f0f2f5;` | `background: var(--carril);` |
| `nuevo/SelectorTipo.vue` | `.seg button.on` | `background: #ffffff;` | `background: var(--pastilla);` |
| `nuevo/SelectorTipo.vue` | `.seg button.on` | `box-shadow: 0 1px 3px rgba(0, 0, 0, 0.12);` | `box-shadow: 0 1px 3px var(--sombra-pastilla);` |

Los `background: transparent` y `none` no se cambian.

### 6. `src/components/nuevo/TarjetaResultado.vue`: tonos de la tarjeta

Solo en `<style scoped>` (no tocar el `<script>`).

En `.result`, sustituir las líneas de `--tono`, `--tono-fondo`, `--tono-borde` y `--tono-texto` por:

```css
  --tono: var(--ok-tono);
  --tono-fondo: var(--ok-fondo);
  --tono-borde: var(--ok-borde);
  --tono-texto: var(--ok-texto);
```

Sustituir `box-shadow: 0 12px 32px rgba(26, 39, 68, 0.2);` por `box-shadow: 0 12px 32px var(--sombra-flotante);`.

Sustituir las reglas `.result.err` y `.result.movil` enteras por:

```css
.result.err {
  --tono: var(--err-tono);
  --tono-fondo: var(--err-fondo);
  --tono-borde: var(--err-borde);
  --tono-texto: var(--err-texto);
}

.result.movil {
  --tono: var(--brand-fondo);
  --tono-fondo: var(--movil-fondo);
  --tono-borde: var(--movil-borde);
  --tono-texto: var(--movil-texto);
}
```

En `.result-icon`, `color: #ffffff;` pasa a `color: var(--sobre-color);`.

### 7. `src/components/RegistrosView.vue`

| Selector | Antes | Después |
|---|---|---|
| `.sin-token button` | `background: var(--brand);` | `background: var(--brand-fondo);` |
| `.sin-token button` | `color: #ffffff;` | `color: var(--sobre-color);` |

### 8. `src/components/registros/`: barras, filtro, selectores y gráfico

| Archivo | Selector | Antes | Después |
|---|---|---|---|
| `BarraBusqueda.vue` | `.barra-busqueda` | `background: #ffffff;` | `background: var(--fondo);` |
| `BarraBusqueda.vue` | `input` | `background: #ffffff;` | `background: var(--superficie);` |
| `FiltroTipos.vue` | `.boton` | `background: #ffffff;` | `background: var(--superficie);` |
| `PanelFiltro.vue` | `.panel` | `background: #ffffff;` | `background: var(--superficie);` |
| `PanelFiltro.vue` | `.panel` | `box-shadow: 0 12px 32px rgba(26, 39, 68, 0.2);` | `box-shadow: 0 12px 32px var(--sombra-flotante);` |
| `PanelFiltro.vue` | `.opcion[aria-checked='true'] .casilla` | `border-color: var(--brand);` | `border-color: var(--brand-fondo);` |
| `PanelFiltro.vue` | `.opcion[aria-checked='true'] .casilla` | `background: var(--brand);` | `background: var(--brand-fondo);` |
| `PanelFiltro.vue` | `.opcion[aria-checked='true'] .casilla` | `color: #ffffff;` | `color: var(--sobre-color);` |
| `PanelFiltro.vue` | `hr` | `border-top: 1px solid #e3e6eb;` | `border-top: 1px solid var(--line-suave);` |
| `PanelFiltro.vue` | `.pie` | `border-top: 1px solid #e3e6eb;` | `border-top: 1px solid var(--line-suave);` |
| `PanelFiltro.vue` | `.pie .listo` | `background: var(--brand);` | `background: var(--brand-fondo);` |
| `PanelFiltro.vue` | `.pie .listo` | `color: #ffffff;` | `color: var(--sobre-color);` |
| `SelectorMes.vue` | `.meses` (la regla con `position: sticky`) | `background: #ffffff;` | `background: var(--fondo);` |
| `SelectorMes.vue` | la misma | `border-top: 1px solid #e3e6eb;` | `border-top: 1px solid var(--line-suave);` |
| `SelectorMes.vue` | `.volver-hoy` | `background: var(--brand);` | `background: var(--brand-fondo);` |
| `SelectorMes.vue` | `.volver-hoy` | `color: #ffffff;` | `color: var(--sobre-color);` |
| `SelectorMes.vue` | `.volver-hoy` | `box-shadow: 0 2px 8px rgba(9, 82, 102, 0.35);` | `box-shadow: 0 2px 8px var(--sombra-boton);` |
| `SelectorMes.vue` | `.volver-hoy:active` | `background: var(--brand-dark);` | `background: var(--brand-fondo-activo);` |
| `SelectorVista.vue` | `.vistas` | `background: #f0f2f5;` | `background: var(--carril);` |
| `SelectorVista.vue` | `.vistas::before` | `background: #ffffff;` | `background: var(--pastilla);` |
| `SelectorVista.vue` | `.vistas::before` | `box-shadow: 0 1px 3px rgba(0, 0, 0, 0.12);` | `box-shadow: 0 1px 3px var(--sombra-pastilla);` |
| `GraficoAnual.vue` | `.barra` | `background: #9fc7d2;` | `background: var(--grafico-barra);` |

En `GraficoAnual.vue`, `.columna.actual .barra` sigue con `var(--brand)`.

### 9. `src/components/registros/`: listas y desglose

| Archivo | Selector | Antes | Después |
|---|---|---|---|
| `DesgloseGastos.vue` | `.chip` | `background: #f0f2f5;` | `background: var(--carril);` |
| `DesgloseGastos.vue` | `.chip.bueno` | `background: #e8f5e9;` | `background: var(--verde-suave);` |
| `DesgloseGastos.vue` | `.chip.malo` | `background: #fdecea;` | `background: var(--rojo-suave);` |
| `DesgloseGastos.vue` | `.barra` | `background: #f0f2f5;` | `background: var(--carril);` |
| `ListaMovimientos.vue` | `h3` | `border-bottom: 1px solid #e3e6eb;` | `border-bottom: 1px solid var(--line-suave);` |
| `ListaMovimientos.vue` | `.importe.ingreso` | `color: #2e7d32;` | `color: var(--verde);` |
| `PendientesMes.vue` | `.marca.malo` | `color: #c62828;` | `color: var(--rojo);` |
| `ResultadosBusqueda.vue` | `h3` | `border-bottom: 1px solid #e3e6eb;` | `border-bottom: 1px solid var(--line-suave);` |
| `ResultadosBusqueda.vue` | `mark` | `color: var(--brand-dark);` | `color: var(--brand-resalte-texto);` |

En `DesgloseGastos.vue`, `.barra span` sigue con `var(--brand)`.

- Comprobación de los pasos 3 a 9: buscar con la herramienta Grep el patrón `#[0-9a-fA-F]{3,8}\b|rgba?\(|--brand-dark` en `src/` con glob `**/*.{vue,css}`. Solo debe haber resultados en `src/style.css`, y ninguno con `--brand-dark`.

### 10. `src/icons.ts`: icono de luna

Dentro de `icons`, justo después de la línea de `sun`, añadir:

```ts
  moon: 'M20 14.5A8.5 8.5 0 1 1 9.5 4a8 8 0 0 0 10.5 10.5z',
```

No modificar `sun` ni ningún otro icono.

### 11. `src/composables/useTema.ts`: archivo nuevo

```ts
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
```

### 12. `src/components/MainForm.vue`: botón en la cabecera

a) Debajo de `import { useResultado } from '../composables/useResultado'`, añadir:

```ts
import { useTema } from '../composables/useTema'
```

b) Justo antes del comentario `// ---- Lo que se rellena ----`, añadir:

```ts
// ---- Tema claro / oscuro ----
const { tema, alternarTema } = useTema()

```

c) En la plantilla, sustituir la línea del botón de Ajustes dentro de `<header class="top">` por:

```html
      <div class="acciones">
        <button
          type="button"
          class="icon-btn"
          :aria-label="tema === 'oscuro' ? 'Activar modo claro' : 'Activar modo oscuro'"
          @click="alternarTema"
        ><AppIcon :name="tema === 'oscuro' ? 'sun' : 'moon'" /></button>
        <button type="button" class="icon-btn" aria-label="Ajustes" @click="toggleAjustes"><AppIcon name="settings" /></button>
      </div>
```

d) En `<style scoped>`, en `.icon-btn` borrar la línea `margin-right: -11px;` y añadir antes de `.icon-btn` esta regla:

```css
.acciones {
  display: flex;
  margin-right: -11px;
}
```

- Comprobación: el botón de Ajustes queda en el mismo sitio que antes y el nuevo a su izquierda, sin solaparse.

### 13. Actualizar knowledge

La fecha de hoy es 2026-12-22: las líneas `Verificado:` de estos archivos ya la tienen; dejarlas con `2026-12-22`. `README.md` y `overview.md` no cambian (no hay documentos nuevos).

**`.claude/knowledge/features.md`**

a) Entre la sección "## Token de acceso" y "## Lo que la app NO hace (hoy)", añadir:

```markdown
## Modo oscuro

- En la cabecera de Nuevo, a la izquierda de Ajustes, un botón cambia entre claro y oscuro: enseña una luna en claro y un sol en oscuro. Vale para toda la app.
- La primera vez se sigue el tema del sistema, también si cambia con la app abierta. En cuanto se pulsa el botón, la elección se recuerda en el móvil y el sistema deja de influir. Si no se puede guardar, vale hasta cerrar la app.
- El tema se aplica antes de pintar, sin destello blanco.
```

b) En "Lo que la app NO hace (hoy)", borrar la línea `- No tiene modo oscuro: siempre usa el tema claro, por decisión de diseño (ver [decisions.md](decisions.md)).`

**`.claude/knowledge/contracts.md`**, al final de "## Almacenamiento local", añadir:

```markdown
- `localStorage['api-cuentas-tema']`: `claro` u `oscuro`, el tema elegido con el botón. Si no está o tiene otro valor, se sigue el del sistema. La clave está escrita en dos sitios que deben coincidir: [index.html](../../index.html) (se lee antes de pintar) y [useTema.ts](../../src/composables/useTema.ts).
```

En la línea `Verificado:` de `contracts.md` no cambiar nada.

**`.claude/knowledge/decisions.md`**

a) Encima de la primera entrada (`## 2026-12-22 · Flujo de agentes según el tamaño del cambio, con \`reviewer\``), añadir:

```markdown
## 2026-12-22 · Modo oscuro con variables de color y atributo en `<html>`
- **Decisión**: todos los colores son variables por papel en `style.css`, con un valor claro y otro oscuro; `data-tema` en `<html>` elige. Lo pone un script en línea de `index.html` antes de pintar. Sin elección guardada se sigue el sistema. El botón está en la cabecera de Nuevo. La marca se separa en `--brand` (texto, se aclara en oscuro) y `--brand-fondo` (rellenos con texto blanco). El manifest no cambia.
- **Motivo**: un solo sitio para los colores; contraste AA en los dos temas; sin destello blanco al abrir.
- **Descartado**: solo `prefers-color-scheme` (no permite elegir); repetir la paleta oscura en una media query; `light-dark()` (poco compatible); invertir colores con `filter`.
- **Sustituye** a "Solo tema claro" del 2026-12-17.
```

b) Cambiar el título `## 2026-12-17 · Solo tema claro` por `## 2026-12-17 · Solo tema claro (sustituida el 2026-12-22)` y borrar su línea `- **Revisable** si se quiere soporte real de modo oscuro.`

**`.claude/knowledge/architecture.md`**

a) En la tabla "Pantalla Nuevo", después de la fila de `useResultado.ts`, añadir:

```markdown
| [src/composables/useTema.ts](../../src/composables/useTema.ts) | Tema claro u oscuro: botón, elección guardada, tema del sistema y meta `theme-color` |
```

b) En la tabla "Común", sustituir la fila de `src/style.css` por:

```markdown
| [src/style.css](../../src/style.css) | Todas las variables de color (claro y oscuro) y estilos globales |
```

y la de `vite.config.ts / index.html` por:

```markdown
| [vite.config.ts](../../vite.config.ts) / [index.html](../../index.html) | `base`, manifest PWA y metas; `index.html` aplica además el tema antes de pintar |
```

c) Sustituir el cuerpo de "### Cambiar colores" por:

```markdown
Todos están en [style.css](../../src/style.css), con nombre por su papel: en `:root` el tema claro y en `:root[data-tema='oscuro']` el oscuro (el `--velo` de los diálogos, en `::backdrop`). No escribir colores literales en los `.vue` ni en `src/estilos/`; un color nuevo necesita los dos valores. Texto o icono de marca: `--brand`; relleno con texto blanco: `--brand-fondo`. El fondo oscuro `#121619` está repetido en [index.html](../../index.html) y [useTema.ts](../../src/composables/useTema.ts).
```

## Verificación final

1. `npm run build` termina sin errores de tipos ni de Vite. Si `npm` no está en el PATH, decirlo en el informe; no dar el build por bueno.
2. Grep `#[0-9a-fA-F]{3,8}\b|rgba?\(` en `src/` con glob `**/*.{vue,css}`: solo `src/style.css`.
3. Grep `:\s*(white|black)\s*;` en `src/`: sin resultados.
4. Grep `--brand-dark` en `src/` y `.claude/knowledge/`: sin resultados.
5. Grep `var\(--[a-z-]+\)` en `src/`: cada nombre usado está definido en `src/style.css`, o es `--nav-alto`, `--velo`, o una variable local ya existente (`--tono*`, `--total`, `--activa`, `--filas`, `--numero`, `--posicion`, `--desde`, `--dx`, `--alto-ventana`).
6. Grep `api-cuentas-tema` en el proyecto: aparece en `index.html`, `useTema.ts`, `contracts.md` y este plan.
7. `git status`: solo cambian `index.html`, `src/`, `.claude/knowledge/` y aparecen `useTema.ts` y este plan; `autocompletar-concepto.md` sigue igual.

Comprobaciones en el navegador (`npm run dev`), con un token falso para no escribir en la hoja:

- Borrar `api-cuentas-tema`. En DevTools, emular `prefers-color-scheme: dark` y recargar: sale oscuro. Cambiar la emulación a `light` sin recargar: pasa a claro.
- Pulsar el botón: cambia el tema y el icono; recargar: se mantiene, aunque se emule el otro tema del sistema.
- Con el tema oscuro y la red en "Slow 3G", recargar: en ningún momento hay fondo blanco.
- Claro: comparar con la versión anterior (Nuevo, Registros, Pendientes); solo cambia que hay un botón más.
- Oscuro, revisar: Ajustes abierto; "Otra" fecha (el icono del calendario nativo se ve claro); diálogo de confirmar y su fondo; las tres tarjetas de resultado (error: enviar con token falso; móvil: enviar sin red; éxito: simulando con `window.fetch` una respuesta `{"ok":true,"message":"Registro guardado"}`); franja de pendientes e insignia; Pendientes vacía y con elementos; Registros con datos en Movimientos, filtro abierto, Desglose (chips verde y rojo), Año (gráfico) y búsqueda con resaltado; barras inferiores; botón "Mes actual".
- En oscuro, `document.querySelector('meta[name=theme-color]').content` es `#121619`; en claro, `transparent`.
- A 360 px de ancho, la cabecera de Nuevo cabe en una línea.
- El botón se alcanza con Tab, muestra el contorno de foco y su `aria-label` cambia con el tema.

Checklist: RF1 → pasos 10 y 12. RF2 → pasos 2, 11 y 13. RF3 → paso 2. RF4 → pasos 1 a 9 (los valores claros son los literales actuales). RF5 → pasos 1 y 3 a 9. RF6 → paso 1. RF7 → pasos 1, 2, 5, 6, 8, 9 y 11. RF8 → "No tocar".

## Riesgos

- Un color olvidado o una variable mal escrita queda transparente o heredada sin que falle el build: comprobaciones 2 a 5.
- El manifest sigue con `theme_color: '#ffffff'`: en la PWA instalada en Android, la barra de estado del sistema puede verse clara durante la pantalla de arranque (cuyo fondo es el color de marca), antes de que cargue la página. No se puede hacer depender del tema elegido. Se comprueba en el móvil tras desplegar.
- La PWA instalada se actualiza sola, pero el primer arranque tras desplegar puede mostrar aún la versión anterior.
- El tema oscuro no está validado visualmente: los valores están calculados para AA, pero el usuario debe verlo en el móvil antes de darlo por bueno.
