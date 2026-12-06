# 199 — La pelota que pica en las esperas largas

**Estado:** aceptada — 6 de diciembre de 2026. Reemplazada en parte por la [202](202-la-app-vuelve-al-circulo-de-android.md): la app vuelve al círculo de Android al tirar para actualizar. Reemplaza a la [197](197-la-carga-es-una-pelota-que-pica.md): el esqueleto de la [093](093-esqueleto-de-carga.md) vuelve a las barras.

## Contexto

Las esperas que no son la carga de una pantalla tenían cada una su dibujo: una barra que marcaba el tiempo mientras la IA lee una planilla, un aro que giraba mientras Mercado Pago confirma el pago, y en la app el círculo de Android al tirar para actualizar. Ninguno decía nada del circuito. El grupo probó varias animaciones (una pelota picando, una raqueta, una mano que tira la pelota antes del saque) y eligió la pelota que pica, lima como la del logo.

## Opciones consideradas

1. **La pelota en las esperas largas, y el esqueleto de barras en la carga de cada pantalla.**
   - En contra: conviven dos formas de esperar.
2. **La pelota en todas las esperas, también en lugar del esqueleto**, que es lo que hacía la 197.
   - En contra: se probó y se publicó. Una pelota sola en el medio de una pantalla vacía anticipa menos que las barras, que tienen la forma de lo que viene, y al llegar los datos la pantalla salta más.
3. **Dejar cada espera como estaba.**
   - En contra: tres dibujos distintos para lo mismo, ninguno propio.

## Decisión

Opción 1.

- **En la web**, un componente `PelotaQuePica`, en SVG y animado con CSS, con los colores en tokens. Reemplaza la barra de *Importar planilla*, debajo del texto y arriba de los segundos que van, y el aro de *Confirmando el pago*. La barra (`BarraProgreso`) se borra: era su único uso.
- **En la app**, la misma pelota hecha con vistas animadas, porque la app no tiene `react-native-svg` y sumarlo es otra dependencia nativa. Al tirar para actualizar, el círculo de Android queda transparente y fuera de la pantalla, porque el sistema no deja cambiar su dibujo, y mientras actualiza pica la pelota arriba, sobre la franja noche. Son las once pantallas que se actualizan tirando.
- **Sobre fondo claro la pelota lleva un borde noche**; sobre noche, no.
- **Con "reducir movimiento", queda quieta** sobre el piso.
- **El esqueleto de la web vuelve a las barras de la [093](093-esqueleto-de-carga.md)**, como antes de la 197.

## Por qué

- **La pelota es el objeto del circuito**, la misma del logo, y en una espera larga dice que algo sigue pasando sin prometer un avance que no se puede medir: la barra de la planilla marcaba el tiempo, no la lectura.
- **Las barras siguen donde sirven**, en la carga de cada pantalla, porque anticipan su forma.
- **En la app, dibujarla con vistas** evita una dependencia nativa, aunque igual llega con el próximo APK.

## Qué se resigna

- **En la app, mientras se tira hacia abajo no se ve nada**: la pelota aparece recién al soltar, cuando empieza a actualizar.
- **Sobre blanco, la pelota lleva un borde que la del logo no tiene.** Sin él, el lima sobre blanco da 1,2:1 y casi no se ve.
- **En la app, el cambio llega con el próximo APK.**
