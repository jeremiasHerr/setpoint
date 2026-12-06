# 201 — Confirmando el pago vuelve al aro que gira

**Estado:** reemplazada por la [202](202-la-app-vuelve-al-circulo-de-android.md) — 6 de diciembre de 2026. Reemplazaba en parte a la [199](199-la-pelota-en-las-esperas-largas.md): la pelota que pica sigue en *Importar planilla* y al tirar para actualizar en la app, pero sale de *Confirmando el pago*.

## Contexto

La [199](199-la-pelota-en-las-esperas-largas.md) puso la pelota que pica en lugar del aro que giraba en *Confirmando el pago*. Desde la [198](198-la-inscripcion-desde-la-app.md), esa pantalla de la web es también la que ve quien paga desde la app, en la pestaña de Mercado Pago que se abre encima. Al probar el APK, el grupo pidió volver al aro en esa pantalla.

## Opciones consideradas

1. **Volver al aro solo en *Confirmando el pago*.**
   - En contra: la pelota y el aro conviven en las esperas largas.
2. **Sacar la pelota de todas las esperas.**
   - En contra: no es lo que se pidió; en *Importar planilla* y al tirar para actualizar la pelota quedó bien.
3. **Dejar la pelota.**
   - En contra: es lo que se quería cambiar.

## Decisión

Opción 1. *Confirmando el pago* vuelve a tener el aro de antes de la 199: un círculo `linea` con un arco `noche-900` que gira. La pelota sigue en *Importar planilla* y en la app al tirar para actualizar.

## Por qué

- **Es la espera en la que alguien acaba de pagar**, y el aro es lo que espera ver: la señal conocida de que se está procesando, sin un dibujo que distraiga en ese momento.
- **Es un cambio de una sola pantalla**, con el aro que ya estaba, sin tocar lo demás de la 199.

## Qué se resigna

- **Dos formas de esperar en las esperas largas**: la pelota en la planilla y en la app, el aro en el pago.
