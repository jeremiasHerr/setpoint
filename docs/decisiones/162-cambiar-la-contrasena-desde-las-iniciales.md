# 162 — La contraseña se cambia desde el círculo de las iniciales

**Estado:** aceptada — 28 de noviembre de 2026. **Reemplazada en parte por la [decisión 178](178-menu-de-la-cuenta-en-las-iniciales.md):** el círculo ya no abre el modal directo, sino un menú con "Cambiar la contraseña" y "Cerrar sesión". **Y por la [decisión 229](229-cambiar-la-contrasena-cierra-las-sesiones.md):** las otras sesiones se cierran.

## Contexto

Quien administra una organización solo podía cambiar su contraseña si se la olvidaba: salir, ir a "Olvidé mi contraseña" y esperar el link por email. Con la sesión iniciada no había cómo cambiarla, por ejemplo después de haberla compartido con alguien del Comité para la demo.

El círculo con las iniciales, a la derecha del encabezado, no hacía nada al tocarlo, y está en todas las pantallas del organizador.

Había dos preguntas: por dónde se llega, y qué pasa con las sesiones abiertas en otros dispositivos.

## Opciones consideradas

**Por dónde se llega**

1. **El círculo abre el modal directo.**
   - En contra: un círculo con iniciales no dice "contraseña"; si se suma "Mi cuenta" o cambiar de organización, hay que rehacerlo.
2. **El círculo abre un menú chico con "Cambiar la contraseña" y "Salir".**
   - En contra: un clic más, y un componente de menú nuevo que hoy tendría una sola opción además de Salir, que ya está a la vista.
3. **Una sección en *Tu circuito*.**
   - En contra: *Tu circuito* es la configuración de la organización, compartida entre sus administradores; la contraseña es de una persona.

**Las otras sesiones**

1. **Siguen abiertas.**
   - En contra: si alguien tiene una sesión ajena abierta, cambiar la contraseña no lo saca.
2. **Se cierran todas menos la actual.**
   - En contra: el token no tiene versión; pide una migración, revisar la base en cada pedido, y que la recuperación por email haga lo mismo.

## Decisión

El círculo abre el modal directo, y las otras sesiones siguen abiertas. Lo eligió el grupo.

- **`POST /api/auth/cambiar-contrasena`**, con sesión, pide la contraseña actual y la nueva, de al menos 8 caracteres como en el registro. Si la actual no coincide, responde `CONTRASENA_INCORRECTA` con un 400 y no un 401, para que la web no lo tome como sesión vencida y lo saque. Lleva el límite por IP, para frenar a quien pruebe contraseñas con una sesión ajena.
- **El modal es `Confirmacion`** ([decisión 096](decisiones/096-confirmar-lo-que-no-se-deshace.md)), con un formulario adentro: el fondo desenfocado, Escape y el foco ya estaban resueltos. Suma dos cosas: que la acción envíe el formulario, para que Enter guarde, y un estado con un solo botón, "Listo", para avisar que se cambió.
- **El modal vive en el encabezado**, así que llega a las siete pantallas sin tocar ninguna.

## Por qué

- **Es lo que pidió quien lo propuso**, y lo más chico de explicar: un botón, un modal y un endpoint.
- **Pedir la contraseña actual** hace que una sesión olvidada abierta en una compu del club no alcance para quedarse con la cuenta.
- **Dejar las sesiones abiertas no cambia el schema** y es lo que ya hace la recuperación por email; las dos formas de cambiar la contraseña se comportan igual.

## Qué se resigna

- **Cambiar la contraseña no cierra las otras sesiones.** Si un día se agrega una versión al token, hay que sumarla acá y en la recuperación.
- **El círculo no dice qué hace** hasta que se pasa el mouse o se lo lee con un lector de pantalla. Si se suman más opciones de la cuenta, pasa a abrir un menú.
