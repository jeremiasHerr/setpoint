# 163 — El vencimiento de reservas corre cuando vence una, no cada minuto

**Estado:** aceptada — 29 de noviembre de 2026.

## Contexto

El 29 de noviembre la versión publicada se quedó sin base. Neon suspendió la compute porque se acabó el plan gratis, 100 CU-hora por mes, sin un solo circuito usándola.

La causa era la tarea que vence las reservas sin pagar ([decisión 086](086-version-publicada.md)). Consultaba la base cada minuto, hubiera reservas o no. Neon apaga la compute después de 5 minutos sin consultas, y cada consulta reinicia la cuenta: con una por minuto, la base no se apagó nunca. A 0,25 CU, las 24 horas son 6 CU-hora por día, y los 100 se terminan en unos 17 días. Es lo que pasó desde que se publicó, el 12 de noviembre.

La tarea no se puede sacar sin más. El cupo ya descuenta por fecha las reservas vencidas, pero la lista de espera avanza recién cuando la tarea pasa la reserva a vencida ([decisión 076](076-lista-de-espera-24-horas.md)). Mientras tanto, alguien que entra por el link puede quedarse con el lugar que le tocaba al primero de la lista.

## Opciones consideradas

1. **Programar la tarea para cuando vence la reserva más próxima**, con un temporizador en memoria. Sin reservas pendientes, no consulta.
   - En contra: cada lugar que guarda una reserva tiene que avisarle al temporizador. Es otro estado en memoria, como el límite por IP ([decisión 052](052-limite-de-pedidos.md)).
2. **Pasar la tarea a cada hora.**
   - En contra: durante esa hora la lista de espera queda trabada y se la saltea quien entra por el link. El email del lugar liberado llega tarde.
3. **Pagar el plan Launch de Neon, o pasar la base a Railway.**
   - En contra: un costo fijo por mes para tener prendida las 24 horas una base sin usuarios. En Railway, además, hay que migrar los datos.

## Decisión

Opción 1, elegida por el grupo.

- **La tarea corre un segundo después de que vence la reserva más próxima.** Al terminar cada vuelta, busca la siguiente y programa el temporizador; si no hay, no programa nada.
- **Avisan al temporizador los cuatro lugares que guardan una reserva con vencimiento:** la reserva desde el link, la inscripción de quien no está en el padrón, la solicitud aprobada al abrir el link de pago y el lugar que pasa al primero de la lista de espera. Una reserva que vence antes adelanta la vuelta; una que vence después no la cambia.
- **Sigue una vuelta cada hora**, por si una reserva se guarda sin avisar. Arranca junto con el inicio de los grupos ([decisión 029](029-grupos-en-curso.md)), que también corre cada hora, así que las dos despiertan la base una sola vez.
- **Las vueltas van de a una**, para que la del temporizador y la de cada hora no se pisen.
- **El temporizador vive en `apps/api/src/modules/pagos/proximo-vencimiento.ts`**, que no importa nada: así lo usan la inscripción, el pago y la lista de espera sin un ciclo con la tarea.

## Por qué

- **Sin reservas pendientes, la API no consulta la base**, y Neon la apaga. Con las vueltas de cada hora queda prendida unos 5 minutos por hora: unos 15 CU-hora por mes, más el uso real.
- **Las reservas vencen a tiempo:** un segundo después, y no hasta un minuto después como antes. La lista de espera sigue respetando el orden.
- **No se paga nada, y la entrega no cambia:** con `docker compose up` corre igual.

## Qué se resigna

- **Una reserva guardada sin avisar vence hasta una hora tarde.** Si se agrega otro lugar que crea reservas y falta el aviso, lo cubre la vuelta de cada hora.
- **El temporizador vive en memoria.** Se pierde al reiniciar la API, y al arrancar se vuelve a programar desde la base. Sigue haciendo falta una sola instancia.
- **El primer pedido después de que la base se apaga tarda lo que Neon en prenderla**, unos cientos de milisegundos. Las conexiones que Neon corta al apagarse no rompen ese pedido, porque Prisma revisa una conexión que estuvo quieta antes de usarla y, si está cortada, abre otra. Se probó en local cortando las conexiones con `pg_terminate_backend`. Con 45 segundos quietas, los pedidos siguientes respondieron bien. Cortadas a los 2 segundos de usarlas, fallaron con `P1017`, pero Neon no apaga la base antes de 5 minutos sin consultas.
