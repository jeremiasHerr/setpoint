# 204 — Inscribir a mano muestra la lista de jugadores al tocar el campo

**Estado:** aceptada — 6 de diciembre de 2026. Completa la [146](146-buscar-por-nombre-y-apellido.md) y la [168](168-los-buscadores-toleran-errores.md) en *Inscribir a mano*: la búsqueda sigue igual, y sin escribir se ve la lista.

## Contexto

En *Inscribir a mano* había que escribir al menos tres letras para ver a alguien, y se veían seis resultados como mucho. Quien cobró en efectivo a un jugador muchas veces no recuerda cómo se escribe su apellido, o quiere ver quiénes faltan anotarse. En un torneo suelto se anota cualquiera del padrón ([decisión 089](089-torneo-suelto-ajeno-al-circuito.md)), y sin un filtro no había forma de acotar a los de una categoría.

## Opciones consideradas

1. **Una lista desplegable pegada al campo**, que se abre al tocarlo y tapa el resto del panel mientras está abierta.
   - En contra: en una pantalla baja, la lista puede quedar cerca del borde de abajo.
2. **Una ventana en el medio de la pantalla**, sobre el fondo oscurecido, con su propio buscador.
   - En contra: aleja la lista del campo y obliga a cerrarla para seguir con el pago; el modal de la [096](096-confirmar-lo-que-no-se-deshace.md) es para confirmar lo que no se deshace, no para elegir.
3. **Dejarlo como estaba**, solo con la búsqueda.
   - En contra: es lo que se pidió cambiar.

## Decisión

Opción 1, la que eligió el grupo al ver la maqueta.

- **Al tocar el campo sin escribir**, se abre la lista entera del padrón que se puede inscribir: el de la categoría del torneo, o todo el padrón si es suelto. Va ordenada por apellido.
- **Se ven cinco jugadores**; el resto se ve con scroll dentro de la lista, que no alarga la página.
- **En un torneo suelto**, arriba de la lista hay un filtro por categoría (Todas, cada categoría del padrón y Sin categoría, si hay alguien sin), y cada fila dice la categoría del jugador. En un torneo del circuito no hay filtro: solo aparecen los de su categoría.
- **Al escribir**, la búsqueda es la de siempre ([decisión 168](168-los-buscadores-toleran-errores.md)), dentro de la misma lista y respetando el filtro.
- **Los ya inscriptos y los dados de baja** aparecen sin poder elegirse, como antes.
- **Se cierra** al elegir un jugador, con Escape o tocando en cualquier otro lado de la página. Con las flechas se recorre y con Enter se elige.
- **Sin sombra**: la lista se separa del panel con un borde noche, como dice design.md.

## Por qué

- **Elegir de una lista es más rápido** que recordar cómo se escribe un apellido, y deja ver quiénes faltan.
- **La lista queda junto al campo**, y el resto del formulario sigue a un clic.
- **No cambia la API**: el padrón ya llega entero, con la categoría de cada jugador.

## Qué se resigna

- **Mientras está abierta, la lista tapa** el medio de pago y el monto: hay que elegir o cerrarla para verlos.
- **Con un padrón muy grande**, la lista se arma entera en la página; para los circuitos de hoy, de menos de 100 jugadores, no se nota.
