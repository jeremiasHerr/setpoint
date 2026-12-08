# 214 — En el sorteo a mano, los que se ubican quedan fijos y el resto se sortea

**Estado:** aceptada — 7 de diciembre de 2026. Reemplaza en parte a la [decisión 020](020-carga-manual-del-sorteo.md): la posición de siembra ya no la calcula la API con el ranking.

## Contexto

El grupo quiso armar un torneo suelto de 3 zonas eligiendo a mano a los cabezas de cada zona y sorteando al resto. No había forma:

- La siembra a mano ([decisión 133](133-siembra-a-mano-sin-ranking.md)) pone a los elegidos arriba de la lista, pero «Volver a sortear» no mezcla de nuevo al resto.
- En el modo manual ([decisión 020](020-carga-manual-del-sorteo.md)) se arrastra a cada jugador a una zona y el resto hay que ubicarlo a mano también. Además, la zona se ordenaba por la siembra: quien se quería último en una zona aparecía primero si la siembra le había dado un buen número.

El puesto en la zona importa: es la posición de siembra, y con ella se resuelve el último desempate ([02-dominio.md](../02-dominio.md) §6, criterio 7, y [decisión 017](017-empates-que-el-enfrentamiento-directo-no-resuelve.md)).

## Opciones consideradas

1. **Una línea de cabezas en la siembra a mano:** lo de arriba queda fijo y lo de abajo se mezcla en cada sorteo.
   - En contra: no se elige la zona ni el puesto de cada uno, y el orden de los de abajo se pierde.
2. **Fijar a cada uno en una zona y un puesto, y sortear el resto,** sobre el modo manual.
   - En contra: el resto se reparte al azar y no con serpentina; y el puesto elegido pasa a ser la siembra, por encima del ranking.
3. **Un botón para mezclar la lista desde un jugador:** solo en la web.
   - En contra: «Volver a sortear» sigue sin mezclar, y es un paso de más que se olvida.

Se eligió la 2. Primero solo para los torneos sin ranking; el grupo pidió después que valga en cualquier torneo.

## Decisión

- **Cada zona muestra sus puestos,** y se arrastra a cada jugador a un puesto. Si el puesto tiene a alguien, cambian de lugar.
- **Lo que se ubica a mano queda fijo.** «Sortear el resto» reparte a los demás en los puestos libres, y se puede volver a tocar: los fijos no se mueven. Cuando hay sorteados, los fijos se marcan con «fijo».
- **Primero completa las zonas que no llegan al mínimo,** así ninguna queda corta aunque los fijos estén en los últimos puestos.
- **Sin ranking, el resto sale entero al azar. Con ranking, va en orden de ranking,** de a una vuelta de puestos, y cada vuelta se reparte al azar entre las zonas, como en bombos.
- **La siembra sale de los puestos, con o sin ranking:** primero los 1.º de todas las zonas, de la A en adelante; después los 2.º, y así. La API guarda el orden que llega y no lo vuelve a ordenar.
- El reparto se hace en la web, porque es un borrador hasta confirmar. La API valida lo mismo que antes. La función está en `packages/shared` para que los tests la cubran.

## Por qué

- **Es lo que pidió el grupo:** elegir a quién y dónde, incluido dejar a alguien último, y que el resto lo decida el azar.
- **El modo manual ya era el de ubicar a mano;** sumarle el sorteo del resto evita un modo nuevo.
- **Si el puesto no fuera la siembra,** el jugador volvería a aparecer donde lo pone el ranking, que es lo que se quería evitar.

## Qué se resigna

- **En el modo manual, el último desempate de la zona deja de ser el ranking:** es el puesto que eligió la organización. En los modos automático y en pantalla no cambia nada.
- **Sin ranking, el resto no sale parejo** como con serpentina: es azar puro.
- **El puesto en una zona incompleta puede quedar con un hueco** (1.º, 2.º y 4.º): al guardar, la zona se cierra en ese orden.
