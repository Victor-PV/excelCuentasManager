# Arquitectura

Verificado: 2026-12-22

## Piezas

```
[PWA Vue (GitHub Pages)] --POST JSON / GET catálogo y registros--> [Google Apps Script (web app)] --> [Google Sheets]
```

| Archivo | Papel |
|---|---|
| [src/main.ts](../../src/main.ts) | Monta la app y carga `style.css` |
| [src/App.vue](../../src/App.vue) | Marco de la app: selector inferior y cambio entre `MainForm` (Nuevo) y `RegistrosView` (Registros). Usa `v-show` para no perder lo escrito; no hay router |
| [src/components/RegistrosView.vue](../../src/components/RegistrosView.vue) | Pantalla de registros: mes, descarga por año, resumen y filtro. Usa `ListaMovimientos.vue`, `FiltroTipos.vue` y `DesgloseGastos.vue` |
| [src/registros.ts](../../src/registros.ts) | Movimientos: `GET records`, validación, copia por año y formato de importes |
| [src/categorias.ts](../../src/categorias.ts) | Nombre, icono y clase de cada `tipoGasto`, compartidos por las dos pantallas |
| [src/config.ts](../../src/config.ts) | `ENDPOINT`, clave del token y abreviaturas de mes |
| [src/components/AvisoFallo.vue](../../src/components/AvisoFallo.vue) | Franja ámbar con "Reintentar", usada en las dos pantallas |
| [src/components/MainForm.vue](../../src/components/MainForm.vue) | **Lógica y UI del alta**: estado, cálculo de la fecha, envío y resultado |
| [src/catalogo.ts](../../src/catalogo.ts) | Catálogo de tipos y categorías: `GET first_load`, validación, copia en `localStorage`, lista de reserva y catálogo en uso (`catalogoActual`) |
| [src/components/AppIcon.vue](../../src/components/AppIcon.vue) | Pinta un icono de línea por nombre; hereda color y tamaño del texto |
| [src/icons.ts](../../src/icons.ts) | Trazos SVG de los iconos y tipo `IconName` |
| [src/style.css](../../src/style.css) | Base global mínima (tema claro, fuente del sistema, foco) |
| [vite.config.ts](../../vite.config.ts) | `base`, plugin Vue y manifest PWA |
| [index.html](../../index.html) | Shell HTML y metas de PWA/iOS |

## Flujo de un envío (`handleSubmit` y `confirmarEnvio` en MainForm.vue)

`handleSubmit` hace los pasos 1 a 4 y abre el diálogo de confirmación. `confirmarEnvio` hace el 5 y el 6.

1. Si no hay token → abre Ajustes y no envía nada.
2. Convierte la cantidad del texto a número; si no es válida, muestra un error y no envía.
3. Calcula la fecha (Hoy/Ayer/Otra) y la descompone en `anio`, `mes` (abreviatura) y `dia`.
4. Calcula `tipoGasto`: si es un gasto, el `value` de la categoría; si es un ingreso o una inversión, el `value` que da el catálogo.
5. Hace `fetch(ENDPOINT, { method: 'POST', body: JSON.stringify(payload) })`.
6. Lee la respuesta JSON y muestra el resultado (ver [contracts.md](contracts.md)).

## Dónde cambiar cosas habituales

| Quiero… | Dónde |
|---|---|
| Añadir o renombrar una categoría | `MAIN_COMBO` en el Apps Script (fuera del repo). **Ojo**: el `value` debe existir en la hoja; ver contracts.md. La reserva está en `CATALOGO_RESERVA` (catalogo.ts) |
| Cambiar qué categorías se ven sin pulsar "Más" | Orden del grupo `Gasto` en `MAIN_COMBO` + `NUM_PRINCIPALES` (MainForm.vue). Las 4 primeras son la fila de abajo, la más cercana al pulgar |
| Cambiar el endpoint | La constante `ENDPOINT` en config.ts |
| Añadir o cambiar un icono | `src/icons.ts`, y el mapa `ICONOS` (por `value`) en categorias.ts |
| Colores | Variables CSS `--brand`, `--ink`… en `:root` (`src/style.css`), junto a `--nav-alto`, el alto del selector inferior |
