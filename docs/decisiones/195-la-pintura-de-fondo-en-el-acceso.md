# 195 — Las pantallas de acceso, con la pintura del club de fondo

**Estado:** aceptada — 4 de diciembre de 2026. Reemplaza en parte a la [148](148-pantallas-de-acceso-con-tarjeta-noche.md): el fondo deja de ser `niebla`.

## Contexto

*Ingresar*, *Registrar la organización*, *Recuperar la contraseña* y *Elegí una contraseña nueva* llevan la franja del organizador y el formulario en una tarjeta noche, al medio de un fondo `niebla` ([decisión 148](148-pantallas-de-acceso-con-tarjeta-noche.md)). Quien llega desde la landing pasa de la pintura del club a una página gris y vacía. El grupo pidió llevar la pintura de la landing al fondo de esas pantallas.

La pintura es cuadrada (2400 × 2400) y las pantallas no. Mostrada entera, deja franjas a los costados; agrandada para llenar el fondo, se recorta y se ve borrosa.

## Opciones consideradas

1. **Recortes a la medida de la pantalla**, sacados de la pintura en su tamaño original: en la compu, la franja de arriba a todo el ancho, en 16:10 (2400 × 1500); en el celular, la mitad derecha de punta a punta, en 1:2 (1188 × 2400).
   - En contra: dos imágenes más que mantener, y en la compu queda afuera lo de abajo de la pintura (la raqueta, el termo y el mate).
2. **La pintura entera al centro, con la misma difuminada detrás** para llenar los costados.
   - En contra: se veía como un recurso para tapar, y la pintura quedaba chica.
3. **Repintarla más ancha**, cambiando el tamaño del lienzo del código.
   - En contra: la escena está armada para un cuadrado; al estirar el lienzo, la cancha quedó corrida a la izquierda y la mitad derecha vacía.

## Decisión

La opción 1. La eligió el grupo, sobre el lienzo *Ingresar — con la pintura de fondo*.

- **`PantallaAcceso`** pone la pintura detrás del formulario, debajo de la franja: `cancha-noche-ancha.jpg` en la compu y `cancha-noche-acceso-celu.jpg` debajo de 640 px. Las cuatro pantallas la usan.
- **Las imágenes quedan junto a las de la landing**, en `apps/web/public/pinturas/`, y `docs/pintura/derivados.js` las vuelve a sacar de la pintura exportada, como las demás.
- **La tarjeta noche suma un borde `borde-noche` y una sombra** para despegarse de la pintura. Las tarjetas en papel del registro ("Lo que sigue") quedan como estaban.
- **Sin velo oscuro encima**, como en la landing ([decisión 145](145-la-pintura-se-despega-de-la-pagina.md)).

## Por qué

- **De la landing al formulario no hay corte**: la misma pintura, la misma franja y la tarjeta noche.
- **La pintura se ve nítida y sin franjas**: cada recorte tiene la proporción de la pantalla, así que llena el fondo casi sin agrandarse.

## Qué se resigna

- **En la compu no se ve lo de abajo de la pintura**, y en el celular solo la mitad derecha.
- **Dos imágenes más**, de unos 700 KB y 500 KB, que se cargan en estas pantallas.
