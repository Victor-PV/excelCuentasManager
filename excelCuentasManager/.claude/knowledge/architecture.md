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
| [src/App.vue](../../src/App.vue) | Cambia entre las tres pantallas. Usa `v-show` para no perder lo escrito; no hay router |
| [src/pantallas.ts](../../src/pantallas.ts) | Lista de pantallas. Su orden gobierna la barra, el deslizamiento y la transición |
| [src/components/BarraNavegacion.vue](../../src/components/BarraNavegacion.vue) | Barra inferior Nuevo / Registros / Pendientes, con el número de la cola |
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
| [src/components/nuevo/CampoConcepto.vue](../../src/components/nuevo/CampoConcepto.vue) | Campo Concepto y su desplegable de sugerencias |
| [src/components/nuevo/BarraCantidad.vue](../../src/components/nuevo/BarraCantidad.vue) | Cantidad y botón de guardar |
| [src/components/nuevo/DialogoConfirmar.vue](../../src/components/nuevo/DialogoConfirmar.vue) | Confirmación antes de enviar |
| [src/components/nuevo/TarjetaResultado.vue](../../src/components/nuevo/TarjetaResultado.vue) | Tarjeta de éxito, error o "Guardado en el móvil". Va con `Teleport` a `body`: sigue visible si se cambia de pantalla mientras se muestra |
| [src/formulario.ts](../../src/formulario.ts) | Tipos de movimiento, fecha elegida y lectura de la cantidad |
| [src/conceptos.ts](../../src/conceptos.ts) | Lista de conceptos usados: apuntar (desde MainForm, al guardar), borrar, relleno inicial (desde useRegistros) y sugerir |
| [src/composables/useToken.ts](../../src/composables/useToken.ts) | Token y apertura de Ajustes |
| [src/composables/useCatalogoRemoto.ts](../../src/composables/useCatalogoRemoto.ts) | Descarga del catálogo y su aviso |
| [src/composables/useEnvio.ts](../../src/composables/useEnvio.ts) | Confirmación, envío desde el formulario y copia en la cola mientras dura |
| [src/composables/useResultado.ts](../../src/composables/useResultado.ts) | Datos de la tarjeta de resultado |
| [src/composables/useTema.ts](../../src/composables/useTema.ts) | Tema claro u oscuro: botón, elección guardada, tema del sistema y meta `theme-color` |

### Envío y cola sin conexión

| Archivo | Papel |
|---|---|
| [src/envio.ts](../../src/envio.ts) | El único `POST`: clasifica en ok / rechazado / fallo y pone los envíos en fila |
| [src/cola.ts](../../src/cola.ts) | Cola en `localStorage`, validada, sin Vue |
| [src/composables/useCola.ts](../../src/composables/useCola.ts) | Estado compartido de la cola y reintentos (`iniciarCola`, llamado en main.ts) |
| [src/components/cola/FranjaPendientes.vue](../../src/components/cola/FranjaPendientes.vue) | Franja "N pendientes · Ver" (en Nuevo y Registros); "Ver" emite un evento que llega a App.vue |
| [src/components/PendientesView.vue](../../src/components/PendientesView.vue) | Pantalla Pendientes: grupos, estado de la conexión y "Reintentar todo" |
| [src/components/cola/ItemCola.vue](../../src/components/cola/ItemCola.vue) | Una fila de Pendientes: motivo, reintentar y descartar |

### Pantalla Registros

| Archivo | Papel |
|---|---|
| [src/components/RegistrosView.vue](../../src/components/RegistrosView.vue) | Une las piezas de la pantalla |
| [src/components/registros/TarjetasResumen.vue](../../src/components/registros/TarjetasResumen.vue) | Tarjetas del mes: Gastos, Ingresos, Invertido |
| [src/components/registros/LineaBalance.vue](../../src/components/registros/LineaBalance.vue) | Línea de balance y % de ahorro |
| [src/components/registros/SelectorVista.vue](../../src/components/registros/SelectorVista.vue) | Movimientos / Desglose / Año (lista `VISTAS`) |
| [src/components/registros/FiltroTipos.vue](../../src/components/registros/FiltroTipos.vue) | Botón del filtro y resumen |
| [src/components/registros/PanelFiltro.vue](../../src/components/registros/PanelFiltro.vue) | Desplegable del filtro |
| [src/components/registros/ListaMovimientos.vue](../../src/components/registros/ListaMovimientos.vue) | Lista por días |
| [src/components/registros/PendientesMes.vue](../../src/components/registros/PendientesMes.vue) | Sin guardar en la hoja, del mes mostrado |
| [src/components/registros/DesgloseGastos.vue](../../src/components/registros/DesgloseGastos.vue) | Gastos por categoría |
| [src/components/registros/SelectorMes.vue](../../src/components/registros/SelectorMes.vue) | Selector de mes (de año en la vista Año) y botón "Mes actual" / "Año actual" |
| [src/components/registros/CifrasAnio.vue](../../src/components/registros/CifrasAnio.vue) | Gastado, media, ahorrado y mes más caro del año |
| [src/components/registros/GraficoAnual.vue](../../src/components/registros/GraficoAnual.vue) | Gráfico de gasto por mes; cada barra abre su mes |
| [src/components/registros/BarraBusqueda.vue](../../src/components/registros/BarraBusqueda.vue) | Campo de búsqueda y ✕, en el sitio de la cabecera |
| [src/components/registros/ResultadosBusqueda.vue](../../src/components/registros/ResultadosBusqueda.vue) | Resultados por mes con la coincidencia resaltada |
| [src/composables/useRegistros.ts](../../src/composables/useRegistros.ts) | Mes mostrado, descarga del año y del año anterior (para enero) |
| [src/composables/useResumenMes.ts](../../src/composables/useResumenMes.ts) | Totales, balance, comparación, filtro y desglose |
| [src/composables/useResumenAnio.ts](../../src/composables/useResumenAnio.ts) | Cifras de la vista Año |
| [src/composables/useBusqueda.ts](../../src/composables/useBusqueda.ts) | Modo búsqueda: texto y resultados del año |

