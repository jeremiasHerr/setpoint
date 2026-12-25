# 228 — Límites del acceso y de los mails

**Estado:** aceptada — 25 de diciembre de 2026. Reemplaza en parte a la [decisión 052](052-limite-de-pedidos.md).

## Contexto

Una revisión de seguridad de la versión publicada encontró que los límites de la decisión 052 no cubrían todo:

- **El límite por IP contaba a todos juntos.** En Railway, `X-Forwarded-For` trae la dirección de la persona y la de un proxy de ellos, y la API leía la segunda. Al abrir una inscripción, unos pocos jugadores gastaban los pedidos de todos.
- **Los intentos de un código se contaban después de compararlo**, así que varios a la vez leían la misma cuenta.
- **El ingreso con contraseña y la recuperación no tenían límite.** La 052 lo había dejado afuera porque no da acceso a nada, pero cada pedido manda un mail.
- **Un circuito podía mandar cualquier cantidad de mails** a cualquier casilla, con la invitación a un jugador. El plan gratis de Resend son 100 por día: gastarlos deja a todos sin los códigos para entrar.

## Opciones consideradas

**De dónde sale la IP**

1. **`X-Real-IP`, solo en Railway.** Es el encabezado que documentan para esto, y lo pisan en cada pedido.
   - En contra: si un día se muda la API, hay que revisar qué manda el proxy nuevo.
2. **`trust proxy` en 2.**
   - En contra: la cantidad de proxies de Railway no está documentada y ya cambió. Con uno de menos, la IP la escribiría quien pide.

**Cómo se ponen topes a los mails**

1. **Una tabla con los envíos del último día.**
   - En contra: una tabla y una escritura más por cada mail de estos.
2. **En memoria, con `express-rate-limit`.**
   - En contra: se reinicia con cada publicación, y cada push a `main` publica.
3. **Captcha al registrar un circuito.**
   - En contra: una cuenta externa más, y molesta a todos para frenar a pocos.

## Decisión

Opción 1 en las dos.

| Qué | Límite |
|---|---|
| Pedir y verificar códigos, registrarse, recuperar y cambiar la contraseña | 30 cada 15 minutos por IP |
| Buscarse en el padrón y abrir un link personal | 60 cada 15 minutos por IP, aparte de los de arriba |
| Ingresar con contraseña | 30 intentos fallidos cada 15 minutos por IP, y 50 por email |
| Avisos de Mercado Pago que fallan | 60 cada 15 minutos por IP |
| Recuperar la contraseña | 3 mails por hora por email |
| Mails que dispara un circuito: invitar a un jugador o a un colaborador, recordar un pago o un partido | 40 por día por circuito, 5 por día a la misma casilla y 60 por día entre todos (`CORREOS_DE_CIRCUITOS_POR_DIA`) |

- **El intento de un código se anota antes de compararlo**, y solo si queda alguno. Siguen siendo 5.
- **Pasado el tope de mails, el email del jugador se guarda igual** y la pantalla avisa que el mail no salió: al entrar a Setpoint con ese email encuentra su perfil lo mismo, y el mail se puede mandar al día siguiente.
- **La recuperación cuenta también los emails sin cuenta**, para que el límite no diga cuáles existen.
- **Los envíos se borran al día.** No queda un registro de a quién se le escribió.
- **El aviso de un pago no valida la firma de Mercado Pago.** No se le cree nada de lo que trae: se consulta el pago con la cuenta del circuito. Lo que quedaba abierto era inventar números sin parar, y eso lo corta el límite. Validar la firma suma una forma de rechazar un pago de verdad por una variable mal cargada.
- **Los comprobantes, los avisos de la lista de espera y los códigos no entran en el tope del circuito:** los dispara la persona que los recibe.

## Por qué

- **El límite por email del ingreso es más alto que el de la IP.** Al revés, alguien podría dejar afuera al dueño de una cuenta probando contraseñas malas desde su casa.
- **El tope entre todos los circuitos cuida los códigos.** Crear un circuito es gratis, así que un tope por circuito solo no alcanza: con 60 de los 100 mails del día, siempre quedan para entrar y para los comprobantes.
- **Solo cuentan los ingresos que fallan**, así que un comité entero puede entrar desde la misma conexión.

## Qué se resigna

- **Cargar 77 emails de una vez manda 40 mails**, y el resto se manda al otro día desde la ficha de cada uno. Con un plan pago de Resend se suben los topes.
- **Los jugadores que comparten la conexión del celular** pueden compartir la IP y el límite. Por eso la búsqueda se cuenta aparte.
- **Los límites por IP siguen en memoria**: se reinician con cada publicación.
