# 200 — El splash de la app con el logo animado

**Estado:** aceptada — 6 de diciembre de 2026. Reemplaza en parte a la [107](107-splash-en-noche.md): el splash sigue en noche y con las marcas solas, pero las marcas se mueven.

## Contexto

Al abrir la app, mientras carga las fuentes y lee la sesión guardada, queda el splash de la [107](107-splash-en-noche.md): fondo noche y las cuatro marcas del logo, quietas. En la web, el logo tiene una animación cuando se le pasa el mouse: el set point recorre las marcas, las tres primeras se levantan y toman el lima en su turno, y la última llega en el suyo. El grupo pidió que el splash de la app se moviera igual.

## Opciones consideradas

1. **Una pantalla de la app igual al splash, con el logo animado, que tapa el splash del sistema apenas carga la app.**
   - En contra: el splash del sistema se sigue viendo un instante antes, quieto, y si los dos no coinciden en el tamaño del logo se nota un salto.
2. **Un splash animado del sistema** (el ícono animado de Android 12).
   - En contra: Android solo acepta un vector animado, Expo no lo arma desde la configuración y en Android 11 o anteriores no existe.
3. **Dejar el splash quieto.**
   - En contra: es lo que se quería cambiar.

## Decisión

Opción 1.

- **`SplashAnimado`**, con vistas animadas como el resto del logo de la app, sin SVG. El logo tiene el mismo tamaño y lugar que en el splash del sistema, así el cambio no se nota.
- **Los tiempos son los de la web**: cada una de las tres primeras marcas sube 400 ms, con 200 de diferencia, y toma el lima arriba; la última espera abajo y llega entre los 600 y los 760 ms. Una vuelta dura 1,2 s, con una pausa al final.
- **Se repite hasta que la app está lista**, y entonces termina la vuelta en curso y se desvanece en 250 ms sobre la primera pantalla.
- **Con "reducir movimiento"**, el logo queda quieto, como en la 107.

## Por qué

- **Es el logo de la web en movimiento**, así la app y la web se presentan igual.
- **Una pantalla de la app** se puede animar con lo que ya se usa en el logo y en el esqueleto, sin sumar nada nativo, y funciona en cualquier versión de Android.

## Qué se resigna

- **Al abrir la app se ve al menos una vuelta entera**, aunque la app esté lista antes: hasta 1,2 s más de splash en un celular rápido.
- **El splash del sistema se sigue viendo un instante, quieto**, antes de que cargue la app.
- **Llega con el próximo APK.**
