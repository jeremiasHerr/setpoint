# 193 — El inicio como una línea de etapas, con el panel del circuito

**Estado:** aceptada — 3 de diciembre de 2026. Reemplaza en parte a la [decisión 094](094-inicio-en-columnas.md) (los torneos en cuatro columnas) y a la [decisión 123](123-inicio-en-noche-y-rotulos-sin-mono.md) (las columnas en noche).

## Contexto

El inicio del organizador mostraba los torneos en cuatro columnas: En preparación, Inscripción, En juego y Terminados. Al recorrerlo, el grupo lo encontró pobre y poco llamativo:

- **Las tarjetas eran todas iguales.** Un torneo con la inscripción abierta y uno en los cuartos de final tenían la misma tarjeta, con una barra y dos botones. Para saber en qué estaba cada uno había que leerla.
- **"En juego" juntaba dos momentos distintos**: las zonas y los cuadros. Son las etapas que más duran y las que más se consultan.
- **El resto de la pantalla no decía nada del circuito.** Qué se juega esta semana, cuántos jugadores todavía no ven sus partidos o quién va primero en el ranking estaba en otras pantallas.

Se compararon tres direcciones en una hoja ([primera hoja](https://claude.ai/artifact/9eKgX2vH4Gm1Ld3bWJc45M)) y se desarrolló la elegida en otra ([segunda hoja](https://claude.ai/artifact/UzcxnsGTtLa3pFTnepvGwE)).

## Opciones consideradas

1. **A: una línea de etapas.** Una fila por torneo, con las cinco etapas (Inscripción, Sorteo, Zonas, Cuadros y Cierre) como columnas. Lo hecho queda como un punto con su cifra, y en la etapa actual se dibuja lo que está pasando: el cupo, las zonas o los dos cuadros por ronda. Es la forma de los seguimientos de envío y de los tableros de despliegue.
   - En contra: la línea no entra en el celular, y ahí cada torneo pasa a ser una tarjeta.
2. **B: un tablero de partidos.** Los partidos de todos los torneos en juego como protagonistas, agrupados por lo que hay que hacer con ellos, con los torneos en una lista angosta al costado.
   - En contra: un circuito con la inscripción abierta y nada en juego ve una pantalla vacía, y los torneos pasan a segundo plano.
3. **C: el calendario del circuito.** Una línea de tiempo de la temporada, con cada torneo como una barra desde la inscripción hasta el cierre.
   - En contra: dice cuándo pasa cada cosa, pero no qué falta hacer, y con dos categorías en paralelo las barras se pisan.

Para las etiquetas de etapa se compararon tres paletas:

1. **Un color por etapa, con los tokens de hoy.** Las etapas usan, en orden, punteado amarillo, lima, amarillo claro, azul, noche y gris.
2. **Por familia, como las columnas de la 123.** Cuatro colores, con el sorteo pegado a la inscripción y las zonas pegadas a los cuadros.
3. **Un color nuevo para los cuadros**, el polvo de ladrillo.

## Decisión

**La A, con la paleta 1.**

**El encabezado.**
- El nombre del circuito.
- **Por jugar** y **Vencidos**, los de todos los torneos en juego.
- El botón principal **Nuevo torneo**.

**La línea de etapas.**
- **Una fila por categoría publicada**, ordenadas de la etapa más avanzada a la menos avanzada.
- Las cinco estaciones van en una cabecera, con el cuadrado del color de cada etapa, que es también la leyenda.
- Cada fila lleva:
  - la etiqueta de su etapa y su torneo del calendario;
  - las estaciones ya pasadas, como un punto noche con su cifra ("28 pagaron", "sorteado", "42 / 42 jugados");
  - la etapa actual, con un anillo de su color y una miniatura que ocupa desde ahí hasta el final. En la inscripción y el sorteo, el cupo. En las zonas, una barra de marcas por zona. En los cuadros, un carril por cuadro con un grupo de marcas por ronda;
  - a la derecha, la acción del momento si la hay: "Copiar el link", "Sortear las zonas", "Cerrar las zonas" o "Cerrar el torneo". Un chevrón hace de link de la fila.
- El engranaje ([decisión 101](101-engranaje-para-editar.md)) y el tachito ([decisión 189](189-borrar-un-torneo-sin-pagos.md)) siguen en las filas donde se puede editar o borrar.

**El pie de la línea.**
- Los borradores, con la etiqueta "a medio armar" y "Seguir editando".
- "Armar el próximo torneo".
- "Importar un torneo que ya empezó" ([decisión 169](169-entrada-para-importar-un-torneo-que-ya-empezo.md)).

**Los terminados.**
- Los últimos cuatro quedan en Cierre, con su campeón.
- El resto, detrás de "Ver los N anteriores", como antes.

**La etiqueta de etapa.** Es una píldora en minúscula con un círculo que se llena con la etapa: vacío y punteado a medio armar, lleno al terminar. Los colores son los de la paleta 1:

| Etapa | Etiqueta |
|---|---|
| A medio armar | Borde punteado `amarillo`, sin relleno |
| Inscripción abierta | `lona` con texto `noche-900` |
| Para sortear | `amarillo-claro` con texto `noche-900` |
| Zonas | `azul` con texto blanco |
| Cuadros | `noche` con texto blanco |
| Terminado | `linea-suave` con texto `pizarra-700` |

**El panel "El circuito"**, debajo de la línea:
- **Esta semana**: siete días desde hoy, con los partidos que tienen fecha acordada y siguen sin resultado, y con lo que vence, cierra o empieza.
- **Jugadores**: el padrón, cuántos tienen cuenta y cuántos no, los casos para revisar y los que no tienen categoría. Los casos para revisar dejan de ser una franja aparte.
- **Ranking**: el primero de cada categoría y qué casillero cambia con el torneo en juego. Solo si el circuito lleva ranking.
- **Cobros**: si MercadoPago está conectado, lo recaudado en las inscripciones abiertas y lo que falta con el cupo lleno.

**En el celular**, debajo de 1024 px, cada fila es una tarjeta con una fila de cinco puntos en lugar de la línea, y el panel queda debajo.

**Un escalón más grande que el resto.** Los rótulos van en 14 px y la cabecera de la línea en 15, en lugar de los 12,5 de design.md; los nombres de los torneos, en 18, y las marcas, en 24 de alto. Al probarlo en la compu, la cabecera y los rótulos se leían chicos: es la pantalla que se mira de un vistazo y con más cosas a la vez.

**Lo que agrega la API:**
- **El avance de cada torneo trae la situación de cada partido**, por zona y por ronda de cada cuadro, con la misma cuenta que el tablero. Hasta ahora traía solo los totales.
- **Un pedido nuevo, `GET /api/organizaciones/:slug/panel`**, junta:
  - los partidos de la semana de todos los torneos en juego;
  - los conteos del padrón;
  - el primero de cada categoría.

## Por qué

- **La etapa se ve antes de leer.** Cada torneo dice dónde está con el color de su etiqueta y con su lugar en la línea, y lo que dibuja en la etapa actual cambia con la etapa: el cupo, las zonas o los cuadros. Las cuatro columnas mostraban la misma tarjeta en todos los momentos.
- **El círculo hace que no dependa solo del color.** El lima y el amarillo claro se distinguen por el tono más que por la luz. El círculo y el texto dicen la etapa a quien no distingue los colores.
- **La paleta 1 no suma tokens.**
  - La 2 juntaba las zonas y los cuadros, que es justo lo que se quería separar.
  - La 3 sumaba un color cerca del rojo de vencido, que la [decisión 115](115-boton-principal-noche.md) ya había descartado para el botón principal.
- **La acción del momento queda a la vista.** "Cerrar las zonas" estaba dentro del tablero; ahora aparece en la fila cuando las zonas están completas.
- **El panel responde lo que obligaba a ir a otras pantallas**: qué se juega esta semana, cuántos todavía no ven sus partidos y quién va primero.
- **B y C contaban la mitad.** B escondía los torneos con la inscripción abierta, y C no decía qué hacer.

## Qué se resigna

- **Es la pantalla con más color del sistema.** Se ven cinco colores de etapa, más el ámbar y el petróleo de los cuadros y el rojo de vencido. El noche de "cuadros" es el mismo del botón principal y de "jugado" en la barra de marcas.
- **En el celular no hay línea:** cada torneo es una tarjeta, y la etapa la dicen la etiqueta y los cinco puntos.
- **Los terminados más viejos siguen detrás de un clic**, como antes, y no se ve cuándo vuelve su torneo del calendario.
- **El inicio hace un pedido más**, el del panel. Si falla, la línea se ve igual y el panel no.
