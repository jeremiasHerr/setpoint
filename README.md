# Setpoint

Setpoint es una plataforma para organizar circuitos amateur de tenis: torneos, inscripciones con cobro, resultados y ranking. Tiene una web para la organización, una app Android para los jugadores y páginas públicas que se abren sin cuenta.

Reemplaza lo que los circuitos hacen hoy con Excel y WhatsApp: el ranking en una planilla que actualiza una persona, los resultados perdidos entre mensajes y las inscripciones cobradas por transferencia y verificadas a mano.

Es multi-organización: cada circuito configura su formato, su calendario y su tabla de puntos. Se valida con POLENTA Team Tenis, un circuito real de Neuquén con 77 jugadores en dos categorías.

Versión publicada: https://setpoint.com.ar

---

## Qué hace

| Quién | Desde dónde | Para qué |
|---|---|---|
| La organización | Web | Importa su planilla, crea los torneos, sortea las zonas, carga los resultados y cierra cada torneo |
| El jugador | App Android o el link del torneo | Se inscribe y paga, anota la fecha de sus partidos, sigue su zona y su ranking, y se compara con sus rivales |
| Cualquiera | Link público, sin cuenta | Ve el ranking, las zonas, los cuadros y la ficha de cada jugador |

Un torneo pasa por cuatro momentos:

1. **Inscripción.** La organización publica el torneo y comparte el link. El jugador entra con su email y un código, sin contraseña, y paga con MercadoPago. El cupo se reserva antes de pagar; si está lleno, hay lista de espera.
2. **Zonas.** El sistema siembra por ranking y arma las zonas, por serpentina, en forma directa o por bombos, con sorteo automático, en pantalla o a mano. Los jugadores anotan la fecha de cada partido y la organización carga los resultados. Las posiciones y los desempates se calculan solos.
3. **Cuadros.** Al cerrar las zonas se arman el Campeonato y el cuadro consuelo, que avanzan con cada resultado.
4. **Cierre.** Cada jugador recibe los puntos de la instancia que alcanzó y el ranking se actualiza.

La IA hace dos cosas, siempre desde el servidor:

- **Importa la planilla** que el circuito ya usa, en Excel, CSV, PDF o texto pegado: jugadores, puntos, torneos del calendario y categorías, e incluso un torneo que ya se está jugando.
- **Lee los resultados** de los mensajes del grupo de WhatsApp, pegados como texto.

En los dos casos el código audita cada dato contra el original: lo que pasa los controles entra solo y la organización revisa lo dudoso. Zonas, desempates, cuadros y ranking no usan IA: son reglas fijas, calculadas con código testeado.

---

## Cómo está construido

```
   Web (React)                    App Android (Expo)
   organización y                 jugador
   páginas públicas
          \                          /
           API (Express + Prisma) ──── PostgreSQL
              |           |          |
         MercadoPago   Claude    Email (Resend o SMTP)
```

Monorepo con workspaces de npm, todo en TypeScript:

| Carpeta | Qué es | Tecnología |
|---|---|---|
| `apps/api` | API REST y tareas programadas, con un módulo por dominio | Express 5, Prisma 6, PostgreSQL |
| `apps/web` | Panel de la organización, inscripción y páginas públicas | React 19, Vite 8, Tailwind CSS 4, TanStack Query, React Router 7 |
| `apps/mobile` | App del jugador, instalable como APK | Expo SDK 58, React Native, Expo Router |
| `packages/shared` | Schemas de Zod, tipos y funciones que usan los tres | Zod 4 |
| `functions/` | Vista previa del link del torneo en WhatsApp | Cloudflare Pages Functions |
| `docs/` | Diseño, reglas del dominio y decisiones | Markdown |

Lo que define la arquitectura:

- **Aislamiento por organización.** Toda entidad del dominio lleva `organizacionId`. La cuenta (`Usuario`) y la ficha en un circuito (`Jugador`) son entidades separadas, así que una persona juega en varios circuitos con la misma cuenta.
- **La competencia es lógica pura.** El sorteo, las posiciones, los desempates y los cuadros viven en `apps/api/src/modules/competencia/`, sin acceso a la base y cubiertos por tests. La cascada de desempates es una lista ordenada de comparadores.
- **El ranking se calcula.** Cada torneo deja movimientos de puntos, uno por casillero del calendario. El ranking toma el más reciente de cada casillero y los suma, como el de la ATP, y cada punto se rastrea hasta su torneo.
- **Validación en el borde.** Los pedidos a la API, el webhook de MercadoPago y las respuestas de la IA se validan con los schemas de Zod que comparten la web y la app.
- **Cada circuito cobra en su cuenta.** La organización conecta su MercadoPago por OAuth y los tokens se guardan cifrados. El pago se confirma con el webhook, que es idempotente, y las inscripciones usan transacciones serializables para no sobrevender el cupo.
- **IA acotada.** Claude Haiku importa las planillas y Claude Sonnet lee los mensajes, solo desde el backend y con límites de pedidos por hora y de gasto diario por organización.
- **Jugadores sin contraseña.** El jugador entra con un código que llega a su email; la organización, con email y contraseña. La sesión es un JWT, y en el celular se guarda cifrada.

Dónde corre cada parte:

