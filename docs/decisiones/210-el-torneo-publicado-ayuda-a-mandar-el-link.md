# 210 — El torneo publicado ayuda a mandar el link

**Estado:** aceptada — 7 de diciembre de 2026.

## Contexto

Al publicar un torneo, la pantalla mostraba el título, una frase y el link de cada categoría con «Copiar link». No decía qué venía después: que la inscripción no se cierra sola, cuántos pagos hacen falta para las zonas ni cuándo arrancan. Tampoco ayudaba con lo único que hay que hacer en ese momento, que es mandar el link al grupo de WhatsApp: había que copiarlo, ir a WhatsApp y escribir el mensaje a mano.

El grupo dibujó un rediseño en una maqueta ([Torneo publicado — mejoras](https://claude.ai/artifact/WCSXct5PNca8SeFdX9ghun)), de la que primero salió la vista previa con el logo ([decisión 205](205-la-vista-previa-del-torneo-es-el-logo.md)). La maqueta dibujaba un torneo de una sola categoría, y se puede publicar con varias.

## Opciones consideradas

**Con varias categorías:**

1. **Un solo mensaje con el link de cada una.** Una tarjeta noche con una fila por categoría, y un botón de WhatsApp que manda todo junto.
   - En contra: con muchas categorías el mensaje queda largo.
2. **Una tarjeta, un mensaje y un botón por categoría,** para mandar cada una a otro grupo.
   - En contra: con tres o más categorías la pantalla se hace muy larga, y el celular dibujado no sabe cuál mostrar.

**El mensaje y el celular:**

1. **Los dos:** el mensaje editable y un celular con el chat del grupo que muestra cómo llega.
   - En contra: es la parte más cara, y en el celular el dibujo no entra.
2. **Solo el mensaje editable.**
   - En contra: no se ve cómo llega la vista previa con el logo.
3. **Ninguno:** el botón manda un mensaje fijo.
   - En contra: la organización no puede cambiar el texto antes de mandarlo.

## Decisión

Un solo mensaje con todos los links, y el mensaje editable con el celular al lado, elegidos por el grupo.

- **Lo que sigue:** cuatro pasos con su dibujo. Se anotan y pagan (ahora); el día del cierre, aclarando que no se cierra sola y cuántos pagos hacen falta, 3 por zona ([decisión 025](025-no-se-cierra-sin-inscriptos-para-las-zonas.md)); el sorteo de las zonas; y el día que arrancan, con su plazo. Sin fecha, el paso queda sin día.
- **La tarjeta noche:** una fila por categoría con el link, «Copiar link» y una marca por lugar del cupo; abajo, «Mandar al grupo por WhatsApp» y la página del torneo. El botón abre `wa.me` sin número, con el texto, y WhatsApp deja elegir el grupo.
- **El mensaje** sale armado con el nombre, el precio, el cupo y el cierre, y se puede cambiar. Si se borra un link, vuelve al final y la pantalla lo avisa: sin el link no se puede anotar nadie.
- **El celular** muestra el mensaje con la vista previa del primer link, que es la que muestra WhatsApp, con el mismo título y descripción que arma la función de Cloudflare. Desde 1024 px; más chico, no entra al lado.
- **No muestra «0 de 32 pagaron»,** como la maqueta: recién publicado siempre da 0. Quedan las marcas vacías y los lugares.
- `MINIMO_POR_ZONA` pasa a `packages/shared`: lo usaban la API y dos pantallas de la web, cada una con su copia.

## Por qué

- **Es el momento en que la organización comparte el torneo,** y la pantalla ahora lo hace en un paso.
- **En un circuito, las categorías se anuncian juntas en el mismo grupo:** un mensaje con todos los links es lo que se manda hoy.
- **Ver el mensaje como llega evita mandarlo mal,** y lo que más se puede romper al editarlo, el link, se arregla solo.
- **Lo que sigue responde lo que la organización tiene que hacer después,** sin buscarlo en otra pantalla.

## Qué se resigna

- **Una pantalla más alta,** con un celular dibujado que en el celular no se ve.
- **Mandar cada categoría a un grupo distinto** pide editar el mensaje a mano.
- **El mensaje editado no se guarda:** al salir de la pantalla se pierde, y el link se sigue copiando desde el inicio.
