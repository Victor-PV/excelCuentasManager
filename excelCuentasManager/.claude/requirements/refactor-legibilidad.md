# Refactor de legibilidad: componentes, comentarios y guía para tocar el código

## Objetivo
Reorganizar el código de la PWA en piezas con una responsabilidad clara, documentarlo en español y dejar una guía, para que el usuario pueda modificarla por su cuenta. No cambia nada de lo que ve ni de lo que se envía o se guarda: es un refactor puro.

## Requisitos funcionales
- RF1: La app se ve y se comporta igual que antes en todas las pantallas y flujos de `.claude/knowledge/features.md`: alta (tipo, categoría, fecha, concepto, cantidad, guardar, confirmación, tarjeta de éxito y error), ajustes/token, registros (tarjetas, selector Movimientos/Desglose, filtro, mes, actualizar, aviso de fallo), selector inferior y gesto de deslizar entre pantallas.
- RF2: Los mensajes, títulos, etiquetas, placeholders y textos de error son exactamente los mismos (carácter a carácter).
- RF3: Los estilos son los mismos: mismos colores, tamaños, espaciados, animaciones y comportamiento en `prefers-reduced-motion`. Mismo comportamiento en móvil y en PC (ratón).
- RF4: Las peticiones de red son idénticas: mismas URL, mismos parámetros, mismo cuerpo, mismo orden y momento de envío (ver contratos).
- RF5: Los archivos grandes se separan en componentes (y en módulos de lógica cuando ayude). Piezas de partida:
  - `MainForm.vue` (~936 líneas): ajustes/token, selector de tipo, rejilla de categorías, fecha, concepto, barra de cantidad y guardar, diálogo de confirmación, tarjeta de resultado, y la lógica de envío.
  - `RegistrosView.vue` (~452 líneas).
  - `App.vue` (~305 líneas): el gesto de deslizar y la transición entre pantallas deben salir a su propia pieza reutilizable.
  - `FiltroTipos.vue` (~288 líneas).
  - La lógica con estado propio (gesto, carga de catálogo, carga de registros, envío) puede vivir en composables o módulos aparte, si eso la hace más fácil de entender. No se trocea por trocear.
- RF6: Cada archivo de `src/` tiene una cabecera de comentario en español: para qué sirve y cómo encaja con el resto.
- RF7: Funciones y composables exportados llevan JSDoc: qué hacen, parámetros, qué devuelven y efectos laterales (peticiones, `localStorage`, eventos del DOM).
- RF8: Cada componente documenta sus `props`, `emits` y lo que expone con `defineExpose` (si lo hay).
- RF9: Los comentarios explican el porqué de la lógica no evidente (por ejemplo, por qué el clic posterior al arrastre se anula, por qué `v-show` y no `v-if`, por qué hay una resistencia de 1/4). No se comenta lo trivial ni se repite el código.
- RF10: Se crea una guía para quien vaya a tocar el código, con: dónde está cada cosa y recetas para los cambios típicos (añadir una categoría, cambiar la URL del script, añadir una pantalla, cambiar colores, tocar el gesto, cambiar un texto). Las recetas describen los pasos y enlazan a los archivos; no copian código.

## Requisitos no funcionales / restricciones
- RNF1 (contratos, no se tocan; ver `.claude/knowledge/contracts.md`):
  - `POST` a `ENDPOINT` con `JSON.stringify(payload)` **sin cabecera `Content-Type`**.
  - Payload con exactamente las claves `token`, `anio`, `mes`, `dia`, `tipoGasto`, `concepto`, `cantidad`, con los mismos valores (`ENE`…`DIC`, `tipoGasto` tal cual, `concepto` sin espacios en los extremos).
  - `GET` con `first_load` y `records` (y `anio`, `mes` opcional) con los mismos parámetros.
  - Claves de `localStorage` sin cambios: `api-cuentas-token`, `api-cuentas-catalogo`, `api-cuentas-registros-<anio>`.
  - Validación de respuestas (catálogo y registros) con las mismas reglas.
  - Los `title` de los grupos (`Gasto`, `Ingresos`, `Ahorro`) y los `value` del catálogo no cambian.
- RNF2: Sin dependencias nuevas en `package.json` y sin tests nuevos (ver preguntas abiertas).
- RNF3: `npm run build` pasa sin errores con TypeScript estricto y `noUncheckedIndexedAccess`.
- RNF4: El código sigue en español (nombres de funciones y variables ya existentes se mantienen; no se renombra por estilo).
- RNF5: La guía y los comentarios se escriben en lenguaje llano: el usuario no escribió la mayor parte del código.
- RNF6: Compatibilidad con PWA y GitHub Pages: `base` de `vite.config.ts`, manifest e `index.html` sin cambios.

