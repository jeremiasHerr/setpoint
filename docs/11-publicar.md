# Configurar y publicar

Las variables de la API, cómo probar el cobro con MercadoPago, cómo generar el APK y cómo se publica Setpoint. Para levantar el proyecto en una máquina alcanza con el [README](../README.md).

---

## 1. Variables de entorno

La API lee `apps/api/.env` al desarrollar (ver `apps/api/.env.example`). Con `docker compose up`, el `.env` de la raíz es opcional y suma la IA y el cobro real (ver `.env.example`).

| Variable | Para qué |
|---|---|
| `DATABASE_URL` | Conexión a Postgres |
| `JWT_SECRET` | Firma de tokens de sesión |
| `PAGO_SIMULADO` | Con `1`, la pantalla de pago ofrece aprobarlo o rechazarlo y no se cobra nada ([decisión 138](decisiones/138-el-pago-simulado-se-activa-a-proposito.md)). Sin la variable, cada organización cobra con su MercadoPago |
| `MERCADOPAGO_CLIENT_ID`, `MERCADOPAGO_CLIENT_SECRET` | Credenciales de producción de la aplicación de Setpoint en MercadoPago, para que cada organización conecte su cuenta ([decisión 137](decisiones/137-cada-organizacion-cobra-con-su-mercadopago.md)) |
| `MERCADOPAGO_PRUEBA` | Con `1`, las cuentas que se conectan reciben credenciales de prueba: el checkout es el del sandbox. Solo para desarrollo: la versión publicada cobra de verdad |
| `CLAVE_TOKENS_MERCADOPAGO` | Clave de 32 bytes en hex para guardar cifrados los tokens de cada organización. Si se pierde, todas tienen que volver a conectarse |
| `API_URL_PUBLICA` | Dirección pública de la API, para el webhook y la vuelta de MercadoPago (en desarrollo, ngrok) |
| `ANTHROPIC_API_KEY` | La importación de la planilla y los resultados desde los mensajes. Sin clave, las dos terminan en error |
| `IA_PEDIDOS_POR_HORA`, `IA_TOPE_DIARIO_USD` | Límites de la IA por usuario y por organización ([decisión 121](decisiones/121-limites-de-la-ia.md)). Opcionales |
| `WEB_URL` | Dirección de la web: los links de los mails, la vuelta de MercadoPago y el único origen que acepta CORS |
| `SMTP_HOST`, `SMTP_PORT` | Servidor de mail. Mailpit en desarrollo; vacío, los mails se imprimen en la consola |
| `SMTP_USER`, `SMTP_PASS` | Solo para un SMTP real con usuario y contraseña |
| `RESEND_API_KEY` | Manda los mails por la API HTTP de Resend, en lugar del SMTP. Es lo que usa la versión publicada |
| `CORREO_REMITENTE` | Quién figura como remitente |

Nunca se commitea un `.env`. Durante el desarrollo se usan credenciales de prueba de MercadoPago.

---

## 2. Probar con MercadoPago

