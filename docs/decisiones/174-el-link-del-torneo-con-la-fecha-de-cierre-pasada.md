# 174 — El link del torneo dice la verdad cuando la fecha de cierre ya pasó

**Estado:** aceptada — 30 de noviembre de 2026.

## Contexto

La página pública del torneo decía, en presente, "Inscripción abierta · Cierra jueves 19 de noviembre · Arranca viernes 20", estando a 30 de noviembre. La inscripción seguía abierta de verdad: la API la deja abierta hasta que la organización la cierra a mano, y se puede seguir pagando. La fecha de cierre es un dato que cargó la organización, no una regla que el sistema aplique. Lo que decía la página era falso.

## Opciones consideradas

1. **Solo cambiar los textos.** El rótulo pasa a "Cerraba" y a "Tenía que arrancar" o "Arrancó", y una nota avisa que la organización todavía no cerró.
   - En contra: alguien puede pagar un torneo que se sortea en cualquier momento.
2. **Que la inscripción se cierre sola en la fecha**, con la API rechazando reservas nuevas.
   - En contra: cambia una regla del negocio y la API, y quien quería pagar tarde queda afuera aunque la organización lo acepte.
3. **Esconder las fechas vencidas.**
   - En contra: esconde información, y el cronograma sigue mostrando las mismas fechas.

## Decisión

Opción 1, elegida por el grupo. La regla no cambia; cambian los textos:

- **Cierre:** abierta y con la fecha anterior a hoy, "Cerraba"; abierta y con la fecha de hoy o futura, "Cierra"; cerrada, "Cerró". Vale también para la tarjeta de la inscripción abierta del ranking público y para el link personal del jugador.
- **Inicio:** si ya pasó y el torneo sigue en inscripción o sorteo, "Tenía que arrancar"; si ya pasó y está en zonas o después, "Arrancó"; si no pasó, "Arranca".
- **Nota** en la columna del botón, con la inscripción abierta y la fecha de cierre pasada: "La fecha de cierre ya pasó, pero la organización todavía no cerró la inscripción: todavía te podés anotar."

## Por qué

- La fecha es un aviso, y quien cierra es la organización. El reglamento da un plazo prudencial a quien no pagó ([02-dominio.md](../02-dominio.md) §11.1): cerrar sola en la fecha le sacaría esa decisión.
- La página tiene que decir lo que pasa, sin cambiar la regla ni la API.

## Qué se resigna

- Que alguien pague un torneo que la organización sortea en cualquier momento: la nota dice que todavía se puede, no cuánto va a durar.
- Que el cronograma siga mostrando fechas que ya pasaron.
