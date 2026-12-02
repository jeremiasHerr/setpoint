# 187 — Un jugador repetido se une desde el padrón con «Unir con otro jugador»

**Estado:** aceptada — 2 de diciembre de 2026.

## Contexto

En la versión publicada hay jugadores repetidos por errores de tipeo entre importaciones: el que vino del ranking tiene los puntos, y el que vino del torneo importado tiene los partidos. Son «Marcelo Luconi» y «Marcelo Lucconi», «Marcelo Tomasela» y «Marcelo Tomasella», y «Javier Villarruel» y «Javier Villarroel». La planilla del ranking y el PDF de las zonas escriben distinto el mismo apellido, y la importación los tomó por dos personas.

La [decisión 186](186-el-parecido-va-a-revision.md) hace que la importación mande a revisión a quien se parece a alguien del padrón, y ya no crea más repetidos así. Falta una forma de unir los que ya existen y los que aparezcan por carga a mano, sin tocar la base a mano.

## Opciones consideradas

1. **«Unir con otro jugador» en el menú de cada fila del padrón.** Elegida.
   - En contra: no se deshace, y la organización tiene que encontrar al repetido buscándolo.
2. **Deshacer la importación del torneo y volver a importarla** ([decisión 171](171-historial-de-importaciones.md)).
   - En contra: solo sirve si nadie tocó el torneo después. Si ya se cargaron resultados, se pierden o la importación no se deja deshacer. Y no sirve para un repetido que viene de una carga a mano.
3. **Un script único en la base publicada.**
   - En contra: se toca producción a mano, sin vista previa, y los repetidos que aparezcan después siguen sin arreglo desde la web.

## Decisión

Opción 1.

- **Entrada.** Un ítem al final del menú ⋮ de cada fila de *Jugadores*, «Unir con otro jugador». Abre el modal de lo que no se deshace ([decisión 096](096-confirmar-lo-que-no-se-deshace.md)), con un buscador que arranca con el apellido y la lista de jugadores como opciones de radio, con su categoría, sus puntos y sus partidos.
- **Sobrevive el registro desde el que se abre**, con su categoría, y el otro se borra. Quien usa el menú está mirando al jugador correcto y el modal se lo dice en el título; no hay que adivinar cuál es «el bueno» por la cantidad de datos.
- **El nombre se elige.** Una vez elegido el otro, el modal pregunta con cuál de los dos nombres queda. El error de tipeo puede estar en cualquiera de los dos.
- **Qué pasa al que queda.** En una transacción pasan las inscripciones, los partidos (como jugador A, jugador B y como ganador), los movimientos de ranking y los resultados que cargaron los jugadores desde la app. Si el otro tiene una cuenta vinculada y el que queda no, la cuenta pasa con cómo y cuándo se vinculó. El teléfono, el email, el DNI y la foto pasan solo si al que queda le faltan. Después se borra al otro, con su link personal.
- **Qué dice el modal antes de confirmar.** `GET /api/organizaciones/:slug/jugadores/:id/unir/:otroId` hace la misma cuenta que la unión, sin escribir, y el modal muestra esos números: «Pasan a Marcelo Luconi 3 partidos y 1 inscripción (Verano 2026 · Segunda) de Marcelo Lucconi». La unión es `POST .../jugadores/:id/unir`.
- **Impedimentos**, con un texto que el modal muestra tal cual y que no deja confirmar:
  - los dos tienen inscripción en el mismo torneo, porque quedarían dos inscripciones de la misma persona;
  - cada uno está vinculado a una cuenta distinta: hay que desvincular una antes;
  - alguno tiene una vinculación para revisar ([decisión 051](051-vinculacion-con-el-padron.md)): hay que resolverla antes;
  - jugaron entre ellos: unidos, sería un partido contra sí mismo;
  - es el mismo jugador.

  El otro tiene que ser del padrón de la misma organización: si no, la API responde que no lo encuentra.
- **No se recalcula nada.** El ranking y las posiciones se calculan al consultar desde los movimientos y los partidos, así que al cambiar de dueño aparecen en el que queda.

## Por qué

- **Es la única opción que sirve después de la entrega.** Los repetidos van a seguir apareciendo por cargas a mano, y la organización los arregla sola.
- **Lo que se hace es lo que se dijo.** La simulación y la unión usan la misma función, así que los números del modal no pueden diferir de lo que pasa.
- **Los impedimentos cubren lo que no se puede unir sin perder o inventar información.** Dos cuentas distintas son dos personas para la plataforma, y la identidad no es de la organización ([decisión 049](049-identidad-e-ingreso-con-codigo.md)).

## Qué se resigna

- **No se deshace.** Quien se equivoca de jugador tendría que volver a crear al borrado y no recupera lo que se movió.
- **No hay una lista de posibles repetidos.** Se encuentran buscando; la importación ya avisa de los parecidos al crearlos ([decisión 186](186-el-parecido-va-a-revision.md)).
- **Los resúmenes de las importaciones y de las lecturas de mensajes guardan ids de jugador en JSON y no se actualizan.** Son registro de lo que pasó; no se usan para calcular nada, y deshacer una importación se apoya en las relaciones, que sí pasan al que queda.
