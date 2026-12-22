# Visión general

Verificado: 2026-12-22

## Qué es

Una PWA personal ("Gastos") para apuntar **gastos, ingresos e inversiones** en una hoja de Google Sheets desde el móvil. La app tiene el formulario de alta y una pantalla de consulta de movimientos. La hoja de cálculo es la que guarda y resume los datos, a través de un Google Apps Script.

## Stack

- Vue 3 (`<script setup>`) + TypeScript (en modo estricto, con `noUncheckedIndexedAccess` activado por `@vue/tsconfig`).
- Vite 7 + `@vitejs/plugin-vue`.
- `vite-plugin-pwa` (manifest "Gastos", `registerType: 'autoUpdate'`, idioma `es-MX`).
- Sin dependencias de runtime aparte de `vue`: ni router, ni store, ni librería de UI o de iconos.

## Ejecutar y desplegar

| Acción | Comando |
|---|---|
| Desarrollo | `npm run dev` |
| Build (con comprobación de tipos) | `npm run build` (`vue-tsc -b && vite build`) |
| Previsualizar build | `npm run preview` |
| Desplegar a GitHub Pages | `npm run deploy` (hace build y publica `dist/` con `gh-pages`) |

- La app se sirve bajo **`/excelCuentasManager/`** (`base` en [vite.config.ts](../../vite.config.ts)).
- Iconos PWA en [public/](../../public/) (`icon-128/256/512.png`).

## Entorno local conocido

- En la máquina de desarrollo actual (Windows), Node.js/npm y git **no estaban en el PATH** de las sesiones de Claude Code a fecha 2026-12-17, así que no se podía ejecutar el build ni git desde ahí.

## Pendientes conocidos

- El manifest PWA referencia los iconos como `/icon-128.png` (ruta absoluta), pero la app vive bajo `/excelCuentasManager/`, así que puede que no carguen en GitHub Pages **(no verificado)**.
- `index.html` referencia iconos en `./src/assets/`, que en el build de producción no existe tal cual **(no verificado)**.
