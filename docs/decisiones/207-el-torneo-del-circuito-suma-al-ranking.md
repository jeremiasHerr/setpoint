# 207 — Con ranking, el torneo del circuito siempre suma a un torneo del calendario

**Estado:** aceptada — 6 de diciembre de 2026. **Reemplazada en parte por la [216](216-un-torneo-del-circuito-puede-no-sumar.md):** un torneo del circuito puede no sumar si se elige "Ninguno: no suma puntos", como el Master. Sigue sin venir elegido y sin publicarse sin elegir.

## Contexto

En *Nuevo torneo*, un torneo del circuito con el ranking prendido elegía su torneo del calendario en una lista que arrancaba en "No suma al ranking". Ese era el valor por defecto, así que un torneo del circuito podía publicarse sin sumar a ningún casillero sin que nadie lo eligiera. La opción además se mezclaba en la lista con Verano, Primavera y los demás, como si fuera un torneo más.

Para un torneo que no suma ya existe el suelto ([decisión 089](089-torneo-suelto-ajeno-al-circuito.md)), que la misma pantalla describe como "no suma al ranking".

## Opciones consideradas

1. **Hay que elegir uno.** La lista tiene solo los torneos del calendario y arranca con "Elegí el torneo del calendario" en gris. El borrador se guarda sin elegirlo, pero no se publica.
2. **Puede quedar vacío.** La lista también tiene solo los torneos del calendario, y vacío vale "no suma". Una vez elegido uno no se puede volver a vacío, y el campo vacío no dice qué significa.

## Decisión

La opción 1. La pidió el grupo.

- Con el ranking prendido, publicar un torneo del circuito sin torneo del calendario devuelve "Elegí a qué torneo del calendario suma" debajo del campo, como pasa con las fechas.
- Si el circuito todavía no tiene torneos del calendario, el campo dice "Todavía no cargaste ninguno" y debajo manda a *Tu circuito*, o a hacerlo suelto.
- Sin ranking no cambia nada: no hay campo y el torneo no suma.

## Por qué

Que un torneo del circuito no sume tiene que ser una elección, no lo que queda por no tocar el campo. Y el torneo que no suma ya tiene su lugar: el suelto. Exigirlo al publicar y no al guardar deja armar el borrador en cualquier orden.

## Qué se resigna

Un torneo con las categorías del circuito que no suma al ranking. El que hoy se arme así va como suelto, con sus categorías escritas en el torneo y abierto a todo el padrón. Los torneos ya publicados sin torneo del calendario no cambian.