1. En el [panel de desarrolladores](https://www.mercadopago.com.ar/developers/panel/app), crear una aplicación de Checkout Pro con la API de **Preferences**, que es la que usa la API. En *Credenciales > Producción*, activar el ambiente y copiar el Client ID y el Client Secret en `MERCADOPAGO_CLIENT_ID` y `MERCADOPAGO_CLIENT_SECRET`.
2. Levantar un túnel a la API (`ngrok http 3000`) y poner su dirección en `API_URL_PUBLICA`. En *Detalles de aplicación > Editar*, cargar como URL de redireccionamiento esa dirección más `/api/mercadopago/vuelta`, y activar PKCE. Sin el túnel no llegan ni la vuelta de la conexión ni el webhook: la confirmación del pago nunca sale de la vuelta del checkout.
3. Generar `CLAVE_TOKENS_MERCADOPAGO` (`node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`), poner `MERCADOPAGO_PRUEBA=1` y sacar `PAGO_SIMULADO`.
4. En *Cuentas de prueba*, crear una que cobra y una que paga. En *Tu circuito*, tocar "Conectar MercadoPago" y autorizar con la que cobra, en una ventana de incógnito. Pagar la inscripción con la que paga, no con una cuenta real.

Con `WEB_URL` en `http://localhost`, MercadoPago no acepta la vuelta automática después de pagar: el jugador vuelve con el botón "Volver al sitio" del checkout. Con una dirección `https`, vuelve solo.

---

## 3. Generar el APK

Se genera con EAS ([decisión 036](decisiones/036-apk-con-eas.md)). Todo desde `apps/mobile`:

1. `npx eas-cli login`. El proyecto ya está creado en la cuenta `dundermifflinpruebas` (el `projectId` está en `app.json`): para generar el APK hay que ser miembro de esa cuenta.
2. **La URL de la API.** El `.env` no se sube a EAS, así que el APK no la toma de ahí: `npx eas-cli env:set --name EXPO_PUBLIC_API_URL --value http://<IP o dominio de la API>:3000 --environment preview --visibility plaintext`. Si la IP cambia, se vuelve a correr y se genera otro APK.
3. **Avisos push** ([decisión 047](decisiones/047-avisos-push.md)). Sin esto el APK anda igual, sin el aviso del fixture:
   - En [Firebase](https://console.firebase.google.com), creá un proyecto y agregale una app Android con el paquete `com.setpoint.app`. Bajá el `google-services.json`. No se commitea: está en el `.gitignore`.
   - Subilo como variable de tipo archivo: `npx eas-cli env:set --name GOOGLE_SERVICES_JSON --type file --value ./google-services.json --environment preview --visibility secret`.
   - En Firebase, *Configuración del proyecto → Cuentas de servicio*, generá una clave privada y cargala en EAS con `npx eas-cli credentials` (Android → *Google Service Account* → *FCM V1*).
4. `npx eas-cli build -p android --profile preview`. La primera vez pregunta si genera la clave para firmar el APK: decile que sí, y EAS la guarda. Al terminar, da el link para bajar el APK.

En Expo Go no anda ningún aviso: Expo Go para Android no trae un módulo nativo que `expo-notifications` carga al importarse. La app abre igual, con los avisos apagados. Los recordatorios andan en un APK sin Firebase; el aviso del fixture necesita Firebase.

---

## 4. Publicar

La versión publicada está separada en cuatro servicios ([decisión 086](decisiones/086-version-publicada.md)):

| | Dónde | Dirección |
|---|---|---|
| Web | Cloudflare Pages | https://setpoint.com.ar |
| API | Railway, con `apps/api/Dockerfile` | https://api.setpoint.com.ar |
| Base | Neon | — |
| Mails | Resend | `no-responder@setpoint.com.ar` |

Arranca sin datos de prueba: cada circuito se registra desde `/registro`. Railway y Cloudflare publican solos cada push a `main`.

Se configura una sola vez, en este orden:

1. **DNS en Cloudflare.** En Cloudflare, agregar el dominio `setpoint.com.ar` (plan Free) y copiar los dos servidores de nombres que da. En NIC.ar, en la delegación del dominio, reemplazar los servidores por esos dos. Puede tardar unas horas: Cloudflare avisa cuando el dominio queda activo.
2. **Base en Neon.** Crear el proyecto en la región AWS US East (la más cerca de Railway). Copiar la dirección de conexión **sin** *connection pooling*: la API es un solo proceso siempre prendido y no lo necesita.
3. **Mails en Resend.** En *Domains*, agregar `setpoint.com.ar` y cargar en Cloudflare los registros que pide (Resend puede cargarlos solo). Cuando el dominio figure verificado, crear una API key con permiso de envío.
4. **API en Railway.** *New project → Deploy from GitHub repo*, y elegir `setpoint`. En *Settings*: región US East, una sola réplica (el límite de pedidos vive en memoria, [decisión 052](decisiones/052-limite-de-pedidos.md)) y *Healthcheck path* `/api/salud`. En *Variables*:

   | Variable | Valor |
   |---|---|
   | `RAILWAY_DOCKERFILE_PATH` | `apps/api/Dockerfile` |
   | `DATABASE_URL` | La de Neon, del paso 2 |
   | `JWT_SECRET` | Una clave larga al azar: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
   | `WEB_URL` | `https://setpoint.com.ar` |
   | `API_URL_PUBLICA` | `https://api.setpoint.com.ar` |
   | `RESEND_API_KEY` | La API key de Resend, del paso 3 |
   | `CORREO_REMITENTE` | `Setpoint <no-responder@setpoint.com.ar>` |
   | `MERCADOPAGO_CLIENT_ID`, `MERCADOPAGO_CLIENT_SECRET` | Las de producción de la aplicación de MercadoPago, con `https://api.setpoint.com.ar/api/mercadopago/vuelta` como URL de redireccionamiento |
   | `CLAVE_TOKENS_MERCADOPAGO` | Una clave al azar, como la de `JWT_SECRET`. Guardarla también fuera de Railway: si se pierde, todas las organizaciones vuelven a conectar su cuenta |
   | `ANTHROPIC_API_KEY` | Para la importación de la planilla y los resultados desde los mensajes |

   Sin variables `SMTP_*`: Railway bloquea el SMTP saliente en su plan Hobby, y los mails salen por la API HTTP de Resend. Sin `PAGO_SIMULADO` ni `MERCADOPAGO_PRUEBA`: la versión publicada cobra de verdad ([decisiones 137](decisiones/137-cada-organizacion-cobra-con-su-mercadopago.md) y [138](decisiones/138-el-pago-simulado-se-activa-a-proposito.md)).

   En *Networking → Custom domain*, agregar `api.setpoint.com.ar`, y en Cloudflare cargar el registro CNAME que indica Railway, con el proxy apagado (nube gris).
5. **Web en Cloudflare Pages.** *Workers & Pages → Create → Pages → Connect to Git*, y elegir `setpoint`:
   - *Build command:* `npm ci -w apps/web -w packages/shared --ignore-scripts && npm run build -w apps/web`
   - *Build output directory:* `apps/web/dist`
   - *Variables:* `VITE_API_URL` = `https://api.setpoint.com.ar`, `NODE_VERSION` = `22` y `SKIP_DEPENDENCY_INSTALL` = `1` (el comando instala solo lo de la web, como el Dockerfile).

   En *Custom domains*, agregar `setpoint.com.ar`.

   La carpeta `functions/` de la raíz se publica sola con la web, sin configurar nada: es la función que arma la vista previa del link del torneo en WhatsApp, y lee la API del mismo `VITE_API_URL` ([decisión 144](decisiones/144-vista-previa-del-link-del-torneo.md)). Para probarla en local, con la API levantada: `npm run build -w apps/web && npx wrangler pages dev apps/web/dist --binding VITE_API_URL=http://localhost:3000`, y abrir `http://localhost:8788/inscripcion/<organización>/<torneo>`.

   Los encabezados de seguridad están en `apps/web/public/_headers`, y los de la entrega, en `apps/web/nginx.conf`. `Content-Security-Policy` dice qué puede cargar la página: si se suma un servicio de afuera o cambia la dirección de la API, hay que agregarlo en los dos, o el navegador lo bloquea.
6. **APK.** Desde `apps/mobile`: `npx eas-cli env:set --name EXPO_PUBLIC_API_URL --value https://api.setpoint.com.ar --environment production --visibility plaintext`, y para los avisos, el mismo `GOOGLE_SERVICES_JSON` del perfil de prueba con `--environment production`. Después, `npx eas-cli build -p android --profile production`. Este APK no acepta http ([decisión 048](decisiones/048-http-en-el-apk-de-prueba.md)).

**Para comprobar:** abrir https://setpoint.com.ar, registrar una organización y, desde la app, pedir un código con un email real.