### Común

| Archivo | Papel |
|---|---|
| [src/config.ts](../../src/config.ts) | `ENDPOINT`, clave del token y abreviaturas de mes |
| [src/catalogo.ts](../../src/catalogo.ts) | Catálogo: `GET first_load`, validación, copia, reserva y catálogo en uso (`catalogoActual`) |
| [src/registros.ts](../../src/registros.ts) | Movimientos: `GET records`, validación, copia por año y suma de importes |
| [src/formato.ts](../../src/formato.ts) | Formato de importes de toda la app: `importe()` ("1.450,00") y `euros()` ("1.450,00 €") e `importeCorto()` ("1,5k", barras del año) y `eurosDeMovimiento()` (filas, "+" en ingresos). Propio y no `Intl` porque en español `Intl` no separa los miles con 4 cifras |
| [src/calculos.ts](../../src/calculos.ts) | Funciones puras: balance, % de ahorro, variación, recorte hasta el mismo día y resumen del año |
| [src/busqueda.ts](../../src/busqueda.ts) | Funciones puras de la búsqueda: normalizar, coincidir, partir para resaltar y agrupar por mes |
| [src/estilos/tonos.css](../../src/estilos/tonos.css) | Verde, rojo y gris de las cifras de Registros |
| [src/estilos/tarjetas-resumen.css](../../src/estilos/tarjetas-resumen.css) | Tarjetas de cifras del mes y del año (mismo tamaño) |
| [src/categorias.ts](../../src/categorias.ts) | Nombre, icono y clase de cada `tipoGasto` |
| [src/components/AvisoFallo.vue](../../src/components/AvisoFallo.vue) | Franja ámbar con "Reintentar" |
| [src/components/AppIcon.vue](../../src/components/AppIcon.vue) / [src/icons.ts](../../src/icons.ts) | Iconos de línea |
| [src/style.css](../../src/style.css) | Todas las variables de color (claro y oscuro) y estilos globales |
| [vite.config.ts](../../vite.config.ts) / [index.html](../../index.html) | `base`, manifest PWA y metas; `index.html` aplica además el tema antes de pintar |

## Flujo de un envío

`handleSubmit` (MainForm.vue) hace los pasos 1 a 4; `pedirConfirmacion` y `confirmarEnvio` (useEnvio.ts), el resto.

1. Si no hay token → abre Ajustes y no envía nada.
2. Convierte la cantidad a número; si no es válida, muestra un error y no envía.
3. Calcula la fecha (Hoy/Ayer/Otra) y la descompone en `anio`, `mes` (abreviatura) y `dia`.
4. Calcula `tipoGasto`: si es un gasto, el `value` de la categoría; si no, el que da el catálogo.
5. Abre el diálogo de confirmación.
6. Al confirmar, se guarda en la cola (marcado como "en directo", para que ninguna tanda lo coja) y, si hay red, `enviarMovimiento` (envio.ts). `ok` → se quita de la cola, tarjeta verde y se vacía la cola; `rechazado` → se quita de la cola, tarjeta roja y el formulario se conserva; `fallo` o sin red → se queda como pendiente, tarjeta azul (ver [contracts.md](contracts.md)). Si queda en la hoja o en la cola, MainForm apunta el concepto escrito (conceptos.ts).

## Recetas para cambios típicos

Después de cualquier cambio: `npm run build` (comprueba los tipos) y probarlo con `npm run dev`. Antes de tocar datos que viajan o se guardan, leer [contracts.md](contracts.md).

