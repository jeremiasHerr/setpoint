# 178 — El círculo de las iniciales abre un menú con la contraseña y el cierre de sesión

**Estado:** aceptada — 2 de diciembre de 2026. Reemplaza en parte a la [decisión 162](162-cambiar-la-contrasena-desde-las-iniciales.md): por dónde se llega a cambiar la contraseña. El modal, la ruta de la API y las sesiones abiertas no cambian. También cambia la última fila del panel del celular de la [decisión 109](109-menu-del-organizador-en-el-celular.md).

## Contexto

Desde la decisión 162, el círculo de las iniciales abre directo el modal para cambiar la contraseña, y a su lado está "Salir". La 162 ya anotaba lo que tenía en contra: un círculo con iniciales no dice "contraseña". El grupo pidió sacar "Salir" de la barra y que las dos cosas de la cuenta estén detrás del círculo, que es donde se buscan en la mayoría de las aplicaciones.

## Opciones consideradas

1. **Dejarlo como está**: el círculo abre el modal y "Salir" queda a la vista.
   - En contra: el círculo no dice qué hace, y la barra suma una palabra suelta al lado del menú.
2. **El círculo abre un menú chico con "Cambiar la contraseña" y "Cerrar sesión"**, la opción 2 de la 162.
   - En contra: cerrar sesión pasa a estar a dos clics.

## Decisión

Opción 2, elegida por el grupo.

- **En la compu**, el círculo abre debajo, alineado a la derecha, un menú sobre papel con borde `linea` y sin sombra, como el de cada fila del padrón: "Cambiar la contraseña", que abre el modal de la 162, y "Cerrar sesión". Se cierra con un clic afuera o con Escape, que devuelve el foco al círculo.
- **En el celular**, el panel de "Menú" termina con las mismas dos opciones como filas, en lugar de las iniciales, el nombre de la organización y "Salir". El nombre ya está en la barra.
- **"Salir" pasa a decir "Cerrar sesión"**, que dice lo que hace.

## Por qué

- **El círculo dice qué hace al abrirlo**, y la próxima opción de la cuenta (cambiar de organización, por ejemplo) se suma como otra fila sin rehacer el encabezado.
- **La barra queda con el menú y el círculo**, sin una palabra suelta.
- **El menú reusa el estilo que ya existe** en el padrón, sin un componente nuevo.

## Qué se resigna

- **Cerrar sesión a un clic.** Ahora son dos, y es algo que se hace poco.
- **En el celular, el nombre completo de la organización** al pie del panel: queda el de la barra, que se recorta si es largo.
