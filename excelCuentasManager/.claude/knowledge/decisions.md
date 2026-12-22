# Decisiones

Registro breve de decisiones tomadas y su motivo, para no volver a debatirlas. La más reciente va arriba. Formato: fecha · decisión · motivo · alternativas descartadas.

## 2026-12-22 · Catálogo desde el backend, con copia y reserva
- **Decisión**: las categorías y los `value` de ingreso e inversión se leen con `GET first_load`. Se guarda la última respuesta válida en `localStorage` y el código conserva una lista de reserva. El selector Gasto/Ingreso/Inversión y los iconos siguen siendo del cliente.
- **Motivo**: un único catálogo, el del script, sin perder el uso del formulario sin cobertura.
- **Descartado**: solo la lista fija en el cliente (se desincroniza); caché con el service worker (guardaría también respuestas de error); tomar del back las etiquetas del selector (cambiaría su texto).

## 2026-12-19 · Dos pantallas con selector inferior
- **Decisión**: selector deslizante abajo con "Nuevo" y "Registros". Registros se deja vacía.
- **Motivo**: se quieren consultar los movimientos desde la app, pero el diseño de la lista y el endpoint se decidirán después.
- **Descartado**: un primer boceto de Registros (totales del mes, filtros y lista por días), que no convenció. No retomarlo sin preguntar.

## 2026-12-18 · Confirmación antes de enviar
- **Decisión**: un `<dialog>` nativo resume el movimiento y pide confirmarlo. Sus botones quedan por encima del de guardar, y hay 28 px entre la cantidad y guardar.
- **Motivo**: era fácil pulsar guardar sin querer, y la app no puede borrar lo ya enviado. Si los botones coincidieran, un doble toque confirmaría solo.

## 2026-12-18 · Controles principales abajo, al alcance del pulgar
- **Decisión**: cantidad y guardar van en una barra inferior fija; categorías, fecha y concepto, encima, en ese orden; tipo y ajustes, arriba, porque casi todo son gastos y apenas se cambian. Las categorías crecen para aprovechar el hueco y, en pantallas altas, se ven las 14; sus filas van de abajo arriba, con las más usadas junto al pulgar. Los botones y campos principales miden al menos 44 px de alto. El aviso de resultado flota arriba.
- **Motivo**: la app se usa en el móvil con una mano, y la cantidad quedaba demasiado alta.
- **Sustituye** a "cantidad grande arriba" del rediseño del 2026-12-17.

## 2026-12-18 · Iconos de línea en SVG propio
- **Decisión**: iconos minimalistas de línea, en el color de la app (`--brand`), definidos en `src/icons.ts` y pintados con `AppIcon.vue`.
- **Motivo**: los emoji desentonaban con el diseño. Con SVG propio no se añaden dependencias.
- **Sustituye** a la decisión del 2026-12-17 de usar emoji.

## 2026-12-17 · Flujo de agentes requirements → analyst → worker + esta base de conocimiento
- **Motivo**: probar en un proyecto pequeño un flujo que se quiere aplicar a un proyecto grande del trabajo, con modelos baratos para conversar y ejecutar, y un modelo medio para analizar.
- **Cómo**: agentes en `.claude/agents/`, con traspaso de trabajo por `.claude/requirements/` y `.claude/plans/`; esta carpeta `.claude/knowledge/` como memoria compartida.

## 2026-12-17 · Rediseño del formulario principal
- **Decisión**: selector segmentado Gasto/Ingreso/Inversión; cantidad grande arriba; fecha con chips Hoy/Ayer/Otra; rejilla de categorías (7 visibles + "Más").
- **Motivo**: apuntar un gasto en unos 3 toques desde el móvil.
- **Descartado**: tres desplegables de año/mes/día (lentos y con 100 años de rango) y un desplegable único de categorías.

## 2026-12-17 · Iconos de categoría con emoji (sustituida el 2026-12-18)
- **Motivo**: no añadir dependencias, porque la app no tiene librería de iconos.
- **Descartado**: Tabler/Material Icons (requieren otra dependencia o una fuente web).

## 2026-12-17 · Token en panel de Ajustes (⚙️)
- **Motivo**: el antiguo botón ↺ junto a "Enviar" borraba el token y era fácil pulsarlo sin querer; `prompt()` es mala UX.
- **Se mantiene** la clave de `localStorage` para no perder los tokens ya guardados.

## 2026-12-17 · Solo tema claro
- **Motivo**: el CSS anterior mezclaba modo oscuro global con una tarjeta blanca fija y quedaba roto en modo oscuro. Se fuerza `color-scheme: light`.
- **Revisable** si se quiere soporte real de modo oscuro.

## 2026-12-17 · Fuente del sistema
- **Motivo**: se declaraba 'Mulish' pero nunca se cargaba. Se usa la fuente del sistema para no depender de Google Fonts.
