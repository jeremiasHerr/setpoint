# 174 — La organización invita al jugador a la app con su email

**Estado:** aceptada — 1 de diciembre de 2026. Reemplaza en parte a la [097](097-la-web-no-ofrece-la-app-sin-publicar.md).

## Contexto

Un jugador del padrón solo quedaba vinculado a su cuenta al inscribirse a un torneo: buscándose, con el "¿Sos…?" o con el link personal ([decisiones 050 y 051](050-link-personal-de-inscripcion.md)). Hasta entonces, si entraba a la app, no veía su circuito. En un torneo que se importa ya empezado, o con jugadores inscriptos a mano, nadie pasa por la inscripción y la app queda vacía para todos.

La organización tiene el email de sus jugadores, porque hoy coordina por WhatsApp y les escribe. No había dónde cargarlo: `Jugador.email` existía en el schema y nunca se usó.

Había dos preguntas: qué pasa con el perfil cuando el invitado entra a la app, y de dónde baja el APK, que no está en ninguna tienda.

## Opciones consideradas

**El perfil del invitado**

1. **Se vincula solo** al verificar un código con ese email.
   - En contra: si la organización tipea mal el email, el dueño de ese otro email se queda con el perfil, como un link personal mandado a otra persona. Suma un valor al enum `Vinculacion`, con migración.
2. **No se vincula**: la invitación solo avisa que existe la app.
   - En contra: entra y no ve nada hasta que se inscribe, que es lo que había que resolver.

**De dónde baja el APK**

1. **Un link en la variable `URL_DESCARGA_APP`**: si está, el mail lo lleva; si no, le dice que se lo pida a la organización.
   - En contra: hay que actualizar el link con cada APK.
2. **Siempre la última release del repositorio en GitHub.**
   - En contra: hay que subir cada APK a una release, y el repositorio tendría que ser público.
3. **Sin link**: el APK lo pasa la organización por WhatsApp.
   - En contra: la invitación sola no alcanza para instalarla.

## Decisión

Se vincula solo, y el link sale de una variable. Lo eligió el grupo.

- **En *Editar jugador* y *Agregar jugador*, "Email — opcional"**, debajo del teléfono. Al guardar un email nuevo o cambiado se manda la invitación; guardar el mismo no la repite. Con el email guardado aparece "Volver a mandar la invitación".
- **Con cuenta, el campo no aparece.** El email es el de la persona y se ve en Vinculación; la organización no lo toca (04 §5.3). La API ignora el email de un perfil vinculado.
- **Un email no puede estar en dos jugadores del mismo padrón**, ni ser el de la cuenta de otro perfil: una persona tiene un solo perfil por organización. En otra organización, sí.
- **Al verificar un código**, en la app o al inscribirse por la web, cada perfil sin cuenta con ese email queda vinculado, con `vinculadoPor: INVITACION`, salvo en una organización donde esa persona ya tiene perfil. Aparece en las vinculaciones nuevas del padrón como cualquier otra.
- **El mail**: "Polenta te invitó a Setpoint", con el link de `URL_DESCARGA_APP` o, sin ella, "Pedile a Polenta el link para bajar la app", y "Entrá con este email". En el docker compose de la entrega no está, y el mail se ve en Mailpit.

## Por qué

- **Es la única forma de que la app sirva sin pasar por una inscripción**, que es lo que falta en un torneo importado o inscripto a mano.
- **El riesgo es el del link personal**, que ya se aceptó en la 050: la organización elige el perfil, y la persona prueba que el email es suyo con el código. Lo que se vincula por error se ve en las vinculaciones nuevas y se desvincula desde el panel.
- **Una variable no obliga a decidir hoy dónde se aloja el APK**, y la entrega funciona sin ella.

## Qué se resigna

- **Si el email está mal, la invitación le llega a otra persona**, que puede quedarse con el perfil hasta que la organización lo desvincule.
- **El link del APK hay que actualizarlo con cada build.** La 097 queda reemplazada en esto: la web sigue sin ofrecer la app, pero la invitación sí, si hay link.
