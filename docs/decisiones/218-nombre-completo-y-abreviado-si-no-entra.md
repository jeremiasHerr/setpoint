# 218 — Los jugadores van con nombre y apellido, y se abrevian solo si no entran

**Estado:** aceptada — 13 de diciembre de 2026. Cambia lo que decían del nombre las decisiones [083](083-el-bye-se-ve-en-el-cuadro.md) (el pase directo, con el apellido) y [161](161-lo-proximo-y-cuadros-a-lo-ancho-en-vivo.md) (el nombre completo, solo en los cuadros de hasta 3 rondas).

## Contexto

El grupo pidió que en los cuadros, y en toda pantalla donde aparezca un jugador, se lea «Tomas Mengon» y no «Mengon», y que un nombre largo se abrevie: «Tomas Agustin Mengon» pasa a «Tomas A. Mengon». Cada pantalla resolvía el nombre a su manera: el cuadro, las zonas y el tablero, con el apellido solo; el inicio, con «T. Mengon»; el ranking y el padrón, completo y cortado con «…».

## Opciones consideradas

1. **Medir el lugar real y usar la primera forma que entra.**
   - En contra: en la web hay que medir el texto en el navegador, y en la app, en el celular.
2. **Abreviar según la cantidad de letras**, con un límite por pantalla.
   - En contra: el lugar depende del ancho de la pantalla y no de las letras. O se abrevia un nombre que entraba, o se corta uno que no.
3. **Abreviar siempre el segundo nombre.**
   - En contra: en la compu, con lugar de sobra, se pierde el nombre completo, que es lo que se pidió.

## Decisión

Opción 1, elegida por el grupo, en la web y en la app.

- **Las formas, en orden:** «Tomas Agustin Mengon», «Tomas A. Mengon», «T. Mengon» y, si ni eso entra, «Mengon». El apellido nunca se abrevia, y las partículas no llevan inicial: «María de los Ángeles» pasa a «María Á.».
- **Dos jugadores en una línea se abrevian a la vez:** «C. Sepúlveda · J. Riquelme», nunca «Sepúlveda · Jesús Riquelme».
- **En una oración no se mide:** va el primer nombre y el apellido («Ganó Tomas Mengon», «Tomas Mengon está clasificando a semis»). Si los dos de un partido quedaran iguales, van con el nombre completo.
- **La regla vive una sola vez**, en `packages/shared/src/nombres.ts`, con sus tests. Cada cliente tiene un componente que mide: `NombreJugador.tsx`, en la web y en la app. React Native no dice cuánto mide un texto sin dibujarlo, así que la app dibuja cada forma transparente y muestra la primera que entra.
- **El nombre entero queda en el `title`** de la línea, para quien lo necesita.
- **No cambian** la ficha, los formularios y las confirmaciones («Dar de baja a…»), que muestran siempre el nombre completo; los encabezados de tres letras de la tabla cruzada de Mi zona; ni los motivos de *Resultados desde los mensajes* («No nombra a Bravo»), que hablan de lo que dice el mensaje.

En la app se ve desde el próximo APK.

## Por qué

- **El lugar cambia con la pantalla**, y medir es lo único que acierta siempre: el mismo cuadro muestra el nombre completo en la compu y «Tomas A. Mengon» en un celular.
- **Un nombre cortado con «…» no dice quién es.** Abreviado, sí.
- **Una sola regla** evita que cada pantalla vuelva a resolverlo distinto.

## Qué se resigna

- **El mismo jugador puede verse de dos formas en la misma pantalla**, según cuánto lugar tenga cada línea.
- **Las oraciones son más largas**: la frase de la zona y la del desempate ocupan más renglones en el celular.
- **Un apellido muy largo todavía se puede cortar**, como en una fila con dos apellidos largos y el marcador de tres sets a 375 px.
- **En la página en vivo, un partido con el plazo cumplido ocupa dos renglones en el celular**: el texto del plazo no dejaba lugar ni para los apellidos.
