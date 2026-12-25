# 227 — Quien creó el circuito suma colaboradores, que solo gestionan los torneos

**Estado:** aceptada — 24 de diciembre de 2026

## Contexto

Un circuito lo organiza un comité, y en Setpoint había una sola cuenta: la de quien lo registró. El que cargaba los resultados el domingo usaba la contraseña de otro, y con ella podía desconectar el Mercado Pago del circuito y conectar el suyo.

La base ya admitía varios administradores por organización (`AdminOrganizacion`), pero no había forma de sumarlos y todos habrían podido hacer lo mismo. El grupo puso la condición: quien se suma no puede tocar nada de Mercado Pago, solo gestiona torneos.

## Opciones consideradas

**Qué puede hacer cada uno**

1. **Dos roles fijos:** el titular, que puede todo, y el colaborador, que gestiona los torneos.
   - En contra: si un circuito quiere que alguien se ocupe solo del padrón, no puede.
2. **Permisos por persona**, con un tilde por área.
   - En contra: es una pantalla más para configurar algo que un circuito de amigos decide una vez, y hay que probar cada combinación.
3. **Todos iguales, y proteger solo Mercado Pago.**
   - En contra: un colaborador podría cambiar la tabla de puntos, deshacer una importación o borrar jugadores, que tampoco es gestionar torneos.

**Cómo entra la persona**

1. **Un link que le llega por email**, donde elige su contraseña.
   - En contra: hay que saber su email y esperar que lo abra.
2. **El titular le crea la cuenta con una contraseña provisoria.**
   - En contra: la contraseña viaja por WhatsApp, y quien la inventó la conoce.
3. **Un link para compartir por WhatsApp**, como el personal de cada jugador ([decisión 050](050-link-personal-de-inscripcion.md)).
   - En contra: entra cualquiera al que se lo reenvíen, y acá se manejan los torneos de todos.

## Decisión

Opción 1 en las dos.

| | Titular | Colaborador |
|---|---|---|
| Torneos: crearlos, publicarlos, inscripciones, sorteo, tablero, resultados, cierre | Sí | Sí |
| Mercado Pago | Sí | No |
| *Tu circuito*: categorías, calendario, puntos, clubes | Sí | No |
| *Jugadores*: altas, contactos, puntos, importación y vinculaciones | Sí | No |
| Sumar y sacar colaboradores | Sí | No |

- **El titular es quien registró el circuito.** Hay uno solo y no se puede sacar. Los administradores que ya existían pasan a ser titulares.
- **Se invita desde *Tu circuito*, en «Quiénes organizan con vos».** El link vale 7 días y sirve una vez; mandarlo de nuevo anula el anterior. Va solo por email, y la API no se lo devuelve ni al titular: quien lo abre elige la contraseña de esa cuenta.
- **Quien ya tiene contraseña pone la suya**, y quien ya juega con ese email solo elige una para la web. En la app sigue entrando con el código.
- **El permiso se controla en la API, en cada pedido.** Lo que es del titular responde `SOLO_TITULAR`. Al sacar a alguien deja de poder en el momento, aunque tenga la sesión abierta; lo que cargó queda.
- **La web no le muestra lo que no puede hacer:** su menú es *Inicio*, sin *Circuito* ni *Jugadores*.
- **De Mercado Pago sabe solo si se puede cobrar**, que es lo que necesita para publicar un torneo con precio, y no de quién es la cuenta. **Del padrón ve los nombres, las categorías y los puntos**, para inscribir a mano, sin teléfonos ni emails. En el tablero sí puede escribirles a los dos jugadores de un partido, que es parte de llevar el torneo ([decisión 062](062-acciones-del-tablero.md)).
- **Hasta 10 colaboradores,** contando las invitaciones sin aceptar.

## Por qué

- **La plata queda en una sola persona.** Los cobros entran siempre a la cuenta que conectó el titular ([decisión 137](137-cada-organizacion-cobra-con-su-mercadopago.md)).
- **Un permiso que falta se nota y uno que sobra no.** El rol por defecto es colaborador, y un test revisa que ningún servicio de Mercado Pago, la importación o las vinculaciones pida solo el permiso de los torneos.
- **Es lo que ya pasa en un club:** uno responde por el circuito y otros ayudan los fines de semana.

## Qué se resigna

- **Un colaborador no puede sumar a alguien al padrón.** Si un jugador nuevo cae el día del torneo, lo tiene que cargar el titular. Abrirle *Jugadores* es cambiar el permiso de esas rutas y sumar el link al menú.
- **Una cuenta, un circuito.** Quien ya organiza otro tiene que entrar con otro email, porque al ingresar no se elige ([decisión 002](002-organizacion-al-ingresar.md)).
- **La titularidad no se transfiere** desde la web.
- **No queda registro de quién hizo cada cosa,** salvo en el historial de coordinación de los partidos.
- **Ve cuánto se recaudó en cada torneo,** porque está en las inscripciones que maneja.
