# 175 — La página en vivo lleva el nombre del torneo y, antes del sorteo, muestra la previa

**Estado:** aceptada — 30 de noviembre de 2026.

## Contexto

La página en vivo (`/c/:slug/torneos/:id/en-vivo`) es el link que la organización comparte en el grupo. Antes de confirmar el sorteo todavía no hay zonas, y la página mostraba una sola frase ("Las zonas se publican cuando…"): la banda sin el circuito, sin título y sin salida. Quien abría el link a la semana de publicado el torneo no veía de qué torneo se trataba.

Además, el título era "El torneo en vivo" y el nombre del torneo quedaba chico en la banda: en la página que más se comparte, lo primero que se leía no decía cuál era.

## Opciones consideradas

1. **La previa del torneo.** Una tarjeta noche con el cupo y el botón para inscribirse, "Cómo se juega" y el cronograma, que ya existen en la página del torneo.
   - En contra: repite mucho de la página del torneo.
2. **Las mismas pestañas, con las zonas dibujadas vacías** y "a sortear" en cada lugar.
   - En contra: es un componente nuevo, y unas tablas vacías pueden parecer un error.
3. **Redirigir al link del torneo** con una línea arriba que explique que las zonas todavía no están.
   - En contra: el link en vivo que se compartió abre otra página, con otra dirección.

## Decisión

Opción 1. Mientras la API contesta que las zonas no están generadas, la página en vivo muestra la previa: la banda con el circuito, "← El torneo", el nombre del torneo y la categoría con el botón de compartir, y una tarjeta noche que dice cuándo se sortean las zonas, cuántos inscriptos hay y, si la inscripción está abierta y hay lugar o lista de espera, el botón para inscribirse con el mismo texto que la página del torneo. Debajo, "Cómo se juega" y el cronograma. Sin las pestañas Zonas, Cuadros y Calendario.

Con zonas, el título de la página pasa a ser el nombre del torneo, en lugar de "El torneo en vivo".

## Por qué

- **El link que se compartió sigue siendo el mismo.** Abre en la misma dirección antes y después del sorteo; la página se vuelve a pedir cada minuto y, al confirmarse el sorteo, pasa sola a las zonas.
- **Reutiliza lo que ya está.** "Cómo se juega" y el cronograma son los de la página del torneo, y el cronograma ya marca la fase actual, así que el sorteo queda como el paso que viene.
- **El nombre es lo que se busca.** Quien abre el link quiere saber de qué torneo es antes que nada.

## Qué se resigna

- **Repetición.** Antes del sorteo, la previa y la página del torneo muestran casi lo mismo.
- **Un pedido más a la API.** Antes del sorteo, la página pide también el torneo público.
- **El título genérico.** "El torneo en vivo" ya no aparece como título; el nombre del torneo lo reemplaza.
