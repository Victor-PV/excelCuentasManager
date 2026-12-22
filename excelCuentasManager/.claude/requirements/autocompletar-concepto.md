# Autocompletar el concepto

Decidido con el usuario en el chat el 2026-12-22.

## Objetivo
Escribir menos al apuntar un movimiento: al teclear el concepto en Nuevo, un desplegable ofrece conceptos ya usados y, al elegir uno, rellena también su categoría.

## Requisitos funcionales

### Lista de conceptos
- RF1: Cada dispositivo tiene su propia lista en `localStorage['api-cuentas-conceptos']`. De cada concepto se guarda el texto, su último `tipoGasto`, cuántas veces se ha usado y la fecha del último uso.
- RF2: Se actualiza cuando el movimiento queda guardado, en la hoja o en la cola sin conexión. No mientras se escribe, ni si el servidor lo rechaza. Reenviar algo de la cola no vuelve a contarlo.
- RF3: Si el concepto se dejó vacío y se usó el nombre por defecto (categoría, "Ingreso" o "Inversión"), no se apunta.
- RF4: Dos conceptos son el mismo si coinciden sin distinguir mayúsculas, tildes ni espacios sobrantes (la ñ es letra propia, como en la búsqueda). Se muestra el último texto escrito.
- RF5: Máximo 500 conceptos; al pasarse se quitan los que llevan más tiempo sin usarse.

### Relleno inicial
- RF6: La primera vez que Registros descarga bien los datos, se añaden a la lista los conceptos de ese año, sin borrar ni repetir los que ya hubiera.
- RF7: Se hace una sola vez, controlado por la marca `localStorage['api-cuentas-conceptos-rellenados']`, no por si la lista está vacía. Así funciona aunque se haya guardado un movimiento antes de entrar en Registros, y no reaparecen las sugerencias borradas.
- RF8: La marca solo se pone tras una descarga correcta. Si falla, se reintenta en la siguiente entrada a Registros.
- RF9: En enero se usan también los conceptos del año anterior, que Registros ya carga para comparar. No se hacen peticiones nuevas.
- RF10: Los conceptos iguales al nombre por defecto de su categoría no se añaden (mismo criterio que RF3).

### Desplegable
- RF11: Sale desde 2 letras, con 5 coincidencias como mucho, las más usadas primero y a igualdad la más reciente. Busca por subcadena, con la normalización de RF4.
- RF12: Se abre hacia arriba, porque debajo están la barra de cantidad y el teclado.
- RF13: Al elegir una se rellenan el concepto y la categoría. No cambian la cantidad ni la fecha, y no se envía nada.
- RF14: Cada sugerencia tiene una ✕ para quitarla de la lista.
- RF15: Se ofrecen solo conceptos del tipo elegido (Gasto, Ingreso o Inversión). Si la categoría guardada ya no está en el catálogo, se rellena solo el concepto.

## Restricciones
- No cambian el payload, los valores de `tipoGasto` y `mes`, el Apps Script ni las claves de `localStorage` que ya existen.
- Sin dependencias nuevas. Con tema claro y oscuro.
- Si `localStorage` falla o su contenido no es válido, el formulario funciona igual, sin sugerencias.
- Zonas táctiles de al menos 44 px de alto. Usable con teclado y lector de pantalla.

## Fuera de alcance
- Sincronizar la lista entre dispositivos.
- Rellenar el importe.
- La sección de gastos frecuentes ([gastos-frecuentes.md](gastos-frecuentes.md)).
