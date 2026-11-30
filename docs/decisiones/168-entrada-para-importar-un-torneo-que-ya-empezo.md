# 168 — Entradas para importar un torneo que ya empezó

**Estado:** aceptada — 30 de noviembre de 2026.

## Contexto

*Importar planilla* sirve para dos cosas: importar el ranking y, desde la [decisión 165](165-importar-un-torneo-en-curso.md), importar un torneo que ya empezó, con el PDF de sus zonas. Pero solo se llega por *Jugadores › Importar planilla*, y todas las entradas que hay (el padrón, el inicio vacío, los primeros pasos, *Nuevo torneo* con el padrón vacío) hablan de cargar jugadores.

Quien quiere pasar a Setpoint un torneo que ya está jugando no piensa en buscarlo dentro de *Jugadores*: piensa en el torneo.

## Opciones consideradas

- **A. Al pie de la columna «En juego» del inicio y en la caja del inicio vacío.**
- **B. Un botón en el encabezado, al lado de «Nuevo torneo».**
  - En contra: compite con la acción principal, en el celular pasa el encabezado a dos renglones, y no dice que es para un torneo que ya se juega.
- **C. Solo una línea en *Nuevo torneo*.**
  - En contra: hay que entrar a crear para descubrir que se puede importar.

## Decisión

**A, más la línea de C.**

- En el inicio con torneos, la columna «En juego» suma un pie con el mismo estilo que «Armar el próximo torneo»: «Importar un torneo que ya empezó».
- En el inicio vacío, la caja de la planilla pasa a preguntar «¿Ya tenés tu ranking o un torneo en juego en una planilla?», con dos links: «Importar el ranking» y «Importar un torneo que ya empezó».
- En *Nuevo torneo*, debajo de la bajada: «¿Ya empezó? Importalo desde la planilla de zonas». Solo mientras es un torneo nuevo o un borrador; no al editar uno publicado.
- Los links van a `/padron/importar?para=torneo`. Por ahora la pantalla no lee el parámetro: lo va a usar otra mejora.
- El texto dice «ya empezó» y no «en curso», porque es como lo dice un organizador.

## Por qué

- El pie está donde va a aparecer el torneo importado, y repite un patrón que la pantalla ya tiene.
- La línea de C es barata y agarra a quien entra a crear el torneo que ya tiene en juego.

## Qué se resigna

- Con muchos torneos en juego el pie queda abajo de la columna.
- La pantalla de importar sigue diciendo «Importar planilla» y «Jugadores» en las migas, hasta la mejora que use `?para=torneo`.
