# 182 — Tus torneos en la app, con los sueltos

**Estado:** aceptada — 2 de diciembre de 2026. **Reemplazada en parte por la [198](198-la-inscripcion-desde-la-app.md):** "Inscribirme" inscribe desde la app y abre MercadoPago, en lugar de abrir la web.

## Contexto

La app mostraba un solo torneo a la vez: Cuándo juego lista los partidos de los torneos en juego, y Mi zona elige uno. Si la organización publicaba un torneo nuevo mientras el jugador jugaba otro, en la app no aparecía hasta que el primero terminaba, y los torneos sueltos ([decisión 089](089-torneo-suelto-ajeno-al-circuito.md)) no se veían en ningún lado. Para enterarse había que esperar el link en el grupo.

## Opciones consideradas

**Qué torneos aparecen**

1. **En los que está, en cualquier momento, y los que tienen la inscripción abierta y en los que se puede anotar.**
   - En contra: un torneo en juego en el que no está no aparece; para eso sigue la página pública.
2. **Todos los torneos publicados del circuito.**
   - En contra: con varias categorías y varios torneos, la lista se llena de lo que no es suyo, y repite la página pública de la web.

**Dónde se ven**

1. **Una franja de tarjetas en Cuándo juego**, dentro de la franja noche, con "Ver todos" para la lista entera y una pantalla por torneo.
   - En contra: suma una consulta al abrir la app.
2. **Una cuarta pestaña.**
   - En contra: el grupo pidió tres en la barra, y lo nuevo tiene que verse sin buscarlo.

## Decisión

La opción 1 en las dos. Lo eligió el grupo.

- **`GET /api/jugador/:slug/torneos`** devuelve los torneos de la organización en los que el jugador tiene una inscripción que cuenta (pagada, reservando, en la lista de espera, solicitada o aprobada), y los publicados en los que se puede anotar: los sueltos, y los del circuito de su categoría. Una vez cerrada la inscripción, solo quedan los que pagó. Los terminados, los últimos 10.
- **Cada torneo dice su momento** (inscripción abierta, por sortear, en juego con zonas o cuadros, terminado), su inscripción, el cupo ocupado y el link de su página. "Nuevo" es un torneo con la inscripción abierta, sin anotarse, creado hace menos de una semana: el torneo no guarda cuándo se publicó.
- **En la app:** la franja de Cuándo juego tiene una tarjeta por torneo que se desliza de costado. *Tus torneos* los agrupa por momento, con un filtro Todos / Del circuito / Sueltos; los sueltos llevan una etiqueta punteada y los del circuito una llena. Cada torneo abre su pantalla, con el cupo como marcas, las fechas, cómo se juega y lo que se puede hacer: "Inscribirme por $ …" abre la web ([decisiones 130 y 132](130-el-link-del-torneo-abre-la-web.md)), y en juego, "Ver mi zona" o "Ver los cuadros".

- **Mi zona elige el torneo.** `GET /zona` acepta `?torneoId=` y devuelve, además de la zona, los torneos en los que tiene una: con más de uno, Mi zona los ofrece arriba. Sin `torneoId` sigue abriendo en el que se está jugando.

## Por qué

- **El torneo que se acaba de publicar se ve al abrir la app**, aunque se esté jugando otro.
- **Lo que no es suyo no aparece**: un jugador de Tercera no ve la inscripción de Segunda, como pasa en la web, donde el link de otra categoría le dice que no puede anotarse.
- **La inscripción no se duplica**: sigue entera en la web, y la app lleva a ella con la sesión del navegador.

## Qué se resigna

- **No se ven los torneos en juego del circuito en los que no está**: siguen en la página pública.
- **"Nuevo" usa la fecha de creación**, no la de publicación: un borrador que se publica una semana después no sale como nuevo.
