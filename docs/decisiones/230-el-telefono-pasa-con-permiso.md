# 230 — El teléfono de la cuenta pasa a un circuito cuando el jugador dice que sí

**Estado:** aceptada — 25 de diciembre de 2026. Reemplaza en parte a la [174](174-el-email-del-jugador-en-el-padron.md) y a la [177](177-el-telefono-lo-carga-el-jugador.md).

## Contexto

Con el email que le carga la organización, un jugador queda vinculado a ese circuito al abrir la app ([decisión 174](174-el-email-del-jugador-en-el-padron.md)), y el teléfono de su cuenta pasaba en ese momento al padrón ([decisión 177](177-el-telefono-lo-carga-el-jugador.md)). Quien se inscribe eligió el circuito; a quien suman por email, no: el circuito lo eligió a él, y cualquiera puede crear uno.

## Opciones consideradas

1. **Se vincula solo, y el teléfono pasa cuando el jugador lo acepta.**
   - En contra: hasta que responda, la organización no tiene su número si no lo cargó ella. Suma una columna, una pregunta en la app y otro APK.
2. **La vinculación entera espera que acepte.**
   - En contra: quien entra a la app no ve sus partidos hasta responder, que es lo que resolvió la 174, y con el APK de hoy no podría responder.
3. **El teléfono de la cuenta no pasa nunca a un circuito que lo sumó por email.**
   - En contra: el jugador tendría que mandarlo por afuera, y un número mal cargado por la organización vuelve a no tener arreglo.

## Decisión

Opción 1, elegida por el grupo.

- **`Jugador.pasaTelefono`**: `true` para quien se vinculó por su cuenta (al inscribirse o con su link personal) o por una revisión de la organización sobre esa inscripción; `null` al vincularse por el email, hasta que responda; `false` si dijo que no. Los perfiles que ya estaban vinculados quedan en `true`.
- **La app lo pregunta arriba de *Cuándo juego***, con el nombre del circuito y el número: "Pasarle mi teléfono" o "No pasárselo". No aparece si la cuenta no tiene teléfono o si la organización ya cargó ese mismo número. Se cambia desde el menú de la cuenta.
- **`PUT /api/jugador/:slug/telefono/circuito`** guarda la respuesta de ese circuito. Con un sí, el número pasa al perfil y los cambios siguientes también.
- **Inscribirse en ese circuito cuenta como un sí**, igual que para cualquiera que se inscribe, salvo que ya haya dicho que no.
- **Mientras no lo pase, el padrón muestra el nombre que cargó la organización**, y no el de la cuenta.

## Por qué

- **El número es de la persona**, y quien no pidió entrar a un circuito tiene que poder elegir si se lo da.
- **No cambia lo que resolvió la 174**: los partidos aparecen solos, también con el APK de hoy.

## Qué se resigna

- **Con el APK de hoy la pregunta no aparece**: hasta el próximo, a quien sumen por email la organización le tiene que cargar el teléfono a mano.
- **Decir que no después de haberlo pasado no lo borra del padrón**, que es de la organización.
