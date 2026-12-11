# 217 — La zona dice la ronda y no adelanta quién queda afuera

**Estado:** aceptada — 11 de diciembre de 2026. Cambia el texto de la zona que definió la [decisión 179](179-los-mejores-se-llenan-con-los-resultados.md); cuándo una zona empieza a decir quién clasifica no cambia.

## Contexto

En un torneo real sin cuadro consuelo, con zonas de 3, un clasificado por zona y el mejor segundo, la página en vivo decía de la zona B, con 1 de 3 partidos jugados: «Cobo está clasificando a Campeonato. Jacinto, por ahora, como el mejor segundo. Pizzolato queda afuera.» Había dos problemas:

- **«Campeonato» no dice nada sin cuadro consuelo.** Es el único cuadro, y lo que quiere saber quien mira es a qué ronda pasa: con 3 zonas y el mejor segundo, a semis. La bajada de la pestaña («…van a Campeonato») y la tabla de mejores («el primero va a Campeonato») decían lo mismo.
- **«Queda afuera» no era cierto.** A Pizzolato le faltaba un partido y todavía podía ganar la zona: si le gana a Jacinto y Jacinto a Cobo, quedan los tres con un partido ganado. Los que clasificaban iban en provisorio («está clasificando», «por ahora»), y él, en definitivo, en una página que se comparte en el grupo del circuito.

## Opciones consideradas

Sobre quien hoy no clasifica:

1. **Nombrarlo siempre, en provisorio: «Pizzolato, por ahora, afuera».**
   - En contra: sigue anunciando en la página pública que alguien queda afuera después de un solo partido, y el punto gris de la tabla ya lo muestra.
2. **Decir «queda afuera» solo cuando ningún resultado que falta lo puede meter.**
   - En contra: con la cascada de sets y games y los mejores del puesto siguiente entre zonas, hay que probar todas las combinaciones de lo que falta, en la API. Es mucho cálculo para una frase.
3. **Nombrarlo solo cuando es seguro: con su zona terminada y, si todavía puede entrar como uno de los mejores del puesto siguiente, con todas terminadas.** La elegida.

Sobre a dónde pasa el que clasifica, con cuadro consuelo: nombrar el cuadro y la ronda («a octavos de Campeonato») alargaba la frase de todas las zonas, y con dos cuadros lo que importa es a cuál de los dos va cada uno.

## Decisión

Opción 3, y la ronda solo sin cuadro consuelo.

- **A dónde pasa:** sin cuadro consuelo, la primera ronda del cuadro: «a semis», «a cuartos», «a octavos», «a la final»; más atrás de octavos, «al cuadro». Con cuadro consuelo sigue «a Campeonato». La ronda sale de los que clasifican por su puesto en la zona: los mejores del puesto siguiente llenan los byes y no agregan una ronda ([decisión 164](164-mejores-terceros-completan-el-campeonato.md)). Lo calcula la web, con `alPrincipal`, sin cambiar la API.
- **Mientras la zona se juega**, la frase nombra solo a los que están clasificando: «Cobo está clasificando a semis. Jacinto, por ahora, como el mejor segundo.»
- **Con la zona terminada**, los que clasifican por su puesto pasan: «Cobo pasa a semis.» Los que no clasifican se nombran si su destino ya no cambia: «Pizzolato queda afuera.», o con cuadro consuelo, «Vera y Peralta van a la Complementaria.» El del puesto siguiente que hoy no entra todavía tiene chance mientras falten otras zonas, y lo dice: «Jacinto todavía puede entrar como el mejor segundo.»
- **Con todas las zonas terminadas**, el que entra como mejor deja el «por ahora»: «Jacinto también, como el mejor segundo.»
- **Una zona terminó** cuando cada partido tiene resultado o se canceló (`zonaTerminada`, en `packages/shared`, junto a `zonaConResultados`).
- Vale para la página en vivo y para el tablero de la organización, que usan la misma frase. Cambian también la bajada de la pestaña Zonas («El primero de cada zona y el mejor segundo van a semis») y el encabezado de la tabla de mejores.

## Por qué

- **La página dice lo que se sabe.** Lo provisorio va en provisorio, y lo que todavía puede cambiar no se anuncia como hecho, sobre todo cuando es que alguien queda afuera.
- **La tabla ya muestra el corte.** El punto y la negrita dicen quién está arriba de la línea; la frase no tiene que repetir quién está abajo mientras se juega.
- **Sin cuadro consuelo, la ronda es lo que se busca**: es el partido que viene. Con cuadro consuelo, el nombre del cuadro sigue siendo lo que distingue.
- **No hace falta la API**: la cantidad de zonas, sus tamaños y el estado de cada partido ya llegan a la web.

## Qué se resigna

- **Mientras la zona se juega, la frase no dice quién va al cuadro consuelo**, aunque eso no sea una mala noticia. Se aplica la misma regla en los dos casos.
- **«Queda afuera» puede tardar más de lo necesario**: alguien que ya no puede clasificar con dos partidos por jugar recién se nombra cuando termina la zona.
- **Con byes, «a cuartos» vale también para el que pasa directo a semis.** Quién tiene el bye se sabe recién al armar el cuadro.
- **La vista previa de Cargar resultado sigue diciendo «por ahora clasifica a Campeonato»** y «queda afuera de los cuadros»: la simulación de la API no trae las demás zonas para calcular la ronda. La app tampoco cambia: «Clasificaste a Campeonato» es de Mi zona con las zonas cerradas.
