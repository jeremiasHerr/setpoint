# 184 — En la app, las iniciales abren el menú de la cuenta, con el teléfono

**Estado:** aceptada — 2 de diciembre de 2026. Reemplaza en parte a la [177](177-el-telefono-lo-carga-el-jugador.md): el jugador con circuito vuelve a poder cambiar su teléfono desde la app.

## Contexto

En la app, cerrar sesión y elegir si los rivales ven el teléfono estaban en *Circuitos*, que se abre tocando el nombre del circuito ([decisiones 040](040-jugador-en-varios-circuitos.md) y [128](128-aviso-del-telefono.md)). El número mismo no se veía, y la [decisión 177](177-el-telefono-lo-carga-el-jugador.md) dejaba cargarlo solo a quien todavía no tenía circuito: con circuito, si la organización tenía un número equivocado, el jugador no lo podía arreglar. La web ya abre el menú de la cuenta desde el círculo de las iniciales ([decisión 178](178-menu-de-la-cuenta-en-las-iniciales.md)).

## Opciones consideradas

1. **Un círculo con las iniciales a la derecha de la franja noche**, que abre una hoja desde abajo con el teléfono, si los rivales lo ven y "Cerrar sesión".
   - En contra: la misma acción (cerrar sesión) queda en dos lugares, la hoja y *Circuitos*, que también es la pantalla para elegir al entrar.
2. **Dejar todo en *Circuitos*** y sumar ahí el número.
   - En contra: "cambiar mi teléfono" no se busca tocando el nombre del circuito.

## Decisión

La opción 1. Lo eligió el grupo, sobre el lienzo *Setpoint app — rediseño*.

- **Las iniciales del perfil**, en un círculo `noche-2`, van a la derecha de la franja de las pestañas. Abren una hoja papel desde abajo, sobre un velo noche, con el nombre y el email, y se cierra con la X, tocando afuera o con atrás.
- **"Tu teléfono"** muestra el número de su perfil en ese circuito, en mono, con "Cambiar". Guarda con el mismo `PUT /api/auth/cuenta/telefono` de la 177, que lo deja en la cuenta y en todos sus perfiles vinculados. Para mostrarlo, la respuesta de Cuándo juego suma `miTelefono.numero`.
- **"Mostrárselo a mis rivales"** es un interruptor con la misma preferencia de la [decisión 128](128-aviso-del-telefono.md).
- **"Cambiar de circuito"**, si juega en más de uno, y **"Cerrar sesión"**. *Circuitos* queda igual, porque es también la pantalla para elegir al entrar.

## Por qué

- **El jugador es el que mejor sabe su número**: es el criterio de la 177, y vale también cuando ya está en el circuito.
- **Es el mismo gesto que en la web**: el círculo de las iniciales abre la cuenta.

## Qué se resigna

- **El número que cambia el jugador pisa el de la organización en todos sus circuitos**, como en la 177. Si se equivoca, la organización lo corrige desde el padrón.
- **"Cerrar sesión" queda en dos lugares.**