### Tocar el envío o la cola
1. El `POST` solo se hace en [envio.ts](../../src/envio.ts), siempre con `enviarMovimiento` (así no hay dos a la vez).
2. Un reintento nuevo (otro evento) llama a `vaciarCola()` (o `reintentarUno(id)` de `useCola`); no recorrer la cola por otro lado.
3. Tras `guardarAntesDeEnviar` hay que acabar siempre en `soltar(id)`, o ese movimiento no se reintentará hasta recargar.
4. Un cálculo nuevo de Registros parte de `movimientos`, nunca de la cola: lo pendiente no cuenta.
5. Probar sin red sustituyendo `window.fetch` y con un token falso, para no escribir en la hoja.

### Añadir una categoría de gasto
1. En el Apps Script (fuera de este repo), añadirla a `MAIN_COMBO` y crear su bloque en la hoja. El `value` debe coincidir letra por letra con el título del bloque.
2. Opcional, icono propio: añadir el dibujo en [icons.ts](../../src/icons.ts) y asociarlo al `value` en el mapa `ICONOS` de [categorias.ts](../../src/categorias.ts).
3. Opcional: añadirla a `CATALOGO_RESERVA` en [catalogo.ts](../../src/catalogo.ts) (solo se usa si nunca se ha podido descargar).
4. Para cambiar cuáles se ven sin pulsar "Más": el orden en `MAIN_COMBO` y `NUM_PRINCIPALES` en [RejillaCategorias.vue](../../src/components/nuevo/RejillaCategorias.vue).

### Cambiar la URL del script
Cambiar `ENDPOINT` en [config.ts](../../src/config.ts). La nueva web app debe cumplir [contracts.md](contracts.md).

### Añadir una pantalla
El ejemplo a copiar es Pendientes. El deslizamiento, el sentido de la transición y la pastilla salen solos del orden de la lista.
1. [pantallas.ts](../../src/pantallas.ts): añadir el identificador a `Pantalla` y su botón a `pantallas`, en el sitio que le toque de izquierda a derecha (icono en [icons.ts](../../src/icons.ts)).
2. [App.vue](../../src/App.vue): otra `<Transition :name="transicion">` con el componente en `v-show`. El componente debe tener un único elemento raíz, sin comentarios fuera de él en la plantilla.
3. [BarraNavegacion.vue](../../src/components/BarraNavegacion.vue): comprobar que los textos caben a 360 px (con tres van justos).


### Añadir una vista a Registros
1. Añadir su identificador al tipo `Vista` ([useResumenMes.ts](../../src/composables/useResumenMes.ts)) y a la lista `VISTAS` de [SelectorVista.vue](../../src/components/registros/SelectorVista.vue); la pastilla se ajusta sola.
2. Pintarla en [RegistrosView.vue](../../src/components/RegistrosView.vue) con su propio `v-else-if`.
3. Si no es una vista del mes, revisar ahí las condiciones `vista === 'anio'` (tarjetas y computed `soloAnio`, que gobierna flechas, selector y botón de abajo; la búsqueda también lo activa).

### Cambiar colores
Todos están en [style.css](../../src/style.css), con nombre por su papel: en `:root` el tema claro y en `:root[data-tema='oscuro']` el oscuro (el `--velo` de los diálogos, en `::backdrop`). No escribir colores literales en los `.vue` ni en `src/estilos/`; un color nuevo necesita los dos valores. Texto o icono de marca: `--brand`; relleno con texto blanco: `--brand-fondo`. El fondo oscuro `#121619` está repetido en [index.html](../../index.html) y [useTema.ts](../../src/composables/useTema.ts).

### Cambiar el formato de los importes
Todo pasa por [formato.ts](../../src/formato.ts): `euros()` en Registros y `importe()` en la confirmación y la tarjeta de resultado. No formatear importes con `toLocaleString`/`Intl` en otros sitios, o volverán a salir sin punto de miles con 4 cifras.

### Tocar el gesto de deslizar
Los umbrales son las constantes de [useDeslizar.ts](../../src/composables/useDeslizar.ts). Para que no empiece sobre un elemento, ponerle el atributo `data-no-deslizar`. Probar con dedo y con ratón.

### Cambiar un texto
Buscar la frase en `src/`. Los textos fijos están en la plantilla del componente de la tabla de arriba; los de avisos, en `useCatalogoRemoto.ts` y `useRegistros.ts`; los de envío, en `envio.ts` y `useEnvio.ts`; los de validación, en `MainForm.vue`. Los mensajes "Registro guardado" o "Token incorrecto…" vienen del Apps Script. **No** cambiar `title` ni `value` del catálogo: no son textos de pantalla.

### Añadir un campo al formulario
Guardar el valor en [MainForm.vue](../../src/components/MainForm.vue), añadirlo al `payload`, a `MovimientoEnvio` ([envio.ts](../../src/envio.ts)), a la cola ([cola.ts](../../src/cola.ts): tipo, validación y `anadirACola`) y al envío de [useCola.ts](../../src/composables/useCola.ts). El Apps Script y la hoja tienen que aceptarlo: es un cambio de contrato.
