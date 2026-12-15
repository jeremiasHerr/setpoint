# 219 — Las acciones que se repiten van con un ícono, y las demás siguen con su texto

**Estado:** aceptada — 15 de diciembre de 2026. Reemplaza en parte a la [decisión 084](084-ida-y-vuelta-a-la-pagina-en-vivo.md) (los dos botones del tablero eran texto), a la [101](101-engranaje-para-editar.md) («Editar el torneo» en la franja era texto) y a la [109](109-menu-del-organizador-en-el-celular.md) (el botón del celular decía "Menú" y "Cerrar"). Qué hace cada botón no cambia.

## Contexto

En la web casi todos los botones eran texto. En el celular, el encabezado tenía un botón con borde que decía "Menú"; la franja del torneo, "Editar el torneo" a todo el ancho de su renglón; y en el tablero cada fila de *Lo que falta* repetía "Escribirles" y "Más" al lado de la acción que de verdad cambia. El grupo pidió pasar a íconos el menú, editar un torneo, copiar un link y los que hicieran falta, para que la web se viera más moderna y profesional.

Los pocos íconos que había no eran siempre el mismo dibujo: la X estaba escrita en seis archivos, y el engranaje del inicio no estaba en la franja, que abre la misma página.

## Opciones consideradas

1. **Pasar a ícono todo botón que tenga un dibujo conocido.**
   - En contra: "Cerrar la inscripción", "Publicar" o "Dar de baja" no se deshacen, y un dibujo obliga a adivinar qué va a pasar. La acción principal de cada pantalla es justamente la que hay que leer.
2. **Ícono y texto en todos.**
   - En contra: no saca nada. En una fila del tablero, en el celular, los tres botones ya no entraban cómodos.
3. **Ícono solo en lo que se repite y tiene un dibujo que ya se conoce; ícono con texto en los menús y donde hay que decir qué link es; y texto en lo demás.** La elegida.

Se compararon sobre una hoja con los botones reales, y con tres dibujos posibles para cada uno de los tres que pidió el grupo.

## Decisión

Opción 3, con esta regla para saber cuál le toca a un botón nuevo:

| Va con | Cuándo | Cuáles |
|---|---|---|
| **Solo el ícono** | Se repite en la misma pantalla o en muchas, se puede deshacer o solo navega, y su dibujo es conocido | El menú del celular (tres líneas, que se vuelven una X), editar el torneo (engranaje), copiar link en el tablero y en *Torneo publicado* (eslabones), ver la página pública (la flecha que sale del cuadrado), compartir en las páginas públicas, Escribirles (globo) y Más (tres puntos) en el tablero, quitar una cancha (X) y un club (tacho), cerrar el sorteo en pantalla (X) y abrir una importación del historial (chevron) |
| **Ícono y texto** | Es una opción de un menú, o hay que decir qué link se copia | El menú de cada jugador, el de la cuenta, "Copiar link" en el inicio y los «Copiar el link de…» |
| **Solo texto** | No se deshace, es la acción principal de la pantalla, o cambia de una fila a otra | Publicar, cerrar la inscripción, dar de baja, Resolver, Anotar fecha, Cargar resultado |

- **Todo ícono sin texto dice su nombre:** en `aria-label` y en una etiqueta chica que aparece al pasar el mouse o al llegar con el teclado. No es el `title` del navegador, que tarda y no aparece con el teclado. Sobre papel la etiqueta es `noche`; sobre noche, `papel`. El menú del celular solo lleva el `aria-label`: se ve en pantallas sin mouse.
- **Copiar responde en el lugar:** los eslabones pasan a un tilde y la etiqueta dice "Copiado" dos segundos, también sin mouse, que en el celular es lo único que lo confirma.
- **El área de toque es de 44**, aunque el dibujo sea de 18 a 20. En las filas del tablero y del historial de importaciones, en la compu, baja a 36 para no agrandar la lista.
- **Un dibujo por acción, en un solo archivo** (`components/Iconos.tsx`). La X cierra o quita un renglón; el tacho borra algo que se lleva otras cosas, como un club con sus canchas. El engranaje, el tacho y las X que ya había pasan a usar el mismo botón.
- **`Boton` suma `soloIcono`**, con el nombre, y la variante **`suave`**, sin borde, para un ícono que acompaña y no tiene que competir: el engranaje, Más y los de quitar.
- **El set se dibuja a mano**, con las medidas de design.md §10, sin sumar una librería: son catorce dibujos.

Entra solo la web. La app sigue igual: cambiarla pide otro APK.

## Por qué

- **Lo que se repite deja de leerse.** En el tablero, con tres partidos vencidos, "Escribirles" y "Más" aparecían tres veces; ahora lo que se lee en cada fila es Resolver, que es lo que hay que hacer.
- **En el celular se recupera lugar:** el engranaje va en el renglón de las migas, y los botones del tablero entran en uno.
- **Lo que tiene consecuencias se sigue leyendo**, que es lo que pide design.md de los botones: el texto dice la acción completa.

## Qué se resigna

- **Un ícono se descubre menos que una palabra.** En la compu lo compensa la etiqueta; en el celular no hay mouse, así que ahí quedan con ícono solo los que tienen un dibujo muy usado.
- **«Escribirles» con un globo no dice que es por WhatsApp** hasta que se abre, debajo de la fila, el link de cada jugador. El logo de WhatsApp lo diría, pero es una marca ajena y no es del trazo del resto.
- **La web y la app quedan distintas** en los botones que comparten, hasta el próximo APK.
