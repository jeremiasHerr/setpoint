# 177 — El jugador carga su teléfono desde la app, y vale el suyo

**Estado:** aceptada — 1 de diciembre de 2026. Reemplazada en parte por la [184](184-menu-de-la-cuenta-en-la-app.md): con circuito, el jugador también cambia su teléfono desde la app. Y por la [230](230-el-telefono-pasa-con-permiso.md): si lo sumó la organización con su email, pasa cuando el jugador dice que sí.

## Contexto

Quien entra a la app sin jugar todavía en ningún circuito ve "Todavía no jugás en ningún circuito" y nada más que hacer. La organización necesita su teléfono para avisarle cualquier inconveniente con un partido, y el rival lo usa para coordinar ([decisión 046](046-telefono-del-rival.md)). Hasta ahora el teléfono solo lo cargaba la organización, en el perfil del padrón (`Jugador.telefono`).

Esa persona todavía no tiene perfil en ningún padrón, así que no hay dónde guardar el número.

## Opciones consideradas

**Dónde se guarda**

1. **En la cuenta (`Usuario.telefono`), y pasa al perfil al vincularse**, por cualquier vía: pago, link personal, revisión de la organización o el email del padrón ([decisión 174](174-el-email-del-jugador-en-el-padron.md)).
   - En contra: el teléfono queda en dos lugares, y suma una columna con migración.
2. **En la cuenta, y todas las lecturas usan el de la cuenta antes que el del perfil.**
   - En contra: toca cada consulta que muestra un teléfono, y lo que corrige la organización en el padrón no cambia nada.
3. **No se pide en la app**: se pide al inscribirse por la web, cuando nace el perfil.
   - En contra: quien entra a la app sin circuito no puede dejarlo.

**Si los dos cargaron un número distinto**

1. **Gana el del jugador.**
   - En contra: si el jugador se equivoca, la organización ve un número que no es el que tenía.
2. **Gana el de la organización.**
   - En contra: es más fácil que la organización se equivoque con un número ajeno que el dueño con el suyo.

## Decisión

La opción 1 en los dos casos: el teléfono se guarda en la cuenta y, al vincularse, pasa al perfil y pisa el de la organización. Lo eligió el grupo.

- **En la app**, en "Todavía no jugás en ningún circuito", una tarjeta "Tu teléfono" debajo de la caja gris: el campo, "Guardar el teléfono", y una vez guardado, el número con "Cambiar".
- **`PUT /api/auth/cuenta/telefono`** lo guarda en la cuenta y devuelve la cuenta. Si la persona ya tiene perfiles vinculados, pasa también a ellos.
- **Al vincular un perfil**, por cualquiera de las vías, el número de la cuenta pasa a ese perfil, si la cuenta tiene uno.
- **Después, la organización lo puede corregir en el padrón**, como cualquier teléfono. Si no pudiera, un número mal cargado por el jugador quedaría sin arreglo, porque con circuito la app ya no muestra esta pantalla.
- **Se valida con Zod**: hasta 30 caracteres, solo números, espacios, `+`, `-` y paréntesis, con al menos 8 dígitos.

## Por qué

- **Es lo único útil que puede hacer en esa pantalla**, y la organización lo necesita desde el primer partido.
- **El dueño del número es quien menos se equivoca con él.** La organización copia números de WhatsApp a mano.
- **El padrón sigue siendo de la organización**: las lecturas no cambian, y lo que ella corrige después vale.

## Qué se resigna

- **El número queda en dos lugares.** El de la cuenta solo se usa para pasarlo al perfil; el que se muestra es siempre el del perfil.
- **Con circuito, el jugador no puede cambiar su número desde la app.** Se lo tiene que pedir a la organización.
- **Hace falta un APK nuevo** para que se vea en el celular.