## Fuera de alcance
- Cambiar comportamiento, textos, estilos o peticiones, aunque se vea algo mejorable.
- Corregir bugs encontrados de paso. Se anotan aparte para un cambio posterior. Ejemplos ya conocidos y documentados: el error del servidor con la clave `messsage` (tres `s`) que la app muestra como `undefined`; los iconos de `index.html` y el manifest, marcados como no verificados en `overview.md`.
- Nuevas funciones: botón "Mes actual", deslizar, icono de Formación, etc. Van en otro cambio (ver preguntas abiertas).
- Cambiar el Apps Script o la hoja.
- Tests automáticos, linter o formateador nuevos.
- Modo oscuro, edición o borrado de movimientos.

## Preguntas resueltas (2026-12-22)
1. **Orden con otras peticiones:** no hay nada pendiente. El selector de mes abajo, el botón "Mes actual", el gesto con transición y el icono de Formación ya están hechos, commiteados y publicados. El refactor parte de ese estado, en la rama develop, sin commits (los hace el usuario).
2. **Prueba manual:** la hace el agente principal en el panel del navegador, como en los cambios anteriores: copias de prueba en localStorage (catálogo y registros) y un token inventado. Con token incorrecto tanto el `doGet` como el `doPost` responden `ok: false` sin escribir en la hoja (el token se valida antes de escribir), así que el POST se puede comprobar sin dejar filas. Al terminar se borran las claves de prueba. El usuario repite la prueba con su token real cuando quiera.
3. **Tests automáticos:** no se añaden.

### Texto original de las preguntas (histórico)
1. **[Bloqueante] Orden con las demás peticiones.** Hay otras peticiones pendientes que tocan `App.vue`, `RegistrosView.vue` o `MainForm.vue` (botón flotante, deslizar, selector de mes, icono de Formación). Si se hacen a la vez, el refactor se mezcla con cambios de comportamiento y la verificación deja de servir. Recomendación: hacer el refactor primero, en su propia rama, y las funciones nuevas después sobre la estructura nueva. Antes de decidir, conviene comprobar qué sigue pendiente: según `features.md`, el selector de mes ya va encima de la barra inferior, existe el botón "Mes actual" y el gesto de deslizar con transición ya está hecho.
2. **[Bloqueante para la fase de verificación] Quién hace la prueba manual y cómo.** El agente no puede usar el token real ni ver la hoja. Propuesta: el usuario comprueba en el navegador (móvil y PC). Para revisar el `POST` sin escribir nada en la hoja se usa un token incorrecto: el servidor responde `ok: false` sin guardar, y en DevTools se ve el cuerpo y la cabecera. Si el usuario prefiere probar un envío real, debe aceptar que quede una fila de prueba que borrará a mano.
3. **[No bloqueante] Tests automáticos.** No se añaden. Si se quiere red de seguridad para la lógica pura (importes, fechas, validación de respuestas), haría falta una dependencia de test (p. ej. Vitest). Dime si lo quieres.

## Viabilidad
**Viable con matices.**

Motivos:
- Un refactor sin cambio de comportamiento es viable si se verifica por fases. El código ya está bastante separado en archivos pequeños y tiene estilo homogéneo.
- No hay tests, así que la verificación es manual y depende del usuario (pregunta 2).
- Un modelo pequeño ejecutando un plan puede cometer errores sutiles en partes frágiles. El riesgo está en esas partes, no en el volumen.

Riesgos y mitigaciones:
- **Estilos `scoped`**: al mover marcado a hijos, sus reglas dejan de aplicarse. Ya hay un caso con `:deep` en `RegistrosView.vue`. Mitigación: comparar aspecto y revisar cada regla movida.
- **Referencias y exposiciones**: `App.vue` llama a `abrirAjustes()` de `MainForm` por `ref`. Si se mueve, debe mantenerse la llamada.
- **`v-show` frente a `v-if`**: se usa para no perder lo escrito en el formulario al cambiar de pantalla. Cambiarlo borraría el borrador.
- **Gesto de deslizar**: depende de `data-no-deslizar`, `dialog` y de la captura del clic (`@click.capture`). Si se extrae, la exclusión de zonas y el orden de los eventos deben mantenerse. Es la parte más frágil.
- **Estado del formulario**: si el estado se reparte entre componentes, el comportamiento tras un envío (limpiar cantidad y concepto, conservar tipo, fecha y categoría) puede cambiar sin avisar. Hay que comprobarlo.
- **Comentarios desfasados**: un comentario que no coincide con el código engaña más que no tenerlo. Cada fase revisa sus comentarios.
- **Conflictos**: si se trabaja en paralelo en las mismas piezas, habrá conflictos de fusión. Ver pregunta 1.
- **Entorno**: según `overview.md`, npm y git no estaban en el PATH de las sesiones de Claude Code (fecha 2026-12-17). Antes de empezar hay que comprobar que `npm run build` se ejecuta.
- **Rama**: la petición indica `develop`. Antes de editar hay que confirmar la rama activa, porque ha cambiado durante la conversación.

