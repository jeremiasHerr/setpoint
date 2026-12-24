# 225 — Bajar el ranking y los inscriptos en Excel

**Estado:** aceptada — 24 de diciembre de 2026.

## Contexto

Un circuito puede entrar a Setpoint subiendo su planilla, pero no podía salir con la suya: el ranking y los inscriptos se veían en pantalla y nada más. La organización los necesita afuera para imprimir la lista con la que entrega las pelotas, hacer sus cuentas o guardar una copia. También es una garantía al momento de adoptar el sistema: los datos no quedan encerrados.

## Opciones consideradas

1. **La API arma un `.xlsx`,** con la librería que ya usa para leer las planillas.
   - En contra: la web necesita una función para bajar archivos, porque un link común no manda el token de la sesión.
2. **La web arma el `.xlsx`** con los datos que ya tiene en pantalla.
   - En contra: suma la librería de Excel a lo que baja cada visitante, también el jugador que abre un link en el celular.
3. **Un CSV.**
   - En contra: una sola hoja por archivo, y el Excel en español separa con punto y coma y rompe las tildes según cómo se abra.

## Decisión

La opción 1, con un botón «Bajar en Excel» en dos lugares:

- **El ranking,** en el inicio, al lado de «Copiar el link del ranking». Una hoja por categoría, con una columna por torneo del calendario y su año, como la planilla que el circuito ya sabe leer. Si en un torneo hay puntos de dos años, va una columna por año.
- **Los inscriptos,** en *Inscripciones*. Una hoja con quienes pagaron y quienes están reservando, por apellido, y otras dos con la lista de espera y las bajas, si hay.

**Sin teléfonos ni emails.** El archivo trae lo mismo que la pantalla. Lo baja solo quien administra el circuito, aunque el ranking sea público.

El ícono de bajar es una flecha que entra en la bandeja. Era el que llevaba «Importar planilla», que pasa a la flecha que sale.

## Por qué

- **La librería ya está en la API,** y la web no pesa más.
- **El ranking bajado se puede volver a subir:** el lector de la importación encuentra las mismas columnas. Hay un test que lo controla.
- **Un archivo se reenvía,** y no se sabe a quién llega. Por eso no lleva datos de contacto.

## Qué se resigna

- **Llamar o escribirle a un inscripto desde la planilla:** el teléfono está en *Jugadores*.
- **Bajar solo lo filtrado:** el archivo trae siempre a todos, y se filtra en Excel.
- **Bajar los partidos y los resultados:** no se pidió.
