# excelCuentasManager

PWA en Vue 3 + TypeScript + Vite para apuntar gastos, ingresos e inversiones en una hoja de Google Sheets mediante un Google Apps Script.

## Antes de nada: lee `.claude/knowledge/`

La base de conocimiento del proyecto está en [.claude/knowledge/README.md](.claude/knowledge/README.md). Consúltala antes de explorar el código:
- **[.claude/knowledge/contracts.md](.claude/knowledge/contracts.md)** recoge lo intocable: el payload del Apps Script, los valores exactos de `tipoGasto` y `mes`, y la clave del token en `localStorage`. Romperlo no hace fallar el build, pero los datos dejan de guardarse bien en la hoja.
- Si knowledge contradice al código, manda el código: corrige knowledge en el mismo cambio.
- Todo cambio funcional actualiza `.claude/knowledge/` en el mismo cambio.

## Flujo de agentes

Para cambios no triviales: `requirements` → `analyst` → `worker` (en `.claude/agents/`).
- Requisitos en `.claude/requirements/<slug>.md`.
- Planes en `.claude/plans/<slug>.md` (el mismo slug).

## Comandos

- `npm run dev` · `npm run build` (incluye la comprobación de tipos) · `npm run deploy` (GitHub Pages)
- TypeScript en modo estricto con `noUncheckedIndexedAccess`: indexar un array devuelve `T | undefined`.

## Idioma

El proyecto y la conversación son en español.
