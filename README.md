# excelCuentasManager

App web para apuntar gastos, ingresos e inversiones en una hoja de Google Sheets desde el móvil. Está pensada para usarse con una mano y se puede instalar como una app (PWA).

## Qué hace

1. Eliges el tipo (gasto, ingreso o inversión), la categoría, la fecha, el concepto y la cantidad.
2. Antes de enviar, una ventana te muestra el resumen para que lo confirmes.
3. El movimiento se guarda en la hoja y la app te avisa de si ha ido bien o ha fallado.

La app solo añade movimientos. Para consultarlos, editarlos o borrarlos se usa la propia hoja.

## Cómo funciona

```
App (Vue) → Google Apps Script → Google Sheets
```

La app no tiene servidor propio: envía cada movimiento a un Google Apps Script, que lo escribe en la hoja. El código de ese script no está en este repositorio.

Para guardar hace falta un **token de acceso**. Se pide la primera vez, se guarda en el navegador y se puede cambiar desde el botón de ajustes. No lo subas nunca al repositorio.

## Desarrollo

Necesitas Node.js (probado con la versión 24). El proyecto está en la subcarpeta `excelCuentasManager`:

```bash
cd excelCuentasManager
npm install
npm run dev
```

| Comando | Qué hace |
|---|---|
| `npm run dev` | Arranca la app en local |
| `npm run build` | Comprueba los tipos y genera la versión de producción |
| `npm run deploy` | Compila y publica en GitHub Pages |

> En local también se escribe en la hoja real: si envías un movimiento de prueba, tendrás que borrarlo a mano.

Hecha con Vue 3, TypeScript y Vite.

## Más información

La documentación detallada está en [`excelCuentasManager/.claude/knowledge`](excelCuentasManager/.claude/knowledge/README.md). Antes de cambiar categorías o datos que se envían, lee [`contracts.md`](excelCuentasManager/.claude/knowledge/contracts.md): la hoja espera unos textos exactos.
