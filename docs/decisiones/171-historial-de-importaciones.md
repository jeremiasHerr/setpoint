# 171 — Las importaciones tienen historial, y deshacer avisa antes

**Estado:** aceptada — 30 de noviembre de 2026.

## Contexto

Al salir de la pantalla de importar, la única forma de volver a una importación para deshacerla era escribir la URL con `?id=`. Y al llegar, «Deshacer la importación» pedía confirmar con un texto general («se borran los torneos que creó... si nadie los tocó»), sin decir qué iba a pasar con esta importación en particular: qué torneos se borraban, cuáles quedaban y por qué. Quien lo sabía era la API, después de borrar.

Además, el final de una importación de torneos decía «Listo, el torneo quedó creado» y un link, sin contar lo que se había creado.

## Opciones consideradas

Dónde vive el historial:

- **A. Una sección «Importaciones» al final de *Jugadores*.** Elegida. Ahí vive la entrada a *Importar planilla*.
- **B. En *Tu circuito*.** En contra: ahí está la configuración del circuito, no los datos que se cargaron.
- **C. Una página propia.** En contra: una pantalla y una ruta nuevas para una lista corta.

## Decisión

Opción A, con tres cambios que van juntos:

- **El final cuenta lo que se creó.** Una tarjeta por torneo creado, con su nombre, una línea de cifras («28 inscriptos · 39 resultados · 3 partidos para jugar hasta el 14/12 · 25 jugadores nuevos»; sin partidos para jugar, esa parte no va) y dos acciones: «Abrir el tablero» y «Copiar el link del torneo en vivo». Para eso `torneosCreados` suma `inscriptos`, `conResultado`, `paraJugar`, `fechaLimite` y `jugadoresNuevos`.
- **El historial.** `GET /api/organizaciones/:slug/importaciones` devuelve las últimas 10, de la más nueva a la más vieja, con la fecha, el nombre de los archivos, lo que creó y todavía existe (jugadores, casilleros, torneos) y un estado: en revisión, aplicada, confirmada, deshecha, descartada o con error. La sección de *Jugadores* tiene una fila por importación, con «Abrir» a la pantalla de importar con esa importación. Si no hay ninguna, no aparece.
- **Deshacer avisa antes.** `GET /api/organizaciones/:slug/importaciones/:id/deshacer` es una simulación que no escribe nada y devuelve lo mismo que devolvería deshacer. El modal la pide al abrirse y dice qué se borra y qué queda, con el motivo: «Se borran: Verano 2026 · Segunda, 31 jugadores y 26 casilleros. Queda: Verano 2026 · Tercera, porque ya se cerraron las zonas». Si la simulación falla, el modal dice lo de siempre y deja deshacer igual.

## Por qué

- **Ahí está la entrada.** Quien importó una planilla fue por *Jugadores*, y es el primer lugar donde va a buscar cómo volver.
- **Una sola cuenta.** La simulación y deshacer usan el mismo cálculo de qué se borra, así que el aviso no puede decir algo distinto de lo que pasa. Un test de coherencia lo comprueba con un torneo con actividad y otro sin ella.
- **Lo que se sabe se dice antes.** Borrar datos pide saber qué datos; la API ya lo sabía.

## Qué se resigna

- **Solo las últimas 10 importaciones.** Una más vieja no tiene entrada, salvo la URL.
- **Quien llega a un torneo importado desde el Inicio no pasa por *Jugadores*.** Para eso está el link al tablero del final de la importación.
- **La simulación es de un momento.** Si alguien carga un resultado entre el aviso y el clic, deshacer borra según lo que haya en ese momento, y el resultado lo dice.
