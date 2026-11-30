# 172 — En Cargar resultado, la carga se abre al lado del partido elegido, y sin partido no se abre nada

**Estado:** aceptada — 30 de noviembre de 2026. Reemplaza en parte a la [070](070-elegir-el-partido-desde-el-cuadro.md) (la carga abajo del cuadro) y a la [031](031-como-se-llega-a-cargar-resultado.md) (abrir el primero sin resultado). La ruta sigue igual.

## Contexto

Probando la versión publicada, el grupo encontró que *Cargar resultado* no aprovechaba el espacio y que para cargar había que bajar:

- Las dos tarjetas (el cuadro arriba, la carga abajo) no se alineaban. El cuadro de 16 medía 862 px y dejaba unos 330 px vacíos a la derecha, con los nombres cortados.
- El formulario quedaba unos 650 px abajo del partido: había que bajar para cargar y subir para elegir otro.
- "Tocá un partido…" y "Pegá los mensajes del grupo" estaban al final, donde nadie los ve.

El grupo propuso que la carga se abriera al lado del partido elegido y se cerrara con un clic afuera o con una ✕.

## Opciones consideradas

1. **Un panel al lado del partido elegido**, unido a su tarjeta por un trazo.
   - En contra: tapa las rondas siguientes mientras está abierto, y es lo más trabajoso de ubicar.
2. **Un panel fijo a la derecha.**
   - En contra: queda lejos del partido (unos 900 px de recorrido a 1920) y el cuadro vuelve a 190 px por tarjeta. Es la opción 2 que la [070](070-elegir-el-partido-desde-el-cuadro.md) descartó.
3. **Un modal centrado.**
   - En contra: tapa todo el cuadro, que era el porqué de la 070, y elegir otro partido son dos clics.

Para la entrada:

- **Abrir el primero sin resultado** (como hasta ahora). En contra: el panel aparece solo y tapa parte del cuadro.
- **No abrir nada.**

## Decisión

Opción 1 y no abrir nada, elegidas por el grupo.

- **Sin partido en la ruta no se abre nada**: se ve la zona o el cuadro, con los pendientes, y se elige.
- **Tocar un partido abre su carga en un panel** de 460 px, papel, con borde de 1 px `noche`, al lado de su tarjeta y unido a ella por un trazo horizontal de 1 px `noche` de 28 px: el mismo trazo de los codos del cuadro, como si la carga saliera del partido igual que la llave sale a la ronda siguiente. Sin flecha ni sombra.
- **Tocar otro partido lo mueve en un clic.** Se cierra con un clic afuera, con Escape o con la ✕; mientras se guarda no se cierra. Lo escrito sin guardar se descarta. Al cerrar, el foco vuelve a la tarjeta.
- **Va a la derecha de la tarjeta si entra; si no, a la izquierda.** El trazo sale del centro de la tarjeta. Si el panel se sale por abajo de la ventana, sube lo justo, sin meterse debajo del encabezado fijo; así "Guardar" queda a la vista sin mover la página. Si se llega con un link (el tablero, los mensajes) y la tarjeta no está a la vista, la página baja hasta ella.
- **Desde 1280 px es el panel; debajo, o si no entra de ningún lado, es un modal** con el mismo `<dialog>` de la confirmación ([096](096-confirmar-lo-que-no-se-deshace.md)); en el celular, una hoja abajo.
- **La pestaña sigue al partido abierto**: "Cargar el siguiente partido" cambia de zona o de cuadro si hace falta, y cambiar de pestaña a mano cierra la carga.
- **La pantalla usa todo el ancho**, sin el máximo de 1240 px de las otras pantallas del organizador, alineada con las migas y las pestañas del torneo. Lo pidió el grupo: 1920 es la resolución de la mayoría de las compus, y ahí el cuadro de 16 pasa de 1240 a unos 1850 px.
- **El cuadro se reparte el ancho** desde 1280 px, con nombres completos y marcador set por set ([161](161-lo-proximo-y-cuadros-a-lo-ancho-en-vivo.md)), sin pasar de 440 px por columna, para que un cuadro de una o dos rondas no estire sus tarjetas. Las zonas van en cuatro columnas, y en seis desde 1536 px: los seis partidos de una zona de 4, en una fila.
- **El link a los mensajes del grupo (F19) sube a la franja de arriba**, al lado de las pestañas.

## Por qué

- **El partido y su carga se ven juntos:** no hay que bajar ni subir.
- **Al guardar, el ganador aparece en la llave siguiente** sin cerrar nada, y se ve dónde cae.
- **Elegir otro partido es un clic**, no cerrar y volver a elegir.
- **Sin abrir nada, al entrar se ve el cuadro entero:** con un panel flotante, abrirse solo tapaba media rama apenas se entraba, y para elegir otro partido había que cerrarlo primero.

## Qué se resigna

- **El panel tapa las rondas siguientes** mientras está abierto.
- **Lo escrito sin guardar se pierde al cerrar** o al elegir otro partido.
- **Un clic más para el primer partido:** ya no se abre solo.
- **Debajo de 1280 px es un modal:** no se ve la rama mientras se carga.
- **Es la única pantalla del organizador sin el ancho máximo de 1240 px.** Las demás siguen centradas; si se ensanchan, se decide pantalla por pantalla.
