# 223 — El ranking muestra el torneo al que todavía te podés anotar

**Estado:** aceptada — 24 de diciembre de 2026. Reemplaza en parte a la [decisión 159](159-encabezado-de-la-temporada-en-el-ranking.md): con dos torneos abiertos, ya no va siempre el que cierra primero.

## Contexto

Arriba del ranking público va el próximo torneo con la inscripción abierta. Con dos abiertos iba el que cerraba primero, sin mirar nada más. En POLENTA mostraba la Copa Confluencia, con los 24 lugares ocupados y la fecha de cierre pasada, y escondía el Verano 26/27, con 32 lugares libres. El link llevaba a un torneo en el que nadie se podía anotar.

## Opciones consideradas

1. **Primero uno con lugar;** entre esos, uno con la fecha de cierre por delante, y después el que cierra primero. Si están todos llenos, el que cierra primero, como antes.
   - En contra: la API tiene que contar los lugares ocupados de cada torneo publicado.
2. **Mostrar todos los abiertos.**
   - En contra: la pieza crece, y en el celular empuja la tabla hacia abajo, que es lo que la 159 quiso evitar.
3. **Esconder los llenos y los que ya tenían que cerrar.**
   - En contra: un torneo lleno puede tener lista de espera, y uno con la fecha pasada sigue recibiendo inscriptos hasta que la organización lo cierra ([decisión 174](174-el-link-del-torneo-con-la-fecha-de-cierre-pasada.md)). Si es el único abierto, la página lo callaría.

## Decisión

La opción 1.

- **Hay lugar** si los pagados y las reservas vigentes no llegan al cupo, con la misma cuenta que la inscripción.
- **El lugar pesa más que la fecha:** con el cierre pasado todavía se anota gente, y con el cupo lleno no.
- **El día del cierre todavía cuenta:** la fecha pasó recién al día siguiente.

## Por qué

- **La pieza está para anotarse.** Si hay un torneo que recibe gente, es ese.
- **No esconde nada:** el lleno o el demorado sigue apareciendo cuando no hay otro mejor.

## Qué se resigna

- **Con dos torneos con lugar se ve uno solo,** el que cierra primero. El otro se encuentra por su link.
