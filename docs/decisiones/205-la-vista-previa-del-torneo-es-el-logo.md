# 205 — La vista previa del link del torneo es el logo

**Estado:** aceptada — 6 de diciembre de 2026. Reemplaza en parte a la [144](144-vista-previa-del-link-del-torneo.md): solo la imagen del link del torneo. La función, el título y la descripción siguen igual.

## Contexto

Al compartir el link del torneo en WhatsApp ([decisión 144](144-vista-previa-del-link-del-torneo.md)), la vista previa mostraba la franja de arriba de la pintura del club. En el chat, la pintura reducida se ve como una foto oscura de una cancha, sin nada que diga de dónde viene el link. Al rediseñar el panel que aparece al publicar un torneo, el grupo pidió que esa vista previa muestre el logo de Setpoint.

## Opciones consideradas

1. **Solo el logo, grande y centrado sobre noche.**
   - En contra: no dice nada del torneo. Igual el nombre del torneo, el precio y el cierre ya van como texto debajo de la imagen.
2. **El logo, una frase ("Anotate y pagá desde el link.") y una barra de marcas de un cupo que se empieza a llenar.**
   - En contra: en la vista previa chica, WhatsApp recorta los bordes y la barra se corta. La frase repite lo que dice la descripción.
3. **Seguir con la pintura.**
   - En contra: no se reconoce la marca a ese tamaño.

## Decisión

Opción 1, elegida por el grupo sobre dos propuestas dibujadas.

- **Una imagen nueva, `apps/web/public/vista-previa-logo.jpg`,** de 1200 × 630. Es el logo de `docs/logos/marcas-logo-sobre-negro.svg` a 880 px de ancho, centrado sobre `noche-900`.
- **Solo la usa el link del torneo,** en `functions/inscripcion/[org]/[torneo].ts`. La vista previa genérica del `index.html` (la landing y el resto de las páginas) sigue con la pintura, `vista-previa.jpg`, que arma `docs/pintura/derivados.js`.
- **La fuente es `docs/logos/vista-previa-logo.html`.** El logo va como SVG con el texto en trazos, así que no depende de cargar la tipografía. Se exporta desde la raíz del repo:

  ```sh
  chrome --headless=new --hide-scrollbars --force-device-scale-factor=1 --window-size=1200,630 \
    --screenshot=vista-previa-logo.png "file:///<ruta al repo>/docs/logos/vista-previa-logo.html"
  node -e "require('jimp-compact').read('vista-previa-logo.png').then(i => i.quality(88).writeAsync('apps/web/public/vista-previa-logo.jpg'))"
  ```

## Por qué

- **Se reconoce a cualquier tamaño:** cuatro barras y una palabra sobre un fondo liso se leen aunque WhatsApp muestre la vista previa chica.
- **La imagen dice de dónde viene el link, y el texto dice qué torneo es:** cada parte hace lo suyo.
- **Un archivo aparte no toca la landing,** que sigue presentándose con la pintura, ni el script de la pintura, que la volvería a pisar.

## Qué se resigna

- **La pintura deja de verse en el grupo,** que era la pieza hecha a mano del sistema visual ([decisión 105](105-sistema-visual-ultima-luz.md)).
- **Dos imágenes de vista previa en lugar de una,** cada una con su forma de generarse.
- **WhatsApp guarda la vista previa un tiempo:** los links ya compartidos pueden seguir mostrando la pintura.
