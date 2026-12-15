# 220 — La barra de scroll está siempre a la vista

**Estado:** aceptada — 15 de diciembre de 2026.

## Contexto

Las pantallas que entran enteras en la ventana no tienen barra de scroll, y las demás sí. Al pasar de unas a otras, en Windows la página cambiaba 15 px de ancho y todo se corría. Para evitarlo se reservó siempre ese lugar (`scrollbar-gutter: stable`). Pero en una página corta el lugar reservado queda vacío, y no hay forma de pintarlo con lo que tiene al lado: en *Ingresar*, al lado de la pintura del club y de la franja noche, era una franja clara de arriba a abajo que parecía un error.

## Opciones consideradas

1. **La barra siempre a la vista, aunque no haya nada que bajar.** La elegida.
   - En contra: en una página corta hay una barra que no hace nada.
2. **Pintar el lugar reservado de noche en las pantallas con fondo oscuro.**
   - En contra: es un solo color para toda la altura. En *Ingresar* queda al lado del cielo, del ladrillo y de la franja, y no coincide con los tres.
3. **No reservar el lugar.**
   - En contra: vuelve el salto de ancho entre pantallas, que es por lo que se reservó.

## Decisión

Opción 1: `overflow-y: scroll` en `html`, para toda la web. En el celular y en las Mac, donde la barra va encima de la página, no cambia nada.

Con un modal abierto la página de atrás no se mueve ([decisión 096](096-confirmar-lo-que-no-se-deshace.md)) y la barra desaparece. Ahí sí se reserva su lugar, para que el fondo no se corra, y se pinta del tono que da el velo del modal sobre blanco.

## Por qué

- **Una barra de scroll se reconoce; una franja vacía, no.** El ancho que ocupa es el mismo.
- **Es una línea**, sin una regla por pantalla.

## Qué se resigna

- En las páginas cortas, una barra que no se puede mover.
