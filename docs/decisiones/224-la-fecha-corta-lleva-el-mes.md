# 224 — La fecha corta lleva el mes

**Estado:** aceptada — 24 de diciembre de 2026.

## Contexto

La fecha corta era el día de la semana y el número: `sáb 14`. Alcanza para un partido de esta semana, pero un torneo dura más de un mes y las fechas viejas quedan a la vista. En *Necesita tu atención* se leía «la inscripción tenía que cerrar el dom 29» el 24 de diciembre, y en una zona, «mar 1 · falta el resultado», sin forma de saber de qué mes. La fecha larga tenía el mismo problema: `design.md` pedía `domingo 22 de septiembre` y varias pantallas decían «viernes 13».

## Opciones consideradas

1. **Siempre con el mes:** `sáb 14 nov`.
   - En contra: cuatro caracteres más en cada fecha, también cuando el mes es obvio.
2. **El mes solo si no es el mes en curso.**
   - En contra: la misma lista mezcla dos formatos, y una captura mandada al grupo pierde la referencia al mes siguiente.
3. **Fecha relativa:** «hace 25 días», «en 3 días».
   - En contra: no sirve para coordinar un partido, que necesita el día.

## Decisión

La opción 1, en la web, la app, los avisos y los emails.

- **Corta:** `sáb 14 nov`, y con hora `sáb 14 nov · 10:00`.
- **Larga, en una oración:** `sábado 14 de noviembre`.
- **Sin el mes quedan dos lugares:** la tira de *Esta semana* del inicio, que son siete días seguidos y dice arriba de cuándo a cuándo, y las celdas de la zona en la app, donde no entra.

## Por qué

- **Se entiende sola,** en una pantalla vieja, en una captura y en un aviso del celular leído dos días después.
- **Un solo formato:** nadie tiene que pensar por qué una fecha tiene mes y la de al lado no.

## Qué se resigna

- **Lugar:** en las columnas angostas la fecha puede ocupar dos renglones.
- **La app** muestra las fechas nuevas recién con el próximo APK.
