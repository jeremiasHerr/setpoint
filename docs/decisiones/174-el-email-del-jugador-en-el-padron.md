# 174 — Con el email que le carga la organización, el jugador sigue su torneo

**Estado:** aceptada — 1 de diciembre de 2026. Reemplazada en parte por la [230](230-el-telefono-pasa-con-permiso.md): el teléfono de la cuenta pasa al circuito cuando el jugador dice que sí.

## Contexto

Un jugador del padrón solo quedaba vinculado a su cuenta al inscribirse a un torneo: buscándose, con el "¿Sos…?" o con el link personal ([decisiones 050 y 051](050-link-personal-de-inscripcion.md)). En un torneo importado ya empezado ([decisión 165](165-importar-un-torneo-en-curso.md)) o inscripto a mano, nadie pasa por la inscripción: los jugadores no tienen cuenta vinculada, no ven sus partidos al entrar y no pueden anotar fechas.

La organización tiene el email de sus jugadores, porque hoy coordina por WhatsApp y les escribe. No había dónde cargarlo: `Jugador.email` existía en el schema y nunca se usó.

## Opciones consideradas

**Qué pasa con el perfil cuando la persona entra con ese email**

1. **Se vincula solo** al verificar un código con ese email.
   - En contra: si la organización tipea mal el email, el dueño de ese otro email se queda con el perfil, como un link personal mandado a otra persona. Suma un valor al enum `Vinculacion`, con migración.
2. **No se vincula**: el mail solo avisa del torneo.
   - En contra: entra y no ve sus partidos, que es lo que había que resolver.

**Qué dice el mail**

1. **Su torneo**: la zona, con quiénes la juega, hasta cuándo tiene el próximo partido y el link de la página en vivo.
   - En contra: si no juega ningún torneo, el mail no tiene mucho para decir.
2. **Una invitación a bajar la app**, con el link del APK.
   - En contra: la app no está en ninguna tienda, y lo que el jugador necesita saber es dónde y con quién juega. Se probó primero y se descartó.

## Decisión

Se vincula solo, y el mail cuenta su torneo. Lo eligió el grupo.

- **En *Editar jugador* y *Agregar jugador*, "Email — opcional"**, debajo del teléfono. Al guardar un email nuevo o cambiado se manda el mail; guardar el mismo no lo repite. Con el email guardado aparece "Volver a mandar el mail".
- **El mail** nombra cada torneo en el que está inscripto y pagado con la inscripción ya cerrada y sin terminar, con su zona y sus rivales si el sorteo está confirmado, el plazo de su próximo partido y el link en vivo. Con un solo torneo, el asunto es "Te sumaron a Copa Neuquén 2026". Sin torneos en juego, dice que la organización lo sumó al circuito. No habla de bajar la app ([decisión 097](097-la-web-no-ofrece-la-app-sin-publicar.md)).
- **Con cuenta, el campo no aparece.** El email es el de la persona y se ve en Vinculación; la organización no lo toca (04 §5.3). La API ignora el email de un perfil vinculado.
- **Un email no puede estar en dos jugadores del mismo padrón**, ni ser el de la cuenta de otro perfil: una persona tiene un solo perfil por organización. En otra organización, sí.
- **Al verificar un código**, en la app o al inscribirse por la web, cada perfil sin cuenta con ese email queda vinculado, con `vinculadoPor: INVITACION`, salvo en una organización donde esa persona ya tiene perfil. La cuenta nueva toma el nombre del perfil, y la vinculación aparece en las nuevas del padrón como cualquier otra.
- **También cada vez que la app pide la cuenta**, al abrirse y al volver al frente, con el email de la sesión, que ya se verificó. Así, si la organización borra el perfil y lo vuelve a cargar con el mismo email (por ejemplo, al deshacer y repetir una importación), el jugador lo ve sin cerrar sesión. Se agregó el 8 de diciembre: hasta ahí había que salir y volver a ingresar. En la app, la lista de circuitos se vuelve a pedir al abrirla, la app sigue en el mismo circuito aunque el perfil cambie, y si una pantalla no lo encuentra ofrece «Actualizar mis circuitos» en lugar de «Volver a ingresar».

## Por qué

- **Es la única forma de que un jugador de un torneo importado o inscripto a mano vea sus partidos** sin volver a inscribirse a un torneo que ya cerró.
- **El riesgo es el del link personal**, que ya se aceptó en la 050: la organización elige el perfil, y la persona prueba que el email es suyo con el código. Lo que se vincula por error se ve en las vinculaciones nuevas y se desvincula desde el panel.
- **El mail dice lo que el jugador va a buscar primero**: con quién juega y hasta cuándo, como el fixture que hoy circula por WhatsApp.

## Qué se resigna

- **Si el email está mal, el mail le llega a otra persona**, que puede quedarse con el perfil hasta que la organización lo desvincule.
- **El mail no se manda solo al sortear**: si la organización carga el email antes del sorteo, el mail sale sin la zona. Para mandarlo con la zona está "Volver a mandar el mail".
