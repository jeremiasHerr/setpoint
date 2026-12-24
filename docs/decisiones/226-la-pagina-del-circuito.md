# 226 — Cada circuito tiene su página en setpoint.com.ar/su-nombre

**Estado:** aceptada — 24 de diciembre de 2026. Reemplaza en parte a la [decisión 176](176-la-direccion-publica-es-la-de-los-links.md): la dirección corta ahora existe.

## Contexto

Todo lo público del circuito se comparte por separado: el link de un torneo, el del ranking, el del torneo en vivo. Ninguno lleva a los demás torneos, y no hay una dirección para poner en una bio de Instagram o mandarle a alguien que pregunta «¿qué es POLENTA?». Quien llega al ranking no se entera de que hay una inscripción abierta en otra categoría.

La [decisión 158](158-banda-del-circuito.md) dejó la banda de las páginas públicas sin pestañas «hasta que exista la página de torneos», y la 176 dejó la ruta corta para más adelante.

## Opciones consideradas

1. **`setpoint.com.ar/c/<circuito>`**, junto a las demás páginas públicas.
   - En contra: la `c` no significa nada para quien la lee, y es la dirección que se dice en voz alta.
2. **`setpoint.com.ar/<circuito>`.**
   - En contra: comparte lugar con las pantallas de la web. Hay que reservar esos nombres y acordarse de sumar cada pantalla nueva.
3. **Que la dirección corta lleve al ranking**, sin una página nueva.
   - En contra: un circuito sin ranking no tiene a dónde ir, y sigue sin verse qué torneo está abierto.

## Decisión

Opción 2, elegida por el grupo. La página se abre sin cuenta y muestra, en este orden y solo si hay:

- **Inscripción abierta:** cada torneo con su cierre, los lugares que quedan y el importe. Primero los que tienen lugar.
- **Se está jugando:** cada torneo con su momento (por sortear, en las zonas o en los cuadros) y los partidos jugados sobre el total. Abre el torneo en vivo.
- **Ranking:** los tres primeros de cada categoría.
- **Campeones:** un tablero con el campeón de cada torneo terminado, del último al primero, y el del cuadro consuelo. Un torneo pasa acá con las finales jugadas, aunque falte cerrarlo ([decisión 222](222-el-torneo-terminado-muestra-quien-gano.md)).
- **El contacto de la organización**, el mismo que ya se ve en el link de cada torneo ([decisión 091](091-contactos-de-la-organizacion.md)).

Sale todo de `GET /api/publico/:slug`. De los jugadores va solo el nombre.

**Los nombres reservados** están en `SLUGS_RESERVADOS` (`apps/api/src/lib/slug.ts`): las pantallas de la web y algunos que se pueden sumar, como `ayuda` o `precios`. Un circuito que se llame «Inicio» queda en `inicio-2`. Un test lee las rutas de `App.tsx` y falla si falta alguna.

**Cómo se llega:** el nombre del circuito en la banda de las páginas públicas lleva a su página, salvo durante la inscripción y el pago, donde sería una salida a mitad de camino. El ranking, sin sesión, vuelve a ella. Quien administra la tiene debajo del nombre en el inicio, con un ícono para copiar el link, y en *Tu circuito*.

## Por qué

- **Es la dirección que la gente prueba.** El registro llegó a prometerla antes de que existiera.
- **Un solo link para la bio y para el grupo,** que no cambia de un torneo a otro.
- **El tablero de campeones es lo que hay en la pared de un club,** y hasta ahora un torneo terminado solo se encontraba con su link.
- **Los nombres se pueden reservar ahora sin sacarle nada a nadie:** en la versión publicada ningún circuito usa uno de una pantalla.

## Qué se resigna

- **La vista previa en WhatsApp es la genérica de Setpoint.** Armarla con el nombre del circuito, como la del torneo ([decisión 144](144-vista-previa-del-link-del-torneo.md)), pide una función de Cloudflare en `/:slug`, que correría también en cada pantalla de una sola palabra.
- **El contacto de la organización queda en una dirección más fácil de encontrar.** Es el que ella eligió publicar, y lo dice *Tu circuito*.
- **Cada pantalla nueva de una sola palabra** tiene que estar libre: si un circuito ya se llama así, hay que buscarle otro nombre a la pantalla.
- **El slug no se edita.** Un circuito que cambia de nombre conserva la dirección con la que se registró.
