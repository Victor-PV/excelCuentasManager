# Base de conocimiento del proyecto

Verificado: 2026-12-22

Lo que hay que saber de **excelCuentasManager** sin tener que redescubrirlo leyendo el código. La usan las personas y los agentes (`requirements`, `analyst`, `worker`, `reviewer`).

## Índice

| Documento | Para qué consultarlo |
|---|---|
| [overview.md](overview.md) | Qué es, stack, cómo se ejecuta y se despliega |
| [features.md](features.md) | Qué hace hoy la app, desde el punto de vista del usuario |
| [architecture.md](architecture.md) | Piezas, flujo de datos y dónde vive cada cosa |
| [contracts.md](contracts.md) | **Lo intocable**: contratos con el Apps Script / Google Sheets |
| [decisions.md](decisions.md) | Decisiones tomadas, con fecha y motivo |

## Reglas de mantenimiento

1. **Documentar lo que es caro de redescubrir**: contratos, decisiones y su porqué, funcionalidades y lo que no está en el repo. No copiar código; enlazar al archivo.
2. **El código manda.** Si un documento contradice al código, el documento está desactualizado: hay que corregirlo en el mismo cambio en el que se detecta.
3. **Cada cambio funcional actualiza knowledge en el mismo cambio.** El `analyst` incluye en cada plan un paso "Actualizar knowledge" y el `worker` lo ejecuta como un paso más; el `reviewer` comprueba que se ha hecho.
4. **Cada documento lleva su línea `Verificado: AAAA-MM-DD`**, que se actualiza al revisarlo contra el código.
5. **Lo no verificable se marca como tal** (por ejemplo, el comportamiento del Apps Script, cuyo código no está en este repo) con la etiqueta **(no verificado)**.
6. **Crece por uso**: si alguien (persona o agente) tarda en entender algo del proyecto, ese algo se añade aquí.