Orden sugerido, por fases verificables (cada una termina con `npm run build` y su comprobación):
- **F0. Línea base**: build correcto; lista de cadenas visibles, payloads y claves de `localStorage` anotados para comparar; capturas de cada pantalla y estado (ajustes, confirmación, tarjeta de éxito y error, registros con filtro y desglose).
- **F1. Documentar sin mover código**: cabeceras, JSDoc, comentarios en `.ts` y en `.vue`.
- **F2. Gesto y transición**: extraer el gesto de `App.vue` a una pieza propia. Comprobar a fondo en móvil y en PC.
- **F3. `MainForm.vue`**: dividir en componentes y, si ayuda, separar la lógica de envío y catálogo. Comprobar el flujo completo sin enviar (token incorrecto) y el resto de la pantalla.
- **F4. `RegistrosView.vue` y `FiltroTipos.vue`**: dividir solo si aporta claridad. Comprobar mes, año, filtro, desglose y aviso de fallo.
- **F5. Guía y knowledge**: `architecture.md` con las recetas, rutas actualizadas y `Verificado:` con la fecha. Revisar `features.md` y `contracts.md` solo si cambian (no deberían).

Criterios de aceptación comprobables:
- CA1: `npm run build` termina sin errores ni avisos de tipos.
- CA2: `package.json` sin cambios en `dependencies` ni `devDependencies`.
- CA3: Todas las cadenas de `contracts.md` aparecen literales e idénticas: `ENDPOINT`, cabecera ausente, nombres de claves de `localStorage`, valores `ENE`…`DIC` y `value` del catálogo. Comprobable con búsqueda de texto antes y después.
- CA4: Las cadenas visibles de la UI (textos de plantilla y de error) son las mismas. Comprobable comparando la lista de F0 con una nueva.
- CA5: En DevTools, las peticiones (POST y GET `first_load`, `records`) tienen la misma URL, método, cuerpo y ausencia de `Content-Type` que en la línea base.
- CA6: Con el token incorrecto, el envío muestra la tarjeta de error con el mismo texto que antes, y el formulario conserva lo escrito.
- CA7: Recorrido manual de `features.md` (pantallas, gesto, transición, confirmación, tarjetas, filtro, desglose, mes, actualizar, aviso de fallo, catálogo sin conexión) en móvil y PC, sin diferencias con las capturas de F0.
- CA8: Ningún archivo `.vue` ni `.ts` de `src/` supera unas 300 líneas, salvo que el plan justifique la excepción. Es un criterio orientativo, no un fin en sí mismo.
- CA9: Todos los archivos de `src/` tienen cabecera en español. Todas las funciones y composables exportados tienen JSDoc. Todas las `props` y `emits` están documentados.
- CA10: `architecture.md` tiene una tabla de "dónde está cada cosa" y recetas para los cambios típicos, con enlaces a los archivos, y su línea `Verificado:` está al día.
- CA11: Ningún cambio en `contracts.md` ni en `decisions.md` salvo una nota nueva si hace falta.

Decisión tomada (no es una pregunta): la guía va en `.claude/knowledge/architecture.md`, en español, que es el idioma del proyecto según `CLAUDE.md`. El `README.md` del repo sigue en inglés y no se toca salvo un enlace opcional. Si se quiere una guía aparte para personas, se pide en otro cambio.

## Zona afectada (orientativo)
- `src/App.vue`, `src/components/MainForm.vue`, `src/components/RegistrosView.vue`, `src/components/FiltroTipos.vue`
- `src/components/ListaMovimientos.vue`, `src/components/DesgloseGastos.vue`, `src/components/AvisoFallo.vue`, `src/components/AppIcon.vue`
- `src/catalogo.ts`, `src/registros.ts`, `src/categorias.ts`, `src/config.ts`, `src/icons.ts`, `src/main.ts`, `src/style.css`
- Nuevos archivos de componentes y de lógica compartida en `src/` (los nombres los decide el plan)
- `.claude/knowledge/architecture.md`; revisar `features.md` y `contracts.md` solo si cambian
- Sin cambios previstos en `vite.config.ts`, `index.html` ni `package.json`
