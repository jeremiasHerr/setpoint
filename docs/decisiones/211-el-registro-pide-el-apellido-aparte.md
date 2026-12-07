# 211 — El registro pide el apellido aparte

**Estado:** aceptada — 7 de diciembre de 2026.

## Contexto

*Registrar tu organización* pedía un solo campo, «Tu nombre», al lado del email. No se entendía si iba el nombre de pila o el nombre completo, y cada uno escribía una cosa distinta.

La cuenta ya tenía `apellido` en la base, obligatorio, pero el registro lo guardaba vacío. Eso tenía dos efectos:

- **El «¿Sos…?» de la inscripción busca por el apellido de la cuenta** para proponerle su perfil del padrón a quien ya juega en otro circuito. Con el apellido vacío, a un administrador que también juega no le proponía nada.
- **El padrón muestra la cuenta vinculada como nombre y apellido.** Con el apellido vacío, mostraba lo que se hubiera escrito en «Tu nombre».

## Opciones consideradas

1. **Cambiar el rótulo a «Nombre y apellido»,** en un solo campo.
   - En contra: el apellido sigue vacío en la base, y el «¿Sos…?» sigue sin encontrar a nadie. Partir el texto en dos no es seguro con nombres o apellidos compuestos.
2. **Un campo «Tu apellido» aparte, obligatorio,** como en el padrón.
   - En contra: un campo más en el formulario.
3. **El apellido aparte, opcional.**
   - En contra: vuelve a quedar vacío en las cuentas de quienes lo salteen, con los mismos dos efectos.

## Decisión

Un campo «Tu apellido» aparte y obligatorio, elegido por el grupo.

- **Nombre y apellido van en la misma fila,** y el email baja a una fila propia, a todo el ancho. En el celular, una columna.
- **La API lo guarda en `Usuario.apellido`** y lo devuelve en la sesión, con el registro y con el ingreso.
- **El círculo de las iniciales** usa la inicial del primer nombre y la del apellido. Si el apellido está vacío, sale del nombre solo, como antes.
- **Las cuentas que ya existen no se completan:** su «Tu nombre» puede traer el nombre completo, y no hay una forma segura de partirlo.

## Por qué

- **Dos campos dicen qué va en cada uno** sin explicarlo.
- **Es como se guarda a cada jugador en el padrón,** y el «¿Sos…?» necesita el apellido para proponer el perfil.
- **Obligatorio, porque ya lo era en la base:** el registro era el único lugar que lo guardaba vacío.

## Qué se resigna

- **Un campo más** en el formulario de registro.
- **Las cuentas registradas antes** siguen con el apellido vacío hasta que se pueda editar la cuenta.
