# 181 — La app pasa a Última luz: barra flotante y franja noche

**Estado:** aceptada — 2 de diciembre de 2026. Reemplaza a la [045](045-pestanas-de-la-app.md).

## Contexto

La app seguía con el verde de Verde pelota: la [decisión 173](173-la-lona-pasa-a-lima.md) pasó la lona al lima en la web y dejó la app para el próximo APK. Las pestañas eran una fila de texto pegada abajo, con una raya verde sobre la activa ([decisión 045](045-pestanas-de-la-app.md)), y el encabezado era el logo y el nombre del circuito sobre el mismo fondo claro que el resto. Al probar el APK, el grupo pidió una barra de abajo como la de las apps que usa todos los días y que la app se viera como la web.

## Opciones consideradas

**La barra de abajo**

1. **Flotante y redondeada, con ícono y texto**, separada de los bordes y con la pestaña activa en una píldora noche.
   - En contra: tapa lo último de cada pantalla, que tiene que dejar ese espacio abajo, y los íconos hay que dibujarlos.
2. **La de la 045, a todo el ancho y solo texto**, con los colores nuevos.
   - En contra: es lo que el grupo pidió cambiar.

**El encabezado**

1. **Una franja noche con las esquinas de abajo redondeadas**, con el logo en blanco y lima, como la banda del circuito de la web ([decisión 158](158-banda-del-circuito.md)).
   - En contra: la barra del sistema queda sobre noche y sus íconos tienen que pasar a claros en esas pantallas.
2. **El encabezado claro de hoy.**
   - En contra: en la web, de quién es cada pantalla lo dice la franja noche; la app quedaría con otra pieza.

## Decisión

La opción 1 en las dos, con el diseño del lienzo *Setpoint app — rediseño*. Lo eligió el grupo.

- **La lona pasa al lima en `tokens.ts`**, con los mismos valores que la web: `lona` y `lonaBorde` en lima, `lonaFondo` en lima claro y `lonaTexto` en noche. Los puntos y textos que eran verdes pasan a noche.
- **La barra** flota a 14 px del borde de abajo y a 16 de los costados: papel, radio 999, sombra, alto 68. Cada pestaña lleva su ícono arriba del texto; la activa va en una píldora noche, con el texto blanco y el ícono en lima. Los tres íconos (calendario, zona y ranking) se dibujan con `View`, como el logo, sin sumar react-native-svg. Cada pestaña deja abajo el alto de la barra más el borde del sistema.
- **La franja noche** abre Cuándo juego, Mi zona y Ranking: llega hasta arriba de la barra del sistema, con el logo sobre noche (barras blancas y la levantada en pelota) y el nombre del circuito en blanco. Mientras se ve, los íconos del sistema van claros. Sobre claro, el logo de la app va entero en noche.

## Por qué

- **La app y la web se ven como un solo producto**: el mismo lima, la misma franja y el mismo botón noche.
- **Una barra flotante con íconos se encuentra sin leer**, y la píldora noche dice dónde estás sin usar un color de estado.
- **Sin una dependencia nueva**: los íconos son tres, y el logo ya se dibuja así.

## Qué se resigna

- **Lo último de cada pestaña necesita un margen abajo**, que tiene que sumar cualquier pantalla nueva con barra.
- **El lima sobre papel no llega al 3:1** en las marcas que se leen solas, igual que en la web ([decisión 173](173-la-lona-pasa-a-lima.md)): van con texto o borde noche.