| | Entrega (`docker compose up`) | Versión publicada |
|---|---|---|
| Web | nginx | Cloudflare Pages |
| API | Node | Railway, con el mismo Dockerfile |
| Base | Postgres | Neon |
| Mails | Mailpit | Resend |
| Pagos | Simulados | MercadoPago de cada organización |

Las decisiones de diseño, con sus alternativas y lo que se resigna, están en [`docs/decisiones/`](docs/decisiones/).

---

## Levantar el proyecto

Solo hace falta Docker:

```bash
git clone https://github.com/jeremiasHerr/setpoint.git
cd setpoint
docker compose up --build
```

| | |
|---|---|
| Web | http://localhost:8080 |
| API | http://localhost:3000 |
| Mails | http://localhost:8025 |

La primera vez crea las tablas y carga datos de prueba; las siguientes conserva lo que se hizo. Para empezar de cero: `docker compose down -v`.

**Cuentas de prueba.** Organizadores, con la contraseña `organizador-de-prueba`: `organizador@polenta.example` y `organizador@valle.example`. Jugador, para la app: `martin.sanhueza@example.com`, que entra con un código. Los mails no salen a internet: se leen en Mailpit.

Sin configurar nada, el pago es simulado y la importación termina en error porque falta la clave de la IA. Para sumar la IA o el cobro real, copiar `.env.example` a `.env` en la raíz ([docs/11-publicar.md](docs/11-publicar.md)).

### Para desarrollar

Requiere Node.js 22.13 o superior y Docker.

```bash
npm install
cp apps/api/.env.example apps/api/.env
docker compose up -d db mailpit
npm run db:migrate -w apps/api       # crea las tablas
npm run db:seed -w apps/api          # datos de prueba
npm run dev                          # API en :3000 y web en :5173
```

Si quedó corriendo el compose completo, sus contenedores ocupan los puertos: `docker compose stop api web`. Sin `SMTP_HOST` en el `.env`, los mails se imprimen en la consola de la API.

`npm audit` reporta vulnerabilidades en el CLI de Prisma y en las herramientas de build de Expo, que no llegan a producción. No correr `npm audit fix --force`: rompe la alineación de versiones de Prisma y Expo.

### App móvil

La app corre en el celular y le habla a la API de la notebook.

```bash
cp apps/mobile/.env.example apps/mobile/.env
npm run dev -w apps/api
npm run dev -w apps/mobile           # Metro, con el QR
```

1. En `apps/mobile/.env`, `EXPO_PUBLIC_API_URL` es la API vista desde el celular: `http://<IP de la notebook>:3000`, con la IP que da `ipconfig`. En el emulador de Android, `http://10.0.2.2:3000`. Si cambia, reiniciar con `npx expo start --clear` desde `apps/mobile`.
2. Con el celular en la misma Wi-Fi, escanear el QR con Expo Go para el SDK 58. Si el del Play Store todavía no lo soporta, desinstalarlo e instalar [Expo-Go-58.0.4.apk](https://github.com/expo/expo-go-releases/releases/download/Expo-Go-58.0.4/Expo-Go-58.0.4.apk).
3. Si no conecta, revisar la IP, que la Wi-Fi esté marcada como red privada y que el firewall de Windows deje entrar a Node.
4. Ingresar con `martin.sanhueza@example.com`. El código llega a Mailpit, con `SMTP_HOST=localhost` en `apps/api/.env`, o a la consola de la API.

En Expo Go no andan los avisos; se prueban con el APK, que se genera con EAS ([docs/11-publicar.md](docs/11-publicar.md)).

---

## Tests

```bash
npm test
```

Los tests están en `apps/api/tests`, con Vitest. Los `*.base.test.ts` corren de a uno contra el Postgres del compose (`docker compose up -d db`), porque las inscripciones usan transacciones serializables, y se saltean si la base no está.

---

## Documentación

| Documento | Contenido |
|---|---|
| [Resumen](docs/00-resumen.md) | El proyecto en dos minutos |
| [Estado y decisiones](docs/README.md) | Índice completo, decisiones abiertas y resueltas, riesgos |
| [Visión](docs/01-vision.md) | Problema y competencia |
| [Dominio](docs/02-dominio.md) | Reglas del circuito: formato, desempates, ranking |
| [Flujo de la organización](docs/03-flujo-organizacion.md) | La web |
| [Flujo del jugador](docs/04-flujo-jugador.md) | La app |
| [Pagos](docs/05-pagos.md) | MercadoPago |
| [IA](docs/06-ia.md) | La importación de la planilla y los resultados desde los mensajes |
| [Configurabilidad](docs/07-configurabilidad.md) | Qué se parametriza y qué queda fijo |
| [Repositorio](docs/08-repositorio.md) | Estructura, ramas y forma de trabajo |
| [Configurar y publicar](docs/11-publicar.md) | Variables, MercadoPago, APK y versión publicada |
| [Diseño](docs/design.md) | Sistema visual |
| [Decisiones](docs/decisiones/) | Una por archivo: contexto, opciones, por qué y qué se resigna |

---

## Equipo

Jeremías Herrera, Tomás Mengón y Dana García. Trabajo Final de la Tecnicatura Universitaria en Desarrollo Web, Facultad de Informática, Universidad Nacional del Comahue, 2026.

Cómo trabajamos: [`CONTRIBUTING.md`](CONTRIBUTING.md).
