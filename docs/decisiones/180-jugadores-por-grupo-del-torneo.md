# 180 — Los jugadores por grupo son un parámetro del torneo, de 3 a 6

**Estado:** aceptada — 2 de diciembre de 2026. Completa la [decisión 015](015-zonas-con-menos-inscriptos.md) y la [164](164-mejores-terceros-completan-el-campeonato.md), que suponían zonas de 4 como único formato.

## Contexto

Los grupos eran siempre de 4: `JUGADORES_POR_GRUPO` era una constante de `packages/shared`, y *Nuevo torneo* la mostraba en un recuadro fijo. [02-dominio.md](../02-dominio.md) §3.1 y [07-configurabilidad.md](../07-configurabilidad.md) §2.1 ya decían que el tamaño de los grupos era un parámetro del torneo, pero no lo era. Un torneo de zonas de 3, por ejemplo un Master con pocos inscriptos, no se podía armar, y la página pública seguía diciendo «de 4».

## Opciones consideradas

1. **Un parámetro del torneo, de 3 a 6, con 4 por defecto.** Una columna nueva, `Torneo.jugadoresPorGrupo`.
   - En contra: una migración y un campo más en *Nuevo torneo*.
2. **Deducirlo de cupo ÷ grupos, sin columna.**
   - En contra: el cupo y el formato quedan atados, y bajar el cupo cambiaría el formato publicado. La página pública no sabe de cuánto son las zonas hasta que cierra la inscripción.
3. **Un selector de solo 3 o 4.**
   - En contra: cuesta casi lo mismo que la opción 1, y el primer circuito con zonas de 5 pediría otro cambio.

## Decisión

Opción 1, elegida por el grupo.

- `Torneo.jugadoresPorGrupo`, entero de 3 a 6, 4 por defecto. Se elige en *Nuevo torneo* > Formato, en lugar del recuadro fijo.
- El cupo máximo por categoría es grupos × jugadores por grupo, y el cupo por defecto se recalcula al cambiar cualquiera de los dos. Los que clasifican van de 1 a jugadores por grupo − 1, y el schema compartido lo valida.
- La cuenta de partidos, completar el Campeonato, cuántos van al consuelo y el mínimo de partidos por jugador salen del tamaño del torneo.
- Se edita con las mismas reglas que la cantidad de grupos: con la inscripción abierta se puede cambiar, y desde que se cierra no.
- El mínimo para sortear sigue en 3 por zona. Con zonas de 3 el cupo tiene que llenarse, y el formulario lo dice.
- La importación de un torneo en curso toma el tamaño de la zona más grande de la planilla.
- El sorteo y la comparación entre zonas de distinto tamaño ([decisión 018](018-comparar-zonas-de-distinto-tamano.md)) ya calculaban con los tamaños reales: no cambian.

## Por qué

- **La documentación ya lo prometía**, y un circuito con otro formato de zona no tenía cómo usarlo.
- **El formato publicado dice de cuánto son las zonas desde el principio**, sin depender del cupo ni del cierre de la inscripción.
- **Es la misma forma que `cantidadGrupos`**: una columna del torneo, con su límite en el schema compartido.

## Qué se resigna

- Una migración y un campo más en *Nuevo torneo*.
- Zonas de más de 6: el tope sale del tamaño de la tabla de la zona y de los puestos que el sistema sabe nombrar.
- La app móvil sigue igual hasta el próximo APK: no lee el campo, y no calcula nada que suponga zonas de 4.
- La matriz de la zona no está diseñada para zonas de 5 o 6 ([design.md](../design.md)).
