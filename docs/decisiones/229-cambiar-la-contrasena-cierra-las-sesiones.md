# 229 — Cambiar la contraseña cierra las otras sesiones

**Estado:** aceptada — 25 de diciembre de 2026. Reemplaza en parte a la [decisión 162](162-cambiar-la-contrasena-desde-las-iniciales.md).

## Contexto

Cambiar la contraseña no cerraba las sesiones abiertas: duran 7 días y el token no se podía invalidar. Quien la cambiaba porque alguien más la tenía, o porque dejó la sesión abierta en la compu del club, no lo sacaba.

La 162 lo había aceptado cuando una cuenta no manejaba plata. Desde que cada organización conecta su Mercado Pago ([decisión 137](137-cada-organizacion-cobra-con-su-mercadopago.md)), una sesión ajena puede cambiar a dónde entran los cobros.

## Opciones consideradas

1. **Una versión de sesión en la cuenta, que va adentro del token.** Cambiar la contraseña la sube.
   - En contra: una consulta más por cada pedido con sesión.
2. **Una tabla de sesiones**, con una fila por dispositivo.
   - En contra: permite cerrar una sola, pero pide una pantalla para verlas y más código para algo que hoy nadie pidió.
3. **Tokens que duran minutos y otro para renovarlos.**
   - En contra: hay que cambiar la web y la app, y hasta que vencen la sesión ajena sigue adentro.

## Decisión

Opción 1.

- **`Usuario.versionSesion`** arranca en 0. El token lleva la versión con la que se firmó, y la API la compara en cada pedido.
- **Sube al cambiar la contraseña con la sesión iniciada y al elegir una nueva desde el link del mail.** Cierra todas las sesiones de la cuenta, también la de la app si juega con ese email.
- **La sesión desde la que se cambió sigue:** la respuesta trae un token nuevo.
- **Las sesiones abiertas antes de este cambio siguen valiendo:** un token sin versión cuenta como la 0. Nadie tiene que volver a entrar por la publicación.
- **El modal lo dice:** «Las sesiones abiertas en otros dispositivos se cerraron, también la de la app».

## Por qué

- **Es lo que se espera al cambiar una contraseña**, y lo que hace falta el día que alguien la comparte de más.
- **La consulta es por clave primaria**, y casi todos los pedidos ya consultan la base para ver si la persona administra el circuito.

## Qué se resigna

- **No se puede cerrar una sola sesión**, ni ver cuáles hay.
- **Los jugadores no tienen contraseña**, así que no tienen cómo cerrar las suyas en otro celular; vencen a los 7 días.
