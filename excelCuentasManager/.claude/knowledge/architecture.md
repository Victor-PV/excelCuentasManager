# Arquitectura

Verificado: 2026-12-19

## Piezas

```
[PWA Vue (GitHub Pages)] --POST JSON--> [Google Apps Script (web app)] --> [Google Sheets]
```

| Archivo | Papel |
|---|---|
| [src/main.ts](../../src/main.ts) | Monta la app y carga `style.css` |
| [src/App.vue](../../src/App.vue) | Marco de la app: selector inferior y cambio entre `MainForm` (Nuevo) y `RegistrosView` (Registros). Usa `v-show` para no perder lo escrito; no hay router |
| [src/components/RegistrosView.vue](../../src/components/RegistrosView.vue) | Pantalla de registros, vacía: faltan el diseño y el endpoint de lectura |
| [src/components/MainForm.vue](../../src/components/MainForm.vue) | **Toda la lógica y la UI del alta**: estado, catálogo de categorías, cálculo de la fecha, llamada al endpoint y resultado |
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
4. Calcula `tipoGasto`: si es un gasto, el `value` de la categoría; si es un ingreso o una inversión, el texto fijo correspondiente.
5. Hace `fetch(ENDPOINT, { method: 'POST', body: JSON.stringify(payload) })`.
6. Lee la respuesta JSON y muestra el resultado (ver [contracts.md](contracts.md)).

## Dónde cambiar cosas habituales

| Quiero… | Dónde |
|---|---|
| Añadir o renombrar una categoría | El array `categorias` en MainForm.vue. **Ojo**: el `value` debe existir en la hoja; ver contracts.md |
| Cambiar qué categorías se ven sin pulsar "Más" | Orden del array `categorias` + `NUM_PRINCIPALES`. Las 4 primeras del array son la fila de abajo, la más cercana al pulgar |
| Cambiar el endpoint | La constante `ENDPOINT` en MainForm.vue |
| Añadir o cambiar un icono | `src/icons.ts`, y el campo `icon` de la categoría en MainForm.vue |
| Colores | Variables CSS `--brand`, `--ink`… en `:root` (`src/style.css`), junto a `--nav-alto`, el alto del selector inferior |
