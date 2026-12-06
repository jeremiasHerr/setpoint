# 198 — La inscripción desde la app, con MercadoPago en una pestaña que vuelve a la app

**Estado:** aceptada — 6 de diciembre de 2026. Reemplaza en parte a la [decisión 132](132-la-lista-de-espera-en-la-app.md) (anotarse en la lista de espera ya no es solo desde la web), a la [decisión 182](182-tus-torneos-en-la-app.md) ("Inscribirme" ya no abre la web) y a la [decisión 054](054-perfil-pendiente.md) en cómo abre la app el checkout.

## Contexto

En la pantalla de un torneo de *Tus torneos*, "Inscribirme" abría la página del torneo en el navegador: el jugador, que ya había entrado a la app con su email y un código, volvía a verificarse en la web, buscaba su perfil, pagaba, y MercadoPago lo dejaba en la página de la inscripción de la web. Para volver a la app tenía que buscarla él. El grupo lo vio al probar el APK y pidió que el botón lleve a MercadoPago y que después de pagar se vuelva a la app con la inscripción confirmada.

La API ya aceptaba la sesión de la app para reservar, anotarse en la lista y pagar: es la misma que deja el código ([decisión 049](049-identidad-e-ingreso-con-codigo.md)), y *Inscripciones en curso* ya la usaba para "Pagar". 04-flujo-jugador §10 y 05-pagos §3 ya decían que con la sesión iniciada se inscribe desde la app. Faltaba la pantalla, y decidir cómo se abre MercadoPago y cómo se vuelve.

## Opciones consideradas

1. **MercadoPago en una pestaña del navegador encima de la app, que se cierra sola al terminar.** La app abre el checkout con `expo-web-browser`; MercadoPago vuelve a una página de la API que abre la app con `setpoint://vuelta-del-pago`, y eso cierra la pestaña.
   - En contra: casi nunca abre la app de MercadoPago aunque esté instalada; se paga con el login de MercadoPago en la pestaña. Suma una dependencia nativa, y con ella un APK nuevo.
2. **MercadoPago con el sistema, como hasta ahora, y la vuelta por un link a la app.** Si está la app de MercadoPago, se paga ahí; al terminar, la vuelta redirige a `setpoint://`.
   - En contra: la vuelta depende del navegador o de la app de MercadoPago, que pueden pedir confirmación o frenar el salto, y el jugador puede quedar en una página web.
3. **Como hasta ahora:** MercadoPago con el sistema y la vuelta a la página de la web.
   - En contra: después de pagar termina en el navegador, que es justo lo que se quería evitar, y ve dos "Listo".

## Decisión

Opción 1, elegida por el grupo.

- **Un toque, sin código.** En la pantalla del torneo, con la inscripción abierta y lugar libre, el botón dice "Inscribirme por $ …" y debajo, con qué nombre se inscribe. Reserva el perfil del jugador en ese circuito y abre el checkout, como el estado "con la sesión iniciada" de [el-torneo.html](../pantallas/jugador/el-torneo.html). Un torneo gratis queda confirmado con el toque.
- **Con el cupo lleno, la lista de espera también es desde la app:** "Anotarme en la lista de espera", y después el puesto. *Tus torneos* suma si el torneo tiene lista y las horas que da para pagar.
- **La vuelta:** `POST /api/inscripcion/:slug/inscripciones/:id/pago` recibe `desde: 'app'`, y entonces MercadoPago vuelve a `GET /api/mercadopago/vuelta-a-la-app`. Esa página no lee lo que MercadoPago agrega a la URL: intenta abrir `setpoint://vuelta-del-pago` y, si el navegador frena el salto porque no lo pidió un toque, muestra "Volver a la app". Desde la web, sin cuerpo, la vuelta sigue siendo la página de la inscripción.
- **La app no navega con ese link:** `+native-intent` lo ignora, porque lo espera `expo-web-browser` para cerrar la pestaña. Si la app estaba cerrada y la abre ese link, arranca en el inicio.
- **La confirmación sigue viniendo del webhook.** Al cerrarse la pestaña, por la vuelta o porque el jugador la cerró, la pantalla dice "Confirmando el pago" y le pregunta a la API cada 3 segundos, hasta 45. Si se aprobó, "Listo, estás inscripto" y su marca en la barra de lugares se llena; si no, por qué y el botón otra vez. Si cerró sin pagar, vuelve a ver su lugar guardado y "Pagar".
- **Su lugar en la barra de lugares va levantado**, como la marca en juego del logo ([decisión 105](105-sistema-visual-ultima-luz.md)): con borde lima mientras lo tiene guardado y lleno cuando pagó. Llenarse al confirmarse el pago es la única animación de la pantalla, y respeta "reducir movimiento".
- "Pagar" en *Inscripciones en curso* abre el checkout igual, y también vuelve a la app.

## Por qué

- **Es lo que se pidió:** botón, MercadoPago, y de vuelta en la app con la inscripción confirmada, sin pasar por la web.
- **Es la única opción en la que la vuelta no depende del navegador:** si el salto a la app no funciona, cerrar la pestaña también vuelve a la app, y la app confirma igual.
- **No suma lógica de inscripción a la API:** usa las mismas rutas que la web, con la misma sesión. Lo nuevo es una vuelta distinta para el checkout y dos datos de la lista de espera.
- **El código no hace falta:** quien está en la app ya verificó su email, y el perfil es el suyo en ese circuito. Es la tercera entrada de 04-flujo-jugador §5.3.

## Qué se resigna

- **Pagar con la app de MercadoPago.** En la pestaña se paga con el login de MercadoPago en el navegador, o con una tarjeta sin login.
- **La vuelta automática depende de MercadoPago:** si no salta, el jugador toca "Volver al sitio" o cierra la pestaña.
- **Hace falta un APK nuevo** para `expo-web-browser`. El de antes sigue abriendo la web.
- **Quien no juega en el circuito sigue inscribiéndose desde el link**, en la web: la app solo inscribe con el perfil que ya tiene en el circuito elegido.
