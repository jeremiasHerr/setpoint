# 173 — La lona pasa a lima en la web: el verde deja de existir

**Estado:** aceptada — 30 de noviembre de 2026. Reemplaza en parte a la [105](105-sistema-visual-ultima-luz.md): el lima ya no queda solo para el logo, y la lona deja de ser un verde.

## Contexto

La [decisión 105](105-sistema-visual-ultima-luz.md) partió el lima en dos: la **lona**, un verde medio (`#62BB78`) con su fondo, su borde y su texto (`#1B6236`), para lo ganado, lo que clasifica y lo que se cobra; y la **pelota**, el lima, solo para el logo. El motivo era que el lima no se lee como texto sobre blanco.

Mirando *Cargar resultado*, el grupo encontró que el verde oscuro (`lona-texto`) quedaba mal: los puntos del ganador, el punto de "Campeonato", el de "Gana Antileo" y el anillo verde del partido elegido. En la misma pantalla convivían el lima del logo, en la barra de arriba, y dos verdes más. El grupo pidió pasar a lima todos los verdes que no lo son.

## Opciones consideradas

1. **Toda la web, cambiando los cuatro tokens de la lona.**
   - En contra: las marcas lima sobre blanco (la lista de espera en *Inscripciones*, la mejor barra de la ficha) se distinguen por el color pero no llegan al 3:1 que pide WCAG para un gráfico. Deshace en parte la 105.
2. **Solo *Cargar resultado* y la tarjeta del cuadro.**
   - En contra: el sistema queda con dos verdes, y la tarjeta también la usa la página pública del torneo, así que cambia allá y no en el ranking ni en las inscripciones.

## Decisión

Opción 1, elegida por el grupo. Los tokens conservan el nombre, `lona`, porque nombran el papel (lo ganado), y cambian el valor:

| Token | Antes | Ahora | Para qué |
|---|---|---|---|
| `lona` | `#62BB78` | `#CDF546` | Marcas y rellenos, con texto noche encima; marcas sobre noche |
| `lona-borde` | `#93D2A3` | `#CDF546` | Anillo del partido elegido, junto al borde noche |
| `lona-fondo` | `#E4F8E7` | `#F0FCC8` | Celda ganada, chip "nueva", franja de la final |
| `lona-texto` | `#1B6236` | `#101A2C` | Texto y puntos de lo ganado sobre papel: van en noche, porque el lima sobre blanco no se lee |

- **El interruptor prendido es lima con la bolita noche**; apagado sigue en pizarra con la bolita blanca. El estado se lee por la bolita, que contrasta en los dos.
- **El logo sobre claro va todo en noche**, con la barra levantada en la misma tinta: en lima no se vería sobre blanco. Hoy está solo en la página 404.
- **La app no cambia** por ahora: tiene su copia de los tokens ([decisión 034](034-tokens-de-la-app.md)), y verla con los valores nuevos pide otro APK.

## Por qué

- **Un solo color de marca.** El lima del logo es el mismo de lo ganado: la barra levantada del logo y la celda ganada dicen lo mismo.
- **El verde oscuro desaparece.** Los puntos y los textos de lo ganado pasan a noche, que es la tinta del resto de la pantalla, y el color lo llevan los fondos.
- **Es un cambio en un solo lugar.** Los cuatro tokens están en `index.css`; ninguna pantalla cambia sus clases.

## Qué se resigna

- **El color como texto.** "Clasifica", "pagada" o el punto del ganador ya no son verdes: van en noche, y lo que los distingue es el fondo o la forma.
- **Contraste de las marcas sobre blanco.** El lima sobre papel da 1,25:1. Se distingue por el tono, pero no llega al 3:1 de WCAG para gráficos.
- **La web y la app no coinciden** hasta el próximo APK, que tiene que llevar los mismos valores en `apps/mobile/src/lib/tokens.ts`.
