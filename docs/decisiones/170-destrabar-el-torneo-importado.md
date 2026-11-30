# 170 — La revisión del torneo importado dice todo lo que falta y deja destrabarlo

**Estado:** aceptada — 30 de noviembre de 2026.

## Contexto

*Importar un torneo que ya empezó* ([decisión 165](165-importar-un-torneo-en-curso.md)) lee el PDF de las zonas y deja revisarlo antes de crearlo. Al probarlo con planillas reales, la revisión se trababa por tres lados:

- **No decía todo lo que faltaba.** El pie nombraba solo lo primero («Falta elegir quién es Palacios»); resuelto eso, aparecía lo siguiente. Con 3 jugadores a confirmar y la fecha de las zonas, eran cuatro vueltas.
- **Había planillas sin salida.** Si el título no traía la categoría, el torneo quedaba con el impedimento «La planilla no dice la categoría» y la única salida era editar el PDF. Si ya existía un torneo con esa edición y categoría, la tarjeta lo decía, pero no llevaba a él.
- **Era difícil de recorrer.** Elegir quién es cada jugador era un selector sin datos para distinguir a dos parecidos, con todas las zonas apiladas, y no se veía cómo quedaban los cuadros ni hasta cuándo se jugaban.

## Opciones consideradas

Para el torneo que no se puede crear:

- **A. Elegir la categoría y el torneo del calendario, y llevar al que ya existe sin crear otro.** Si la planilla no dice la categoría (o el torneo del calendario, con ranking), la organización los elige de los de su circuito. Si ya existe un torneo con esa edición y esa categoría, la tarjeta lo dice, enlaza a su tablero y no deja crear. Elegida.
- **B. Permitir crear otra edición con otro nombre.** Si ya existe, crear «Verano 2026 (2)».
  - En contra: dos ediciones del mismo torneo del calendario, en la misma categoría y el mismo año, pisan el mismo casillero del ranking al cerrarse, y gana la última ([02-dominio.md](../02-dominio.md) §7.2). Es el error que el casillero existe para evitar, y no se ve hasta el cierre.

## Decisión

Opción A, y la revisión se ordena para recorrerla de un vistazo.

- **Todo lo que falta, junto.** Una caja «Antes de crearlo», arriba del torneo, con una línea por cosa: «Elegí la categoría», «Elegí quién es Nahuel Palacios, y 2 más», «Elegí hasta cuándo se juegan las zonas». Cada línea lleva el foco a su campo. No aparece si no falta nada ni si el torneo está apagado. El pie sigue diciendo solo lo primero.
- **Destrabar.** Sin categoría en la planilla, *Categoría* es un selector obligatorio con las del circuito; con ranking y sin torneo del calendario en la planilla, *Torneo del calendario* es otro, con «Ninguno». La API los recibe en la configuración del torneo (`categoria`, `etapa`) y solo los usa si la planilla no los dice. «Sin categoría» deja de ser un impedimento: es algo que falta elegir.
- **El torneo que ya existe.** La tarjeta dice «Ya existe Verano 2026 · Tercera», con «Abrirlo» al tablero, y el interruptor queda apagado y deshabilitado. La vista trae, por torneo detectado, los torneos que ya existen con esa edición y su categoría (`yaExisten`), así la web lo sabe también cuando la categoría se elige a mano. La API lo vuelve a controlar al confirmar: si la categoría la dice la planilla, el torneo se deja afuera sin frenar el resto, como hasta ahora; si la eligió la organización a mano, responde `409`.
- **Confirmar de a muchos, con datos.** «Son todos nuevos» marca a los que faltan elegir, y «Volver a elegir» los suelta. Cada candidato muestra su categoría, el último torneo donde tuvo una inscripción paga y sus puntos en el ranking vigente de su categoría (la misma cuenta del ranking). Se elige con las mismas tarjetas que en la revisión del ranking, hasta 3, y «O elegí otro del padrón» para el resto.
- **Cómo queda.** El panel «Cómo queda» de *Nuevo torneo*, al lado de la configuración, calculado con lo elegido; debajo de «Las zonas se juegan hasta», las fechas de las rondas y la final estimada. Una fecha que ya pasó se marca debajo del campo.
- **Lo que informa y lo que hay que hacer.** En cada zona, «Para que sepas» (totales y problemas de la zona, con lo que se guarda) y «Para cargar después» (los partidos que quedan sin resultado, con su motivo, sin jugar o no cargables).
- **Todas las zonas de un vistazo.** Una pastilla por zona («A · 6 de 6 · entra sola», «F · para revisar») que abre la zona y lleva a ella. Todas las zonas se pliegan: las que entran solas empiezan cerradas; las que hay que revisar, abiertas en la compu. En el celular todas empiezan plegadas, con su estado en el título, y un interruptor «Ver solo lo marcado» deja solo a los jugadores con un problema.

## Por qué

- **Lo que falta se dice una vez.** Una lista corta y que lleva al campo ahorra las vueltas, y el pie sigue siendo el resumen para quien ya conoce la pantalla.
- **A, porque no inventa un dato del ranking.** La categoría y el torneo del calendario ya existen en el circuito: se elige, no se crea. Y un torneo que ya existe tiene un tablero al que ir, que es lo que la organización quería abrir.
- **Los datos del candidato son los que distinguen a dos parecidos.** En un circuito de 77 jugadores, «Claudio Nahuel» y «Nahuel Palacios» se diferencian por la categoría, por dónde jugaron y por cuántos puntos tienen.
- **Se reutiliza la elección del ranking.** Es la misma decisión (¿es este jugador?) y se toma igual en las dos revisiones.

## Qué se resigna

- **Si el torneo ya existe, no se puede importar encima**, ni actualizar sus resultados desde la planilla. Hay que cargar lo que falte desde *Cargar resultado*, o borrar el torneo y volver a importar.
- **No se puede crear otra edición con otro nombre** (opción B) aunque la organización lo quiera.
- **El «último torneo» y los puntos son lo que sabe la base.** Un jugador que jugó torneos fuera de la plataforma, y sin puntos importados, aparece sin torneos y con 0.
- **El panel «Cómo queda» supone una sola categoría:** los números son los de este torneo.
- **«Son todos nuevos» no mira a quién se parece cada uno.** Quien lo toca sin leer puede duplicar a un jugador; por eso «Volver a elegir» queda a la vista mientras haya alguno marcado así.
