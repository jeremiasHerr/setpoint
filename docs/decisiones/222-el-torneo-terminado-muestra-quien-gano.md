# 222 — El torneo terminado muestra quién ganó, cómo quedó el ranking y todos los partidos

**Estado:** aceptada — 24 de diciembre de 2026. Reemplaza en parte a la [decisión 069](069-torneo-en-vivo-en-una-pagina.md): con el torneo terminado no hay pestaña Calendario. Completa la [decisión 161](161-lo-proximo-y-cuadros-a-lo-ancho-en-vivo.md), que dejaba para otro cambio mostrar a los campeones.

## Contexto

La página en vivo (`/c/:slug/torneos/:id/en-vivo`) es el link que queda en el grupo. Al cerrarse el torneo mostraba lo mismo que el día anterior, menos «Lo próximo», que desaparece cuando no queda nada por jugar:

- **No decía quién ganó.** Había que buscar la final en el cuadro y leer cuál de las dos filas estaba resaltada. Tampoco decía que el torneo había terminado: la API no lo mandaba.
- **El ranking quedaba lejos.** El único link era «Ranking», chico, en la banda de arriba, y abría la primera categoría con jugadores, que puede no ser la del torneo. Nada decía qué había cambiado con ese torneo.
- **El historial estaba incompleto.** Calendario lista solo los partidos con fecha anotada. Un partido al que nadie le anotó la fecha no aparecía, aunque tuviera resultado.

## Opciones consideradas

1. **El marcador de la final.** Una tarjeta noche con el campeón, el finalista y los sets de la final; al lado, el ranking de la categoría; debajo, los cuadros y las zonas.
   - En contra: pone el ranking y los partidos en la misma página, y la API tiene que mandar más datos.
2. **El camino del campeón.** Un podio y, debajo, los partidos de un jugador, uno a uno, que se pueden cambiar por los de otro.
   - En contra: no hay un lugar con todos los partidos del torneo, y el ranking queda abajo de todo.
3. **La planilla final.** Una fila por jugador, con hasta dónde llegó, sus puntos y sus partidos al abrirla.
   - En contra: el campeón es una fila más, y en un torneo sin ranking la tabla pierde la mitad de las columnas.

Sobre los partidos, la primera versión de la 1 los listaba en texto, por ronda. Se cambió por los cuadros dibujados: con dos cuadros eran 30 renglones seguidos.

## Decisión

Opción 1. La página pasa sola a esta vista cuando están jugadas las finales de todos los cuadros. La dirección no cambia.

- **El marcador**, en la única tarjeta noche de la página: el campeón, el finalista, los games de cada set con los ganados en lima, y dónde y cuándo se jugó la final. Al pie, los semifinalistas y, si hay cuadro consuelo, su campeón. Una final por W.O. o por abandono lo dice en lugar de los sets.
- **El ranking de la categoría**, al lado: los 5 primeros en la compu y los 3 primeros en el celular, y el botón «Ver el ranking completo», que abre esa categoría. El link de la banda también la abre.
- **Un buscador en la primera línea de esa tabla.** Al elegir a alguien, la tarjeta muestra su puesto, hasta dónde llegó y sus partidos en este torneo, y su recorrido se marca en el cuadro y en su zona. Busca como los demás ([decisión 168](168-los-buscadores-toleran-errores.md)).
- **Debajo, Cuadros y Zonas.** Los cuadros completos, uno debajo del otro, con los sets y el día de cada partido, también los de 4 rondas o más. Las zonas, con su tabla y todos sus partidos, tengan fecha o no. En el celular sigue siendo una ronda a la vez ([decisión 038](038-cuadros-en-el-celular.md)), y también una zona a la vez.

La tarjeta del ranking depende del torneo, no de si tiene cuadro consuelo:

| Caso | Qué muestra |
|---|---|
| Sumó puntos y es el último que se cerró en su categoría | El ranking, con una flecha que dice cuántos puestos subió o bajó cada uno |
| Sumó puntos, pero después se cerró otro | El ranking de hoy, sin flechas, y una nota que lo aclara |
| Es del circuito y no suma, como el Master ([decisión 216](216-un-torneo-del-circuito-puede-no-sumar.md)) | El ranking, sin flechas, y «no suma puntos: el ranking quedó como estaba» |
| Finales jugadas, sin cerrar | El campeón igual. El ranking, sin flechas, y un aviso de que los puntos se suman al cerrar |
| Torneo suelto, o circuito sin ranking | «Cómo le fue a cada uno», con el buscador y, en la compu, la lista de los que jugaron |

**En la API**, `GET /api/publico/:slug/torneos/:id/en-vivo` suma la categoría y, con las finales jugadas, cuándo se cerró y el ranking con el puesto de antes y el de después. Sale de la misma cuenta que usa el cierre (`rankingConElCierre`), sin guardar nada nuevo. Con el torneo cerrado, la página deja de volver a pedir los datos cada minuto.

## Por qué

- **La primera pregunta es quién ganó.** Es lo que se busca al abrir el link después de la final, y ahora se lee sin buscar.
- **El ranking con flechas muestra para qué sirvió el torneo.** Es lo que cada jugador mira después de la final, y la cuenta ya existía: hasta ahora solo la veía la organización, al cerrar.
- **Los cuadros ya son el historial.** Están todos los partidos, en el orden en que se cruzaron, y el circuito sabe leerlos. Con los de zona al lado de su tabla no falta ninguno.
- **El campeón no espera al cierre.** Cerrar es un paso que hace la organización, y entre la final y ese paso pueden pasar días.
- **Las flechas, solo en el último torneo cerrado.** En uno viejo, el ranking de hoy ya cambió por otros torneos: una flecha al lado de esos puestos atribuiría el cambio al torneo equivocado.
- **Dejar de pedir los datos** evita que una pestaña olvidada tenga la base prendida ([decisión 163](163-el-vencimiento-corre-cuando-vence-una-reserva.md)).

## Qué se resigna

- **Los partidos día por día.** Con el torneo terminado no hay Calendario: para saber qué se jugó un sábado hay que recorrer los cuadros. Un link a `?ver=calendario` abre los cuadros.
- **El ranking de ese momento en un torneo viejo.** Se ve el de hoy, no cómo quedó aquel día.
- **Una respuesta más pesada,** con el ranking de la categoría, y más consultas a la base cuando el torneo terminó.
- **Dos formas de la misma página,** en juego y terminada, para mantener.
- **Ver al instante una corrección hecha después del cierre** ([decisión 055](055-correccion-despues-del-cierre.md)): hay que recargar la página.
