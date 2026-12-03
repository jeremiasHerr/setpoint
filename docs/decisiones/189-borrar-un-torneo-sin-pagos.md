# 189 — Un torneo se borra desde su tarjeta mientras nadie haya pagado

**Estado:** aceptada — 3 de diciembre de 2026.

## Contexto

No había forma de borrar un torneo. Un borrador que no se iba a usar, o un torneo publicado por error o de prueba, quedaba en el inicio para siempre. El grupo pidió un tachito arriba a la derecha de cada tarjeta del inicio, al lado del engranaje ([decisión 101](101-engranaje-para-editar.md)), que pregunte antes de borrar.

Borrar un torneo arrastra en cascada sus inscripciones, pagos, partidos y lecturas. Los puntos del ranking (`MovimientoRanking.torneo`) no se borran en cascada: un torneo cerrado no se puede borrar sin decidir qué pasa con el ranking.

## Opciones consideradas

1. **Solo sin pagos ni partidos.** El tachito aparece en los borradores y en las categorías con la inscripción abierta donde nadie pagó.
   - En contra: un torneo de prueba que ya tiene un pago, aunque sea simulado, no se puede borrar.
2. **Cualquiera menos los cerrados**, con lo que se pierde dicho en el modal.
   - En contra: se pierde el registro de quién pagó, y la devolución queda sin rastro en el sistema ([decisión 075](075-la-devolucion-se-anota.md)).
3. **Todos, también los cerrados**, borrando sus puntos y recalculando el ranking.
   - En contra: un clic cambia el ranking de todo el circuito.

Y sobre qué borra el tachito: **solo la categoría de la tarjeta**, o **la convocatoria entera**, con todas sus categorías.

## Decisión

La opción 1, y el tachito borra lo que muestra la tarjeta.

- **Se puede borrar** un torneo en borrador o con la inscripción abierta que no tiene ningún pago, ninguna inscripción pagada, ningún partido y ningún punto. **Un pago pendiente también lo impide**: quien fue al checkout puede terminar de pagar, y MercadoPago avisaría de un pago de un torneo que ya no existe. La inscripción a mano no pasa por MercadoPago, pero queda pagada y con su pago aprobado.
- **Las reservas, solicitudes y la lista de espera sin pagar se borran con él**, sin avisarles. El modal dice cuántas son.
- **Con la inscripción abierta, cada categoría tiene su tarjeta** ([decisión 026](026-una-tarjeta-por-categoria-en-el-inicio.md)) y se borra sola; las demás siguen. **El borrador es una sola tarjeta** para toda la convocatoria, y se borra entero.
- **El tachito aparece solo si se puede borrar**, como el engranaje: si apareciera para decir que no, confundiría. La regla es una sola, en la API: el listado del inicio trae `sePuedeBorrar` calculado con la misma condición que el borrado.
- **La condición va en el mismo `DELETE`.** Si alguien paga entre que se abre el modal y el clic, no se borra nada y el modal lo dice.
- **Confirma con el modal de lo que no se deshace** ([decisión 096](096-confirmar-lo-que-no-se-deshace.md)): "¿Borrar Copa Confluencia 2026 · Tercera?", lo que se pierde, y "Borrar el torneo".

## Por qué

- **Nunca se pierde un pago ni un resultado.** Lo que se borra es un torneo en el que todavía no pasó nada que haya que recordar, y lo que no se deshace es poco.
- **El ranking no cambia nunca por borrar**: sin partidos no hay puntos.
- **La tarjeta es la unidad que se ve.** Borrar una categoría desde su tarjeta y que desaparezcan otras sorprendería.

## Qué se resigna

- **Un torneo con un pago no se borra**, aunque sea de prueba. Antes hay que dar de baja a quien pagó, y la inscripción dada de baja sigue teniendo su pago, así que tampoco: esos torneos quedan.
- **A quien tenía una reserva o una solicitud no le llega ningún aviso.** Si vuelve al link, encuentra que el torneo no existe.
- **Un perfil pendiente** ([decisión 054](054-perfil-pendiente.md)) creado por una reserva queda sin inscripción. No se ve en ningún lado, como los descartados.
