# excelCuentasManager

PWA en Vue 3 + TypeScript + Vite para apuntar gastos, ingresos e inversiones en una hoja de Google Sheets mediante un Google Apps Script.

## Antes de nada: lee `.claude/knowledge/`

La base de conocimiento del proyecto está en [.claude/knowledge/README.md](.claude/knowledge/README.md). Consúltala antes de explorar el código:
- **[.claude/knowledge/contracts.md](.claude/knowledge/contracts.md)** recoge lo intocable: el payload del Apps Script, los valores exactos de `tipoGasto` y `mes`, y la clave del token en `localStorage`. Romperlo no hace fallar el build, pero los datos dejan de guardarse bien en la hoja.
- Si knowledge contradice al código, manda el código: corrige knowledge en el mismo cambio.
- Todo cambio funcional actualiza `.claude/knowledge/` en el mismo cambio.

## Flujo de agentes

Los agentes están en `.claude/agents/`. Elige el flujo según el tamaño del cambio, di en una línea cuál usas y lánzalo sin esperar a que el usuario nombre los agentes: esta sección es su petición permanente de usarlos.

- **Pequeño** (un texto, un estilo, un bug claro): directamente en el chat, sin agentes.
- **Mediano** (se entiende qué se quiere, pero toca varios archivos o hay que elegir cómo hacerlo): `analyst` → `worker` → `reviewer`.
- **Grande o difuso** (funcionalidad nueva o petición con dudas por resolver): `requirements` → `analyst` → `worker` → `reviewer`. Para y espera la aprobación del usuario tras los requisitos y tras el plan.

Reglas:
- Si dudas entre dos tamaños, elige el menor. Si toca algo de `contracts.md`, es mediano como mínimo.
- Los agentes no ven el chat: pásales la petición, las decisiones ya tomadas y las rutas de los documentos. Al `reviewer`, dile también qué cambios sin commit había antes de empezar.
- Si un agente devuelve preguntas, házselas al usuario; no las respondas por él.
- Si el `reviewer` encuentra problemas de ejecución, corrígelos en el chat; si el fallo es del plan, vuelve al `analyst`. Tras corregir algo bloqueante, repite la revisión una vez; si sigue fallando, para y cuéntaselo al usuario.
- Requisitos en `.claude/requirements/<slug>.md`.
- Planes en `.claude/plans/<slug>.md` (el mismo slug).

## Comandos

- `npm run dev` · `npm run build` (incluye la comprobación de tipos) · `npm run deploy` (GitHub Pages)
- TypeScript en modo estricto con `noUncheckedIndexedAccess`: indexar un array devuelve `T | undefined`.

## Idioma

El proyecto y la conversación son en español.
