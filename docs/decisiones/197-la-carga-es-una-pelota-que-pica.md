# 197 — La carga de la web es una pelota que pica

**Estado:** aceptada — 6 de diciembre de 2026, reemplazada por la [199](199-la-pelota-en-las-esperas-largas.md): el esqueleto vuelve a las barras y la pelota queda en las esperas largas. Reemplaza en parte a la [093](093-esqueleto-de-carga.md): en la web, las barras grises pasan a ser una pelota.

## Contexto

Desde la decisión 093, cada pantalla que espera a la API muestra un esqueleto de barras grises que laten. Saca el parpadeo, pero es la carga de cualquier aplicación: no dice nada del circuito, y en una pantalla casi vacía se ve como algo roto. Para buscar una carga propia, el grupo probó varias animaciones (una pelota picando, una raqueta, una mano que tira la pelota antes del saque) y eligió la pelota que pica, lima como la del logo, para fondo claro y para fondo noche.

## Opciones consideradas

1. **Una pelota que pica, dibujada en SVG y animada con CSS**, en lugar de las barras.
   - En contra: no anticipa la forma de lo que viene, y al llegar los datos la pantalla cambia más que con el esqueleto.
2. **La misma pelota como GIF.**
   - En contra: un GIF no se tiñe con los tokens, se ve pixelado al agrandarse, no respeta "reducir movimiento" y pesa más que unas líneas de SVG.
3. **Seguir con el esqueleto de barras.**
   - En contra: es el problema que se quería resolver.

## Decisión

Opción 1, en la web. El componente sigue siendo `Esqueleto`, con las mismas formas, así ninguna pantalla cambia.

- **El dibujo es el que eligió el grupo**, con sus colores pasados a los tokens: la pelota es `pelota` con las costuras `noche-900`. Sobre fondo claro lleva un borde `noche`, y el piso, la sombra y la onda van en noche; sobre noche (`sobre="noche"`), sin borde, con el piso `borde-noche` y la onda lima.
- **Mide 80 px en `pagina` y `lista`, y 48 en `bloque`**, centrada en el lugar de lo que carga.
- **Se mantiene lo demás de la 093:** aparece a los 200 ms, ocupa su lugar mientras tanto y dice "Cargando" al lector de pantalla.
- **Con "reducir movimiento", queda quieta** sobre el piso.
- **En la app sigue el esqueleto.** La app no tiene `react-native-svg`, y sumarlo es una dependencia nativa que pide otro APK.

## Por qué

- **La pelota es el objeto del circuito**, la misma del logo, y dice "algo está por llegar" sin texto.
- **SVG y CSS se tiñen con los tokens**, se ven nítidos a cualquier tamaño y se apagan con "reducir movimiento".
- **Mantener el nombre y las formas** deja el cambio en un solo archivo y en el CSS, sin tocar las treinta pantallas que lo usan.

## Qué se resigna

- **Sobre blanco, la pelota lleva un borde que la del logo no tiene.** Sin él, el lima sobre blanco da 1,2:1 y la pelota casi no se ve.
- **La carga ya no tiene la forma de lo que viene**, así que al llegar los datos la pantalla se reacomoda más que con las barras.
- **La web y la app cargan distinto** hasta que la pelota llegue a la app en otro APK.
