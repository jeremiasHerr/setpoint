# Flujo de la organización (web)

> Reglas de negocio en [02-dominio.md](02-dominio.md). Los términos de la interfaz ("torneo del calendario", "edición", "cuadro consuelo") y su equivalencia con el código están en [02](02-dominio.md) §0.

---

## 1. Roles y entidades

### Con cuenta de usuario

| Rol | Accede desde | Responsabilidad |
|---|---|---|
| **Organización** | Web | Padrón, torneos, sorteo, resultados, cierre |
| **Jugador** | App móvil, y web por link | Se inscribe y paga, coordina fechas y consulta. Entra con su email y un código, sin contraseña ([04](04-flujo-jugador.md) §5) |

Solo dos roles con autenticación. La organización, a su vez, puede tener varias cuentas ([decisión 227](decisiones/227-colaboradores-que-gestionan-torneos.md)):

| | Quién es | Qué puede hacer |
|---|---|---|
| **Titular** | Quien registró el circuito. Uno solo | Todo |
| **Colaborador** | A quien el titular invita por email, hasta 10 | Los torneos: crearlos, publicarlos, inscripciones, sorteo, tablero, resultados y cierre. No Mercado Pago, *Tu circuito*, *Jugadores* ni otros colaboradores |

En el resto de este documento, "la organización" es cualquiera de los dos si se habla de un torneo, y el titular si se habla del circuito o del padrón.

### Sin cuenta

| Entidad | Qué es |
|---|---|
| **Club / sede** | Dirección y canchas. Dato, no usuario |
| **Jugador (perfil de padrón)** | La persona en el padrón. Existe antes de que la persona tenga cuenta, y se vincula a ella en su primera inscripción |

El sistema es **multi-organización**: `organizacion_id` es la clave de aislamiento de torneos, categorías, rankings, padrón y liquidaciones. Debe estar en el schema desde el primer día.

Un club puede alojar torneos de circuitos distintos, y una organización rota entre varios clubes.

---

## 2. Ciclo de vida del torneo

```
borrador → publicado → inscripciones_cerradas → zonas_generadas
        → grupos_en_curso → eliminatorias → finalizado
```

| Estado | Se entra cuando | Qué se puede hacer |
|---|---|---|
| `borrador` | Se crea el torneo | Editar todo. No visible |
| `publicado` | La organización lo publica | Inscripciones abiertas. Se sigue editando, salvo las categorías |
| `inscripciones_cerradas` | La organización cierra la inscripción de la categoría (§7). Hoy no se cierra sola al llenarse el cupo ni al vencer la fecha | Sortear las zonas. Hasta el sorteo, dar de baja e inscribir a mano, y la lista de espera sigue cubriendo lugares ([decisión 077](decisiones/077-baja-hasta-el-sorteo.md)) |
| `zonas_generadas` | Se confirma el sorteo, antes de la fecha de inicio | Comunicar grupos y plazos. Cargar los partidos que se adelanten |
| `grupos_en_curso` | Llega la fecha de inicio: arranca el plazo de 3 semanas. Lo cambia una tarea de la API que revisa cada hora; si el sorteo se confirma después de esa fecha, entra directo ([decisión 029](decisiones/029-grupos-en-curso.md)) | Cargar resultados de zona |
| `eliminatorias` | Cierran todas las zonas | El cuadro principal y, si hay, el consuelo en juego, con el plazo por ronda del torneo. En la interfaz: "cuadros" |
| `finalizado` | La organización cierra el torneo, con ambos campeones definidos (§12) | Se impactan los puntos. Solo se corrigen resultados, y los puntos se recalculan ([decisión 055](decisiones/055-correccion-despues-del-cierre.md)) |

**Las pantallas del torneo comparten una franja** debajo del encabezado, con el nombre de la edición, su estado y las pestañas Inscripciones, Zonas, Tablero, Resultados y Cierre ([decisión 095](decisiones/095-navegacion-del-torneo.md)). Cada pestaña se abre desde el estado en que tiene sentido: Zonas con la inscripción cerrada, Tablero y Resultados desde el sorteo confirmado (también con el torneo cerrado, para corregir), y Cierre con los campeones definidos. Las demás se ven apagadas y, al tocarlas, dicen por qué y llevan a lo que hay que hacer antes. Si se entra igual, por un link guardado, la pantalla dice qué falta y da el botón para hacerlo, sin los controles que todavía no se pueden usar. La franja ofrece *Editar el torneo*, con el engranaje de la derecha ([decisión 219](decisiones/219-iconos-en-los-botones.md)), en cualquier etapa: entero mientras la convocatoria tiene la inscripción abierta, y después solo lo que todavía se puede cambiar ([decisión 215](decisiones/215-editar-el-torneo-despues-del-cierre.md)). Lo calcula `GET /api/organizaciones/:slug/torneos/:id/navegacion`. Arriba, las migas vuelven al inicio, y desde *Editar el torneo* a la categoría desde la que se llegó ([decisión 100](decisiones/100-migas-de-pan.md)).

> **Nota:** a diferencia de versiones anteriores, la organización **no paga** por publicar un torneo. El modelo de ingresos del circuito son las inscripciones de los jugadores.

---

## 3. Alta de la organización

Registro con email y contraseña, en dos pasos ([decisión 087](decisiones/087-verificar-el-email-al-registrarse.md)): con los datos del formulario, `POST /api/auth/registro/codigo` manda un código de 6 dígitos al email, o responde `EMAIL_EN_USO` si ya tiene cuenta; con los mismos datos y el código, `POST /api/auth/registro` crea la organización. Sin el código no se crea nada. En una sola transacción se crean:

- La **organización**, con un slug único derivado de su nombre (`polenta`, `polenta-2`, …) y con `usa_ranking` apagado. El slug es la dirección de su página pública, `setpoint.com.ar/polenta`, y por eso no puede ser el nombre de una pantalla de la web ([decisión 226](decisiones/226-la-pagina-del-circuito.md))
- El **usuario administrador**, que guarda el email y la contraseña. La organización no tiene credenciales propias: se accede a ella a través de sus administradores (`AdminOrganizacion`), lo que permite sumar más adelante a otros miembros del comité sin compartir una contraseña
- El vínculo entre los dos

La respuesta incluye un token de sesión (JWT), así la organización queda ingresada sin pasar por la pantalla de ingreso.

**Ingreso** (`POST /api/auth/ingreso`): email y contraseña del administrador. Devuelve lo mismo que el registro. Si el email no existe o la contraseña no coincide, la respuesta es la misma (`CREDENCIALES_INVALIDAS`), para no revelar qué emails tienen cuenta. Si el usuario administra más de una organización, entra a la más antigua ([decisión 002](decisiones/002-organizacion-al-ingresar.md)).

**Por qué arranca sin ranking.** Es la puerta de entrada al producto: se puede publicar un torneo suelto sin configurar nada, y el ranking se activa después ([07-configurabilidad.md](07-configurabilidad.md) §1).

**El registro no configura el circuito.** Pide solo lo necesario para entrar: nombre del circuito, nombre y apellido de quien lo administra, cada uno en su campo ([decisión 211](decisiones/211-el-registro-pide-el-apellido-aparte.md)), email y contraseña. Las categorías, el calendario y la tabla de puntos se configuran después, por uno de dos caminos:

| Camino | Para quién | Cómo |
|---|---|---|
| **Importar la planilla** | Un circuito que ya existe, con rankings en Excel | La importación detecta las categorías y los torneos del calendario en la planilla y los crea al confirmar ([07](07-configurabilidad.md) §1.1). El circuito queda configurado con solo subir el archivo. *Pendiente de código* |
| **Configurarlo a mano** en *Tu circuito* | Un circuito nuevo, o quien prefiera hacerlo así | Lo de abajo |

> **Por qué así.** Pedir la configuración en el registro obliga a entender "etapas" y "casilleros" antes de ver el producto, y a tipear lo que la planilla ya tiene. Desde la devolución del 25% ([devolucion-25.md](devolucion-25.md), cambio E) la planilla es la fuente: quien tiene datos previos no configura nada a mano.

**Primeros pasos** ([devolucion-25.md](devolucion-25.md), cambio H; [decisión 134](decisiones/134-primeros-pasos-y-ayuda-en-contexto.md)). El inicio del organizador muestra una tarjeta con tres pasos que se tildan solos al cumplirse: *Importá tus jugadores · Creá tu primer torneo · Compartí el link de inscripción*. El tercero se tilda con la primera inscripción pagada, que prueba que el link llegó. Con los tres hechos, la tarjeta no se muestra. Se eligió esto en lugar de un tutorial que resalta pasos en pantalla, que es caro de hacer y la gente lo saltea. El resto de la ayuda va **en contexto**: el texto que explica algo aparece junto a lo que explica, no en una pantalla aparte.

**El inicio con torneos.** Agrupa los torneos por momento: en juego, para sortear, con la inscripción abierta, en borrador y terminados. Desde que se publica, cada categoría tiene su propia tarjeta ([decisión 026](decisiones/026-una-tarjeta-por-categoria-en-el-inicio.md)), porque cierra la inscripción y se sortea por separado; los borradores van uno por convocatoria.

- Las categorías con la inscripción abierta llevan a su pantalla Inscripciones (§7). Mientras toda la convocatoria tiene la inscripción abierta, un engranaje arriba a la derecha abre *Editar el torneo* ([decisión 101](decisiones/101-engranaje-para-editar.md)).
- Mientras nadie pagó, un tachito al lado del engranaje borra la categoría de la tarjeta, después de un modal que dice lo que se pierde; en un borrador, borra el borrador entero. Con un pago, aunque esté pendiente, o con partidos, no aparece ([decisión 189](decisiones/189-borrar-un-torneo-sin-pagos.md)).
- Las que cerraron y todavía no se sortearon van en "Para sortear", con "Sortear zonas" como acción principal. No van en "Necesita tu atención": ese bloque es rojo, y el rojo solo significa vencimiento.
- Con el sorteo confirmado, y hasta que se cierra, la categoría va en "En juego": la fase, los partidos jugados y los vencidos, qué se está jugando y hasta cuándo, y "Ver tablero" (F15). Los vencidos y el plazo salen de la misma cuenta que el tablero ([decisión 080](decisiones/080-torneos-en-juego-y-terminados-en-el-inicio.md)).
- Cerrado el torneo (F16), va en "Terminados", de la que se cerró último a la primera, con la fecha del cierre, el campeón del cuadro principal y los jugadores. Cada fila lleva al cierre. Se ven las últimas 5 y el resto se despliega en la misma tabla.
- "Necesita tu atención" junta los partidos vencidos, que llevan al tablero para resolverlos, y las inscripciones que siguen abiertas con su fecha de cierre pasada, que llevan a Inscripciones para cerrarlas. Si los que pagaron no alcanzan para las zonas no se puede cerrar ([decisión 025](decisiones/025-no-se-cierra-sin-inscriptos-para-las-zonas.md)): el aviso dice cuántos faltan y lleva a **Cambiar las fechas**. El bloque es rojo solo si hay partidos vencidos; el aviso de la inscripción lleva el punto noche.
- Una fecha que ya pasó no se escribe en presente en las tarjetas: "Tenía que cerrar el 13 nov · tenía que empezar el 16 nov".
- Una categoría con la inscripción abierta que cierra en 3 días o menos sin los pagos para sortear las zonas (3 por zona) aparece en "Faltan inscriptos para sortear", sin rojo, con "Copiar link" para mandarlo de nuevo al grupo ([decisión 125](decisiones/125-aviso-de-pocos-inscriptos.md)).

Después del alta, y en cualquier momento, se configura:

- Nombre del circuito y datos de contacto
- **Categorías propias** (en POLENTA: Segunda y Tercera)
- **Torneos del calendario** (`Etapa` en código; en POLENTA: Primavera, Verano, Pretemporada, Otoño, Invierno) — definen los casilleros del ranking
- Tabla de puntos por instancia
- Nombre del cuadro consuelo (por defecto, "cuadro consuelo"; en POLENTA, "Complementaria"). *Pendiente de código*
- Clubes con los que trabaja

Todo menos los clubes se edita en la pantalla *Tu circuito*, que se guarda sola: cada cambio se envía un momento después de dejar de escribir (`PUT /api/organizaciones/:slug/circuito`, solo para el titular). El PUT recibe la configuración completa y la deja tal cual llega.

**La cuenta de MercadoPago** también está en *Tu circuito*, en "Cobrar con Mercado Pago", pero no se guarda con el resto: conectar y desconectar son acciones ([decisión 137](decisiones/137-cada-organizacion-cobra-con-su-mercadopago.md)). El título lleva el logo oficial, del kit de marca de Mercado Pago, sin editar. Antes de conectar, la sección dice qué hace Setpoint con la cuenta, porque Mercado Pago muestra permisos más amplios que los que usa, y que Mercado Pago cobra su comisión y acredita la plata en el plazo que elige la cuenta.

| Ruta | Qué hace |
|---|---|
| `POST /api/organizaciones/:slug/mercadopago` | Devuelve el link de autorización de MercadoPago, con un `state` y PKCE. La web lleva ahí a la organización |
| `GET /api/mercadopago/vuelta` | Adonde vuelve la organización. Canjea el código, guarda los tokens cifrados y redirige a `/circuito?mercadopago=` con el resultado: `conectada`, `cancelada`, `vencida`, `otra-cuenta-con-pagos` o `error` |
| `DELETE /api/organizaciones/:slug/mercadopago` | Desconecta la cuenta. Con pagos en curso responde `PAGOS_EN_CURSO` |

Sin cuenta conectada, la sección lo dice y solo se publican torneos gratis. Con `PAGO_SIMULADO=1` dice que el pago es simulado y no ofrece conectar ([decisión 138](decisiones/138-el-pago-simulado-se-activa-a-proposito.md)).

**Los colaboradores** se suman en *Tu circuito*, en "Quiénes organizan con vos", y tampoco son parte del guardado automático ([decisión 227](decisiones/227-colaboradores-que-gestionan-torneos.md)). El titular escribe un email y a esa persona le llega un link a `/ingresar/invitacion/:codigo`, que vale 7 días y sirve una vez. Si no tiene cuenta deja su nombre, su apellido y una contraseña; si ya juega en Setpoint, solo elige la contraseña; si ya tiene una, pone la suya. Al aceptar entra al inicio, con un menú que solo tiene *Inicio*. Lo que es del titular le responde `SOLO_TITULAR` (403); a quien se saca del circuito, `SIN_PERMISO` desde el pedido siguiente.

| Ruta | Qué hace |
|---|---|
| `GET /api/organizaciones/:slug/colaboradores` | Los colaboradores y las invitaciones sin aceptar. Esta y las tres que siguen son del titular, y devuelven la lista como quedó |
| `POST /api/organizaciones/:slug/colaboradores` | Invita un email, o le manda un link nuevo. `YA_ADMINISTRA`, `ADMINISTRA_OTRO_CIRCUITO`, `DEMASIADOS_COLABORADORES` o `TOPE_DE_CORREOS` si no se puede |
| `DELETE /api/organizaciones/:slug/colaboradores/invitaciones/:id` | Cancela una invitación |
| `DELETE /api/organizaciones/:slug/colaboradores/:id` | Saca a un colaborador. Su cuenta y lo que cargó quedan |
| `GET /api/auth/invitacion/:codigo` | De qué circuito es la invitación, para qué email y qué le falta a su cuenta. Sin sesión, como la que sigue |
| `POST /api/auth/invitacion/:codigo` | La acepta y devuelve la sesión, como el ingreso |

**Las categorías y los torneos del calendario que se quitan se desactivan, no se borran** (`activa = false`). Una categoría puede tener torneos y jugadores apuntándole, y una etapa, torneos y movimientos de ranking; borrarlas rompería el historial o directamente fallaría por las claves foráneas. Si el nombre vuelve a agregarse, se reactiva la misma fila, con su historial. El orden de la lista define `orden`: para las etapas, es el orden del calendario.

---

## 4. Alta de clubes y canchas

Nombre, dirección y canchas con superficie. Alta de datos, sin usuario asociado.

Para las fases eliminatorias, el torneo declara su **sede designada**, y el club se elige entre estos en *Nuevo torneo*, en «Dónde se juega» (§6). En fase de grupos no hace falta: cada partido se juega donde acuerden los jugadores.

---

## 5. Gestión del padrón

La organización es dueña de su padrón. En modo `cerrada` —el que usa POLENTA— es además la única vía de alta; en modo `abierta` los jugadores se agregan solos al inscribirse ([07-configurabilidad.md](07-configurabilidad.md) §2.6). En todos los modos, la organización puede:

- Alta manual de jugadores
- **Importación desde planilla**, automática por excepción: se importa solo lo que pasa todos los controles, y la organización revisa lo dudoso ([06-ia.md](06-ia.md) §1)
- Asignación y reasignación de categoría
- Baja o desactivación
- **Compartir el link personal** de cada jugador y generar uno nuevo
- **Ver las vinculaciones nuevas, revisar las dudosas y desvincular perfiles**

En el caso de validación, el padrón de POLENTA tiene 77 jugadores en 2 categorías.

**Link personal** ([decisión 050](decisiones/050-link-personal-de-inscripcion.md)). En el menú de cada fila, "Compartir link" abre WhatsApp con el mensaje armado (*"Hola Lucas, inscribite al Primavera 26 desde acá: …"*): en el chat del jugador si tiene teléfono, o para elegir el contacto si no. También "Copiar link" y "Generar link nuevo", que deja sin efecto el anterior. Quien entra por su link verifica su email con un código y queda vinculado sin buscarse. Es lo que cierra el hueco de la primera vez: el perfil lo elige la organización. Para POLENTA, conviene mandarlos antes del primer torneo.

**Vinculaciones** ([decisión 051](decisiones/051-vinculacion-con-el-padron.md)). El jugador verifica su email con un código y vincula su perfil al inscribirse por primera vez, sin pasar por la organización. **La organización no toca la identidad de nadie** (el email y el nombre de la persona son de ella); decide sobre su padrón: de qué persona es cada perfil.

- **Vinculaciones nuevas:** el filtro "Nuevas" del padrón las junta desde la última visita de cada administrador, con cómo se hizo cada una (link personal, búsqueda o "¿Sos…?") y cuándo. No frenan nada. La visita se guarda en la base al abrir el padrón ([decisión 083](decisiones/083-ultima-visita-al-padron.md)).
- **Para revisar** quedan dos casos, y en los dos la inscripción sigue en pie. *Posible homónimo:* alguien eligió un perfil con otro igual o parecido en la categoría; desde *Revisar vinculación* la organización confirma, pasa la inscripción al otro perfil o da de alta a la persona como jugador nuevo. *Perfil reclamado:* otra cuenta tocó "Avisarle a la organización" sobre un perfil vinculado; la organización decide de quién es el perfil y qué pasa con las inscripciones que pagó la cuenta que lo tenía. Cada caso aparece en el padrón con la marca "para revisar", que lleva a *Revisar vinculación*, y el filtro "Para revisar" los junta. *Pendiente:* la marca en el Inicio y en Inscripciones.
- **Desvincular:** la sección Vinculación del panel de cada jugador muestra el email de su cuenta, cuándo y cómo se vinculó y sus inscripciones en curso, y permite desvincularlo. El perfil queda libre para que lo reclame su dueño; no se toca el email ni la cuenta de nadie ([decisión 007](decisiones/007-vinculacion-de-cuentas-en-f02.md)).
- **Unir un repetido:** en el menú de cada fila, «Unir con otro jugador» pasa a ese jugador las inscripciones, los partidos y los puntos de otro del padrón y borra al otro. Se elige con cuál de los dos nombres queda, el modal dice lo que va a pasar con los números reales, y no se puede unir a quienes están en el mismo torneo, jugaron entre ellos, tienen cuentas distintas o una vinculación para revisar ([decisión 187](decisiones/187-unir-jugadores-repetidos.md)).
- **Corregir los puntos:** con ranking, el panel de cada jugador muestra sus casilleros en su categoría, con de dónde salió cada uno. Los que vinieron de la planilla y los vacíos se corrigen ahí, de a uno; los de un torneo jugado en Setpoint, desde su resultado. La corrección vale hasta que ese torneo del calendario se juegue en Setpoint ([decisión 212](decisiones/212-corregir-los-puntos-importados.md)).
- **El DNI** puede quedar como dato opcional del perfil, si la organización lo necesita por otro motivo (un seguro, por ejemplo). No identifica a nadie ni se usa en la inscripción ([decisión 049](decisiones/049-identidad-e-ingreso-con-codigo.md)).

### API del padrón

Todos exigen sesión y solo responden al titular de esa organización. La lista es la excepción: un colaborador la usa para inscribir a mano, y la recibe sin teléfonos, emails ni vinculaciones ([decisión 227](decisiones/227-colaboradores-que-gestionan-torneos.md)).

| Endpoint | Qué hace |
|---|---|
| `GET /api/organizaciones/:slug/jugadores` | Devuelve el padrón completo, ordenado por apellido. Cada fila trae categoría, puntos, puesto y partidos jugados |
| `POST /api/organizaciones/:slug/jugadores` | Alta manual: nombre, apellido, categoría y teléfono opcional |
| `PATCH /api/organizaciones/:slug/jugadores/:id` | Edita solo los campos que llegan. Sirve también para reasignar la categoría y para la baja |
| `GET /api/organizaciones/:slug/jugadores/:id/unir/:otroId` | Simula unir a un repetido con el jugador, sin escribir: qué pasa y qué lo impide ([decisión 187](decisiones/187-unir-jugadores-repetidos.md)) |
| `POST /api/organizaciones/:slug/jugadores/:id/unir` | Une al repetido (`otroId`) con el jugador, con `nombreDe`: `este` u `otro` |
| `GET /api/organizaciones/:slug/jugadores/:id/casilleros` | Sus casilleros en su categoría, con el origen de cada uno y si se puede corregir ([decisión 212](decisiones/212-corregir-los-puntos-importados.md)) |
| `PUT /api/organizaciones/:slug/jugadores/:id/casilleros/:etapaId` | Corrige un casillero con `{ puntos }`. `CASILLERO_DE_TORNEO` si salió de un torneo jugado en Setpoint |
| `POST /api/organizaciones/:slug/jugadores/visita` | Guarda que el administrador abrió el padrón y devuelve su visita anterior, para "Nuevas" ([decisión 083](decisiones/083-ultima-visita-al-padron.md)) |

**El padrón viaja entero.** Filtrar por categoría (o a los que no tienen ninguna, [decisión 147](decisiones/147-jugadores-sin-categoria-en-el-padron.md)) y buscar por nombre o apellido se resuelve en la pantalla: con padrones de decenas de jugadores no se justifica paginar.

**Un jugador nuevo entra con 0 puntos porque no se le crea ningún movimiento de ranking**, no porque se le cargue un cero. Figura en el ranking de su categoría desde el alta.

**La baja desactiva, no borra** (`activo = false`). El jugador tiene partidos, inscripciones y movimientos de ranking que son historial del circuito. De baja deja de tener puesto en el ranking y los demás suben; reactivarlo lo devuelve con sus puntos.

**Los puntos y el puesto se calculan en cada consulta** a partir de los movimientos, por casillero con reemplazo ([decisión 001](decisiones/001-calculo-del-ranking.md)). Los empatados comparten puesto.

**Cambio de categoría — provisorio.** El ranking de una categoría lista a los jugadores que hoy están en ella y suma solo los movimientos de esa categoría. Quien pasa de Tercera a Segunda aparece en Segunda con 0 puntos; sus movimientos de Tercera quedan guardados y vuelven a contar si regresa. Es lo mínimo que no pierde información mientras el organizador no responda qué corresponde (decisión abierta 7 del [README](README.md)).

**El teléfono solo sale por estos endpoints.** Ninguna respuesta pública lo incluye.

### Importar un torneo en curso (F03)

La pantalla dice qué se importa: desde el Inicio o *Nuevo torneo* (`?para=torneo`) y cuando lo leído son solo zonas, las migas son «Inicio › Importar un torneo que ya empezó» y el menú marca Inicio; con un ranking o un lote mixto, «Jugadores › Importar planilla».

Si el circuito ya está jugando un torneo, además del ranking se sube el PDF de sus zonas ([06-ia.md](06-ia.md) §1). La revisión de cada torneo abre con la caja «Antes de crearlo», que junta todo lo que falta (la categoría, a quién corresponde cada jugador, hasta cuándo se juegan las zonas) y lleva al campo de cada cosa ([decisión 170](decisiones/170-destrabar-el-torneo-importado.md)). Sigue la configuración, con el panel «Cómo queda» al lado y las fechas de las rondas debajo de «Las zonas se juegan hasta…»; si la planilla no dice la categoría o el torneo del calendario, se eligen ahí, y si ya existe un torneo con esa edición y categoría la tarjeta lo dice, lo abre en su tablero y no deja crear otro. Los jugadores que no se emparejaron solos se confirman con las mismas tarjetas que en la revisión del ranking (con su categoría, último torneo y puntos), o todos juntos con «Son todos nuevos». Una fila de pastillas muestra todas las zonas («A · 6 de 6 · entra sola», «F · para revisar») y lleva a su matriz; las zonas se pliegan, y en el celular empiezan todas plegadas, con «Ver solo lo marcado». Cada zona separa «Para que sepas» (lo que se guarda distinto de la planilla) de «Para cargar después» (los partidos que quedan sin resultado). Si quedan partidos sin resultado, pide «Las zonas se juegan hasta…». Al confirmar, en la misma transacción que el ranking, se crea el torneo en grupos en curso, con sus inscriptos, zonas y resultados, y se sigue desde el tablero ([decisión 165](decisiones/165-importar-un-torneo-en-curso.md)).

**Al terminar una importación con puntos**, el título dice «Tu ranking de Tercera ya está en Setpoint» y la tarjeta noche resume lo que entró: cuántos jugadores, una marca por cada uno (lima los nuevos, pizarra los que ya estaban), los torneos del calendario, los casilleros cargados y el ranking encendido. Debajo, «Compará con tu planilla» muestra el ranking como quedó, con la fila de la planilla de cada jugador a la izquierda («Renglón» en un PDF o un texto pegado), los primeros 8 y «Ver los N». Al costado, «Copiar el link del ranking» y «Lo que sigue»: importar la planilla de una categoría sin puntos, o ver el padrón, y crear un torneo. Deshacer va al final, a todo el ancho, con lo que borra ([decisión 208](decisiones/208-el-final-de-la-importacion-se-puede-comprobar.md)).

**Al terminar una importación que creó un torneo en curso**, el título dice «Primavera 2026 · Segunda ya está en Setpoint» (con varios, «Tus 2 torneos ya están en Setpoint», y un botón por torneo para elegirlo). La tarjeta noche dice cuántos partidos de zona entraron con su resultado, con una marca por partido en un bloque por zona (papel los que tienen resultado, punteada los que faltan) y hasta cuándo se juegan los que faltan; debajo, los inscriptos y los nuevos en el padrón, las zonas y quiénes pasan al Campeonato, y cuántas zonas quedaron distintas del PDF. «Compará con tu PDF» muestra cada zona como quedó, con un botón por zona, el puesto que tenía en el PDF a la izquierda y los totales del PDF debajo de los del sistema cuando no coinciden; abre en la primera zona con un jugador que cambia de puesto y dice por qué, con la misma frase del tablero. Al costado, «Abrir el tablero», «Copiar el link del torneo en vivo» y «Lo que sigue»: cargarles el email a los nuevos e importar otro torneo, o la planilla de una categoría sin puntos. Deshacer va al final, con lo que borra ([decisión 209](decisiones/209-el-final-del-torneo-importado-se-compara-con-el-pdf.md)). En un lote mixto manda el final del ranking, y debajo van, por cada torneo creado, su tarjeta con sus cifras ([decisión 171](decisiones/171-historial-de-importaciones.md)) y su comparación con el PDF.

**Deshacer** borra también los torneos creados, si nadie los tocó después: un resultado cargado, una fecha coordinada, un pago real o el cierre de zonas hacen que el torneo quede. El resultado nombra los torneos borrados y los que quedaron, con el motivo. Antes de confirmar, el modal dice qué se borra y qué queda, con una simulación que no escribe nada: «Se borran: Verano 2026 · Segunda, 31 jugadores y 26 casilleros. Queda: Verano 2026 · Tercera, porque ya se cerraron las zonas». Si la simulación falla, el modal dice lo general y deja deshacer igual.

**El historial.** Al final de *Jugadores*, la sección «Importaciones» lista las últimas 10, con la fecha, los archivos, lo que creó, su estado y «Abrir» para volver a ella y deshacerla. Sin importaciones, no aparece. Las que no dejaron nada en el circuito (en revisión, descartadas, con error y deshechas) tienen una X al lado de «Abrir» que las borra de la lista, y «Limpiar el historial», arriba a la derecha, las borra todas juntas; la que está en revisión y la limpieza piden confirmar con un modal. Las confirmadas y aplicadas no se borran: sin su fila no se podrían deshacer ([decisión 203](decisiones/203-limpiar-el-historial-de-importaciones.md)).

### API de la importación desde planilla (F03)

Mismas reglas de acceso que el padrón. El diseño de la extracción está en [06-ia.md](06-ia.md) §1.

| Endpoint | Qué hace |
|---|---|
| `POST /api/organizaciones/:slug/importaciones` | Multipart con `archivos` (`.xlsx`, `.xls`, `.csv` o `.pdf` con texto, hasta 10 de 2 MB), `texto` (el ranking pegado, hasta 50.000 caracteres; va como un archivo más del lote) y `categoria` (por nombre). Tiene que venir al menos un archivo o el texto ([decisión 141](decisiones/141-pdf-y-texto-pegado-en-la-importacion.md)). Procesa la planilla con IA y devuelve la propuesta en estado `PROCESADO`, o `ERROR` con el motivo. Tarda unos 20 segundos |
| `GET /api/organizaciones/:slug/importaciones` | Las últimas 10 de la organización, de la más nueva a la más vieja: `id`, `creadoEn`, `archivoNombre`, `estado` (`en_revision`, `aplicada`, `confirmada`, `deshecha`, `descartada` o `con_error`) y lo que creó y todavía existe (`jugadores`, `movimientos`, `torneos`) ([decisión 171](decisiones/171-historial-de-importaciones.md)) |
| `DELETE /api/organizaciones/:slug/importaciones` | Borra todas las de la organización que no dejaron nada en el circuito: las que nunca se aplicaron y las deshechas, también las que no entran entre las últimas 10. Devuelve `{ borradas }` ([decisión 203](decisiones/203-limpiar-el-historial-de-importaciones.md)) |
| `DELETE /api/organizaciones/:slug/importaciones/:id` | Borra una de esas. `409 IMPORTACION_CON_EFECTO` si está aplicada o confirmada y no se deshizo. Responde `204` |
| `GET /api/organizaciones/:slug/importaciones/:id` | Propuesta, problemas de la auditoría y conteos (existentes, nuevos, dudosos, con problemas). `torneosCreados` trae las cifras de cada torneo (`inscriptos`, `conResultado`, `paraJugar`, `fechaLimite`, `jugadoresNuevos`), su formato (`clasificanPorGrupo`, `completarCampeonato`) y `hojaId`, la hoja del PDF de la que salió ([decisión 209](decisiones/209-el-final-del-torneo-importado-se-compara-con-el-pdf.md)), y `movimientos`, los casilleros que cargó y siguen en el ranking. Cada fila aplicada trae `jugador`: el id del jugador que quedó en ella y si lo dio de alta esta importación ([decisión 208](decisiones/208-el-final-de-la-importacion-se-puede-comprobar.md)). Cada fila dice si se importa sola o por qué va a revisión, y si ya se aplicó; el lote, cuántas son seguras y cuántas van a revisión |
| `POST /api/organizaciones/:slug/importaciones/:id/aplicar` | Confirma lo que se crea en el circuito (categorías, torneos del calendario, encender el ranking) y la categoría de las hojas que no la decían, y aplica las filas seguras. Si no hay nada de eso que preguntar, la subida lo hace sola ([decisión 118](decisiones/118-importacion-por-excepcion.md)) |
| `POST /api/organizaciones/:slug/importaciones/:id/confirmar` | Una decisión por cada fila a revisar: `vincular` con un jugador del padrón, `crear` uno nuevo o `excluir`. Las seguras no llevan decisión: si todavía no se aplicaron, se aplican en la misma transacción. Deja la importación `CONFIRMADO` |
| `GET /api/organizaciones/:slug/importaciones/:id/deshacer` | Simula deshacer sin escribir nada y devuelve lo mismo que devolvería: torneos que se borran, torneos que quedan con su motivo, jugadores y movimientos que se borran, jugadores que quedan. `409 IMPORTACION_NO_APLICADA` si no hay nada que deshacer ([decisión 171](decisiones/171-historial-de-importaciones.md)) |
| `POST /api/organizaciones/:slug/importaciones/:id/deshacer` | Borra los movimientos de la importación, los torneos que creó si no tuvieron actividad después, y los jugadores que creó, salvo los que ya tienen una cuenta, inscripciones, partidos o puntos de otro origen. Los torneos con actividad quedan, y la respuesta dice cuáles y por qué ([decisión 165](decisiones/165-importar-un-torneo-en-curso.md)). Lo que se creó en el circuito queda. Pasa a `DESCARTADO` |
| `POST /api/organizaciones/:slug/importaciones/:id/hojas/:hojaId/leer` | Lee con IA una hoja que se salteó por parecer la misma planilla que otra del lote ([decisión 167](decisiones/167-archivos-duplicados-en-la-importacion.md)), con los mismos límites de IA que la subida, y aplica lo seguro. Solo mientras la importación se revisa: si no, `409 IMPORTACION_NO_PENDIENTE`. Dos archivos idénticos en la subida dan `400 ARCHIVO_REPETIDO` |
| `POST /api/organizaciones/:slug/importaciones/:id/descartar` | Pasa a `DESCARTADO` sin guardar nada. Si ya se aplicó algo, devuelve `409 IMPORTACION_APLICADA`: hay que deshacerla |

**La propuesta se lee de la base, no del cliente.** El cliente solo manda las decisiones. Así no puede cargar puntos que la IA no extrajo ni la auditoría revisó.

**Un casillero con puntos crea un movimiento `IMPORTACION_INICIAL`**, fechado el 1° de enero del año del casillero ([decisión 008](decisiones/008-fecha-de-los-movimientos-importados.md)). Un casillero en 0 no crea nada, por la misma razón que un jugador nuevo entra sin movimientos.

**Confirmar es idempotente por casillero:** si el jugador ya tiene en esa categoría un movimiento de la misma etapa, el mismo año y los mismos puntos, se saltea. Volver a subir la planilla cuando hay altas solo agrega lo nuevo.

#### Cambios planificados a partir de la devolución del 25%

*Pendientes de código.* Lo de arriba describe lo implementado. El diseño de cada cambio está en [06-ia.md](06-ia.md) §1 y en las decisiones [011](decisiones/011-la-importacion-detecta-el-calendario.md) y [012](decisiones/012-importacion-de-varios-archivos-y-hojas.md).

| Hoy | Después |
|---|---|
| ~~Todas las filas esperan una decisión de la organización en `confirmar`~~ | **Implementado.** Automática por excepción ([decisión 118](decisiones/118-importacion-por-excepcion.md)): ver la tabla de arriba |
| ~~Sin forma de deshacer una importación confirmada~~ | **Implementado.** `deshacer`, con cada movimiento y cada jugador creado vinculado a su importación |
| ~~`archivo` y `categoria` por nombre, un archivo por subida~~ | **Implementado.** Hasta 10 archivos de 2 MB, cada uno con una o varias hojas, revisados en una sola página y confirmados juntos ([decisión 012](decisiones/012-importacion-de-varios-archivos-y-hojas.md)) |
| ~~Sin etapas configuradas termina en `ERROR` (`SIN_ETAPAS`)~~ | **Implementado.** Detecta los torneos del calendario en los encabezados y la categoría en la hoja o el nombre del archivo; se crean al confirmar, en la misma transacción, y si hay puntos se enciende el ranking ([decisión 098](decisiones/098-importar-puntos-enciende-el-ranking.md)) |
| ~~Solo `.xlsx`, `.xls` y `.csv`~~ | **Implementado** para PDF con texto y texto pegado ([decisión 141](decisiones/141-pdf-y-texto-pegado-en-la-importacion.md)). Imágenes y PDF escaneados: propuesto |

---

## 6. Creación del torneo

El formulario replica la convocatoria que hoy publican en WhatsApp ([02](02-dominio.md) §12):

- Nombre y descripción
- **Torneo del calendario** (`etapaId`) — define qué casillero del ranking se actualiza. Con el ranking prendido, hay que elegirlo para publicar: el torneo que no suma es el suelto ([decisión 207](decisiones/207-el-torneo-del-circuito-suma-al-ranking.md))
- Categorías a disputar y cupo de cada una. Cada categoría es un `Torneo` aparte que comparte todo lo demás con las otras ([decisión 003](decisiones/003-torneo-con-varias-categorias.md))
- Importe de inscripción
- **Formato**: cantidad de grupos, clasificados por grupo, si hay cuadro consuelo, modo de distribución y modo de sorteo
- **Sistema de juego**: sets, punto de oro, super tie-break
- Fecha de cierre de inscripción
- **Cronograma por instancia**
- Sedes: libre o designada, por fase. Si alguna es designada, **el club**, que es uno solo para el torneo. Puede quedar sin elegir: esos partidos figuran sin sede hasta que se elija

> Todos los valores por defecto salen de la configuración de la organización. El listado completo de parámetros está en [07-configurabilidad.md](07-configurabilidad.md).

**Publicar.** El borrador se puede guardar incompleto, pero para publicarlo tienen que estar la fecha de cierre de inscripción, que no puede ser pasada, y la fecha de inicio. Un torneo con importe necesita, además, la cuenta de MercadoPago conectada: si no, la API responde `SIN_MERCADOPAGO` con el campo `precio`, y pasa lo mismo al ponerle importe a uno publicado gratis ([decisión 137](decisiones/137-cada-organizacion-cobra-con-su-mercadopago.md)). Publicar pasa a `publicado` todos los torneos de la convocatoria a la vez, y le da a cada uno el slug de su link público: `/inscripcion/<organización>/<nombre del torneo>`, con la categoría si hay varias. Queda fijo aunque después cambie el nombre, y el link de antes, con el número, lleva al nuevo ([decisión 140](decisiones/140-el-link-del-torneo-lleva-su-nombre.md)). Al publicar, la pantalla muestra el link de inscripción de cada categoría, listo para copiar y pasar por el grupo.

**Editar con la inscripción abierta.** Mientras el torneo está publicado se puede seguir ajustando todo menos las categorías: cada una ya puede tener inscripciones, y en borrador cambiarlas implica borrar y recrear torneos ([decisión 003](decisiones/003-torneo-con-varias-categorias.md)). El cupo de una categoría no puede bajar de la cantidad de inscriptos que ocupan lugar (pendientes de pago y pagados; la lista de espera no cuenta). Cuando se cierra la inscripción, el formato ya no cambia: el sorteo lo usa. Como el formato es uno solo para toda la convocatoria, alcanza con que una categoría cierre para que la convocatoria deje de editarse entera, aunque otra siga abierta.

**Editar con la inscripción cerrada.** Se siguen cambiando el nombre, la descripción y las sedes, y hasta que se arman los cuadros también el cuadro consuelo y «Completar el Campeonato», que recién se usan al cerrar las zonas. Lo demás ya se usó en las inscripciones, el sorteo, los resultados, la fecha límite de cada partido o el ranking, y no cambia. La página de edición muestra solo lo que se puede cambiar, y la API ignora el resto ([decisión 215](decisiones/215-editar-el-torneo-despues-del-cierre.md)). Cambiar la sede o el club llega a los partidos que faltan jugar; los que ya tienen resultado quedan con el suyo. Si la fase pasa a sede libre, los que ya tienen fecha siguen donde estaban.

---

## 7. Gestión de inscripciones

Panel con el padrón en vivo: confirmados, pendientes de pago, cupo restante y **lista de espera**.

Funciones:

- Inscribir manualmente a quien pagó por fuera del sistema
- Dar de baja y **promover automáticamente al primero de la lista de espera**
- Enviar recordatorio a quienes no completaron el pago
- Aprobar o rechazar las **solicitudes**, en los torneos con aprobación: al aprobar, el jugador recibe por email el link para pagar, y entra al padrón cuando paga ([decisión 054](decisiones/054-perfil-pendiente.md))
- Ver qué inscripciones tienen una vinculación **para revisar** e ir a revisarla (§5)
- Cerrar inscripciones

La lista de espera se ordena **por orden de llegada** y cubre deserciones, replicando la regla actual del reglamento.

**La pantalla Inscripciones** es de una categoría (`/torneos/:id/inscripciones`, con el id del `Torneo`, no el de la convocatoria) y se llega desde la tarjeta de la categoría en el inicio (§3) y, en cualquier momento del torneo, con la pestaña Inscripciones (§2). Arriba, los lugares del cupo (pagados, reservando y libres) y cuántos esperan en la lista. Debajo, las pestañas Confirmados, Reservando, Lista de espera, Bajas y, en los torneos con aprobación, Solicitudes, con un buscador por nombre o apellido, que filtra desde la tercera letra y tolera errores de tipeo ([decisión 168](decisiones/168-los-buscadores-toleran-errores.md)). Al costado, los primeros de la lista de espera, las devoluciones pendientes y la conciliación.

**«Bajar en Excel»** baja a los inscriptos, la lista de espera y las bajas, cada uno en su hoja y sin datos de contacto. El ranking se baja igual desde el inicio, con una hoja por categoría ([decisión 225](decisiones/225-bajar-en-excel.md)).

- **Cerrar inscripciones:** el torneo pasa a `inscripciones_cerradas` y el botón pasa a "Sortear zonas", que lleva al sorteo. Cada categoría se cierra aparte, y cerrar no se deshace.
- **Las reservas sin pagar no se tocan al cerrar** ([decisión 024](decisiones/024-reservas-sin-pagar-al-cerrar.md)): no entran al sorteo, que toma solo las pagadas. La pantalla lo avisa antes de cerrar.
- **No se puede cerrar si los que pagaron no alcanzan para las zonas**, al menos 3 por zona ([decisión 025](decisiones/025-no-se-cierra-sin-inscriptos-para-las-zonas.md)). La pantalla dice cuántos hacen falta y enlaza al torneo para bajar la cantidad de zonas.
- **Dar de baja** a quien pagó abre, debajo de la fila, si le corresponde la devolución. El sistema solo lo anota: la devolución la hace la organización, por fuera, y la marca con "Ya se lo devolví" ([decisión 075](decisiones/075-la-devolucion-se-anota.md)). Su lugar pasa al primero de la lista de espera, que lo tiene reservado 24 horas y recibe un email ([decisión 076](decisiones/076-lista-de-espera-24-horas.md)). Si había un borrador del sorteo, se descarta.
- **Inscribir a mano** a quien pagó en efectivo o por transferencia, buscándolo en el padrón de la categoría. Al tocar el campo sin escribir se abre la lista de jugadores, con cinco a la vista y el resto con scroll; en un torneo suelto, con un filtro por categoría. Se cierra al elegir, con Escape o tocando afuera ([decisión 204](decisiones/204-lista-de-jugadores-al-inscribir-a-mano.md)). Si estaba reservando, se confirma su reserva; si no, necesita un lugar libre ([decisión 079](decisiones/079-inscribir-a-mano-sin-pasarse-del-cupo.md)). No le llega comprobante: el pago lo recibió la organización.
- **Dar de baja e inscribir a mano** se puede hasta que se confirma el sorteo ([decisión 077](decisiones/077-baja-hasta-el-sorteo.md)).
- **Recordarle**, en una reserva sin pagar, le manda otra vez el link para pagar.
- **Un lugar que se libera pasa a la lista de espera** también cuando vence una reserva, cuando MercadoPago rechaza un pago y cuando la organización sube el cupo del torneo.
- **La conciliación** dice lo cobrado por MercadoPago, lo cobrado por fuera y lo que falta devolver. No hay comisión: Setpoint cobra un cargo por jugador inscripto ([decisión 103](decisiones/103-cargo-por-jugador-inscripto.md)).

| Endpoint | Qué hace |
|---|---|
| `GET .../torneos/:id/inscripciones` | Las que ocupan lugar, la lista de espera, las bajas, las solicitudes y la conciliación |
| `GET .../inscripciones/excel` | Lo mismo, sin las solicitudes, en un `.xlsx` |
| `POST .../inscripciones/cerrar` | Cierra la inscripción de la categoría |
| `POST .../inscripciones/:inscripcionId/baja` | Da de baja a quien pagó, con `{ devolucion }` |
| `POST .../inscripciones/:inscripcionId/devolucion` | Marca la devolución como hecha |
| `POST .../inscripciones/:inscripcionId/recordatorio` | Le manda otra vez el link para pagar a una reserva |
| `POST .../inscripciones/manual` | Inscribe a mano, con `{ jugadorId, medio, monto }` |

Todos devuelven las inscripciones como quedaron, y responden `409 SORTEO_CONFIRMADO`, `SIN_LUGARES`, `YA_INSCRIPTO` o `DADO_DE_BAJA` cuando no se puede.

Faltan anotarse en la lista de espera desde el link del torneo, que llega con el lado del jugador de F13, y la marca de las vinculaciones para revisar.

---

## 8. Sorteo y generación de zonas

Dos parámetros independientes ([07-configurabilidad.md](07-configurabilidad.md) §2.1):

- **`modo_distribucion`** — cómo se reparten los jugadores: `serpentina`, `directa` o `bombos`
- **`modo_sorteo`** — quién lo ejecuta: `automatico`, `asistido` (en pantalla, para proyectar) o `manual` (la organización carga el resultado del sorteo físico)

El sistema genera los grupos y los partidos de zona. La organización puede revisar antes de confirmar.

**Se sortea con la inscripción cerrada** (`inscripciones_cerradas`), y solo entran los inscriptos que pagaron. Se llega desde la pantalla Inscripciones de la categoría, con "Sortear zonas" (§7). Cada categoría se sortea por separado: es un `Torneo` aparte, con su propio ranking.

**El sorteo lo pide la organización.** Hasta el primer sorteo la página muestra las zonas vacías, y elegir el reparto no sortea. Lo mismo al cambiar el reparto de un borrador: vuelven las zonas vacías hasta tocar «Sortear». Así cada resultado aparece cuando lo piden.

**El sorteo queda como borrador hasta confirmarlo** ([decisión 014](decisiones/014-borrador-del-sorteo.md)). Sortear después de cambiar el modo de distribución reparte de nuevo con la misma siembra; "volver a sortear" vuelve a sortear también el orden entre los empatados en puntos. Al confirmar se generan los partidos de zona, con vencimiento en el último día de la fase de grupos del cronograma, y el torneo pasa a `zonas_generadas`. Confirmar no se deshace.

**Si no se llenó el cupo**, se respeta la cantidad de zonas del formato y algunas quedan de 3. Con menos de 3 por zona no se puede sortear ([decisión 015](decisiones/015-zonas-con-menos-inscriptos.md)).

**La siembra a mano** ([decisión 133](decisiones/133-siembra-a-mano-sin-ranking.md)). Sin ranking, o en un torneo suelto, todos empatan en 0 y la siembra sale al azar. Ahí, "Orden de siembra" ofrece "Lo ordeno yo": la organización arrastra a cada inscripto a su lugar y guarda el orden. El sorteo reparte con ese orden, "Volver a sortear" no lo mezcla, y si entró o se bajó alguien pide ordenarlo de nuevo.

**En el modo `manual`** la organización arrastra a cada jugador a un puesto de una zona, la que le tocó en el sorteo presencial o la que ella elige; los que ubica quedan fijos, y «Sortear el resto» reparte a los demás en los puestos libres ([decisiones 020](decisiones/020-carga-manual-del-sorteo.md) y [214](decisiones/214-fijar-jugadores-y-sortear-el-resto.md)). La API comprueba que estén todos los que pagaron, una sola vez, y que las zonas tengan los tamaños que daría el sorteo. La posición de siembra sale de los puestos, también con ranking: primero los 1.º de todas las zonas, después los 2.º. Al confirmar, lo cargado se guarda como borrador y se confirma en el mismo paso.

**En el modo `asistido`** el sorteo se hace frente a todos ([decisión 021](decisiones/021-sorteo-en-pantalla.md)). La organización elige el reparto y toca "Sortear en pantalla": la API hace un sorteo nuevo, siembra incluida, y la web lo muestra en pantalla completa, de a un jugador y bombo por bombo. Mientras no se sorteó en pantalla, la página no muestra zonas. Al terminar se puede volver a sortear o volver a la página para revisar y confirmar.

**El sorteo no reserva los cuadros.** Se arman recién al cerrar las zonas (§11), con o sin cuadro consuelo según el parámetro del torneo ([decisión 026](decisiones/026-cierre-de-zonas.md)).

---

## 9. Seguimiento: tablero de avance

Pantalla central durante el torneo, en `/torneos/:id/tablero`. Reemplaza el trabajo actual de revisar el grupo de WhatsApp a mano. Se llega desde la tarjeta del torneo en "En juego" del inicio ([decisión 080](decisiones/080-torneos-en-juego-y-terminados-en-el-inicio.md)) y desde el Sorteo confirmado, y *Cargar resultado* y el *Cierre* vuelven a él ([decisión 063](decisiones/063-entrada-al-tablero.md)). Desde cualquier pantalla del torneo, con la pestaña Tablero (§2).

**Cada partido está en una situación**, que se calcula en cada consulta y no se guarda ([decisión 060](decisiones/060-partidos-vencidos-calculados.md)): jugado (con resultado, también W.O. y abandono), con fecha (anotada o confirmada, con el día y la hora todavía por venir), falta cargar (la fecha acordada ya pasó y no hay resultado; gana sobre vencido, [decisión 151](decisiones/151-partido-con-la-fecha-pasada.md)), sin coordinar, vencido (pasó su fecha límite sin resultado) o esperando (un partido de cuadro sin sus dos jugadores). El estado `VENCIDA` del schema no se usa.

**Muestra:**

- Una barra por partido, agrupadas por zona, con el color de su situación: se ve qué zona está atrasada sin leer un número
- Los días que quedan del plazo que corre y cuánto falta jugar
- **Lo que falta**, ordenado por urgencia: primero los vencidos, del plazo más viejo al más nuevo; después los que **falta cargar** («Antileo y Sanhueza jugaban el sáb 14 nov. Falta el resultado.», con **Cargar resultado**); y después los sin coordinar. En cada fila, **Escribirles** (el globo: [decisión 219](decisiones/219-iconos-en-los-botones.md)) abre el WhatsApp de cada jugador con un mensaje listo, y en los vencidos, **Resolver** abre *Cargar resultado* con el W.O. elegido ([decisión 062](decisiones/062-acciones-del-tablero.md)). **Más** (los tres puntos) abre debajo de la fila: extender el plazo de ese partido, solo hacia adelante; **Recordarles**, con un aviso a quien tiene la app y un email a quien tiene cuenta; y, en las zonas, el **doble W.O.**, que abre *Cargar resultado* con "No se presentó ninguno" ([decisión 135](decisiones/135-mas-acciones-del-tablero.md)). En los sin coordinar, **Anotar fecha** abre debajo de la fila el día, la hora y la sede: la organización la carga en nombre de los dos y queda confirmada (F14, [decisión 064](decisiones/064-la-fecha-de-la-organizacion-queda-confirmada.md))
- Los partidos **con fecha** se despliegan desde el pie de "Lo que falta", con la fecha y si falta que el rival confirme. **Cambiar fecha** (o **Confirmar o cambiar**, si espera confirmación) abre el mismo formulario con la fecha actual: guardarla sin cambios la confirma por un jugador que no tiene la app, y queda así en el historial
- **Zona por zona:** la matriz de resultados de una zona y su tabla, con la misma cuenta que las posiciones, y quién está clasificando a cada cuadro
- Con todos los partidos de zona resueltos, **cerrar las zonas**, que arma los cuadros (§11)

**En los cuadros**, el tablero muestra lo mismo por ronda de cada cuadro, sin la sección de zonas, y con las finales jugadas ofrece **cerrar el torneo** (§12, [decisión 061](decisiones/061-tablero-en-los-cuadros.md)). Si el torneo salió de una importación, debajo del título dice «Importado el 30/11 desde 11-zonas-tercera.pdf» y «Ver la importación» lleva a ella, para deshacerla ([decisión 165](decisiones/165-importar-un-torneo-en-curso.md)).

| Endpoint | Qué hace |
|---|---|
| `GET /api/organizaciones/:slug/torneos/:id/tablero` | Todo lo del tablero en una respuesta: la situación de cada partido, el plazo, lo que falta, la tabla de cada zona y si se pueden cerrar las zonas o el torneo. Incluye el teléfono de los jugadores, para Escribirles. Solo para quien administra. `409 TABLERO_NO_DISPONIBLE` antes de confirmar el sorteo o con el torneo cancelado |
| `PATCH .../tablero/partidos/:partidoId/plazo` | Corre la fecha límite de un partido sin resultado, solo hacia adelante, y lo anota en el historial de coordinación. Devuelve el tablero ([decisión 135](decisiones/135-mas-acciones-del-tablero.md)) |
| `POST .../tablero/partidos/:partidoId/recordatorio` | Les recuerda el partido a los dos: aviso a quien tiene la app, email a quien tiene cuenta. Devuelve a quién le llegó por cada camino |
| `GET /api/organizaciones/:slug/torneos/:id/partidos/:partidoId/fecha` | Lo que necesita *Anotar fecha*: los días del plazo, los clubes o la sede designada, y si se puede (F14) |
| `PUT /api/organizaciones/:slug/torneos/:id/partidos/:partidoId/fecha` | Carga la fecha en nombre de los jugadores: queda confirmada, dentro del plazo, y les avisa a los dos. `409 PLAZO_VENCIDO` en un vencido, que se resuelve con el resultado |
| `POST /api/organizaciones/:slug/torneos/:id/partidos/:partidoId/resultado-propuesto/confirmacion` | Confirma el resultado que cargó un jugador desde la app y el rival no confirmó: cuenta como si lo hubiera cargado la organización ([decisión 127](decisiones/127-resultados-de-los-jugadores.md)). `409 SIN_RESULTADO_PENDIENTE` si ya no está pendiente |

**Resultados por confirmar** ([decisión 127](decisiones/127-resultados-de-los-jugadores.md)). Si el circuito deja que los jugadores carguen sus resultados, *Lo que falta* abre con los que cargó un jugador y todavía no cuentan: "Bravo cargó: gana Roa 6-3 6-4 · falta que confirme Roa", con *Confirmar el resultado*. Si el rival dijo que no fue así, la acción es *Cargar el resultado*, que abre la carga de la organización. Esos partidos no se repiten en los vencidos ni en los sin coordinar.

---

## 10. Carga de resultados

**La carga es responsabilidad de la organización.** Los jugadores no cargan resultados ([04-flujo-jugador.md](04-flujo-jugador.md) §2).

**Se carga con el teclado.** Al abrir un partido, la pantalla baja hasta la carga y el foco queda en el primer casillero. Enter guarda; con el resultado ya guardado, Enter pasa al partido siguiente que falta, o al cierre si eran las finales.

Por partido: los sets y, si se conocen, los puntos del tie-break de un 7-6 ([decisión 030](decisiones/030-puntos-del-tie-break-opcionales.md)). Se valida contra el sistema de juego configurado en el torneo ([07-configurabilidad.md](07-configurabilidad.md) §2.2): cómo termina un set, que el super tie-break sea el set decisivo y que no sobren ni falten sets. **El ganador lo calcula el sistema a partir de los sets**; la organización solo lo indica en un W.O. o un abandono.

Hay tres tipos de resultado:

| Tipo | Qué se carga | Para la tabla |
|---|---|---|
| Jugado | Los sets | Los sets |
| Walkover | Quién ganó. No se guardan sets ([decisión 016](decisiones/016-walkover-sin-sets-guardados.md)) | 6-0 6-0 a favor del ganador |
| Abandono | Quién siguió jugando. No se guardan sets: los casilleros quedan bloqueados ([decisión 059](decisiones/059-abandono-sin-sets.md)) | 6-0 6-0 a favor de quien siguió, como el W.O. |

Al guardar:

- La tabla de posiciones de la zona ya se ve actualizada: se calcula en cada consulta con la cascada de desempates
- Si era de cuadro, el ganador avanza a la siguiente ronda del cuadro que corresponda, en la misma transacción

**Corrección.** Se carga el resultado otra vez y reemplaza al anterior. Se puede siempre que no cambie lo que ya se armó con él ([decisión 028](decisiones/028-correccion-de-resultados.md)):

- Con las zonas abiertas, siempre.
- Con las zonas cerradas, solo si los cuadros quedan con la misma siembra.
- En un cuadro, si cambia el ganador, solo si el partido siguiente todavía no se jugó: el nuevo ganador reemplaza al anterior.
- Con el torneo finalizado, con las mismas reglas, y los puntos de quien cambia de instancia se recalculan ([decisión 055](decisiones/055-correccion-despues-del-cierre.md)). En la práctica, solo puede cambiar el ganador de una final.

**Partidos no jugados en plazo:** no se resuelven con regla automática. El sistema presenta el caso con el historial de coordinación y la organización decide W.O., doble W.O. o extensión. Con el W.O. o el doble W.O. elegido, la carga muestra **Cómo coordinaron**: quién anotó qué fecha, quién la cambió o la confirmó, y quién no la confirmó. El W.O. se registra como **6-0 6-0**, y el doble W.O., como 0-6 0-6 para los dos ([decisión 135](decisiones/135-mas-acciones-del-tablero.md)).

### API de la carga de resultados

| Endpoint | Qué hace |
|---|---|
| `GET /api/organizaciones/:slug/torneos/:id/partidos` | Los partidos del torneo, para elegir cuál cargar: zona o cuadro y ronda, jugadores, estado y ganador, sin los sets ([decisión 031](decisiones/031-como-se-llega-a-cargar-resultado.md)) |
| `GET /api/organizaciones/:slug/torneos/:id/partidos/:partidoId` | El partido con su resultado, el sistema de juego del torneo y el historial de coordinación. Si es de cuadro, también cuántas rondas tiene el cuadro |
| `PUT /api/organizaciones/:slug/torneos/:id/partidos/:partidoId/resultado` | Guarda o corrige el resultado: `{ tipo: 'jugado', sets }`, `{ tipo: 'walkover', ganadorId }` o `{ tipo: 'abandono', ganadorId }` |
| `POST /api/organizaciones/:slug/torneos/:id/partidos/:partidoId/simulacion` | Con el mismo body que el `PUT`, cómo quedaría la tabla de la zona sin guardar nada, y si con las zonas cerradas la corrección cambiaría los cuadros. Rechaza lo mismo que el `PUT`. En un partido de cuadro devuelve la zona en `null` ([decisión 032](decisiones/032-vista-previa-del-resultado.md)) |

Todos son solo para quien administra la organización. Los errores de validación responden `400 DATOS_INVALIDOS` con un mensaje por set. Los que no dependen de los datos responden 409: `PARTIDO_SIN_JUGADORES` (un partido de cuadro que espera al ganador del anterior), `CORRECCION_CAMBIA_LOS_CUADROS`, `SIGUIENTE_YA_JUGADO`, `TORNEO_CANCELADO`, y `RESULTADO_DESACTUALIZADO` si otra carga del mismo partido llegó antes.

### Resultados desde los mensajes del grupo (F19)

Desde *Cargar resultado*, "¿Tenés varios resultados juntos?" abre *Resultados desde los mensajes* (`/torneos/:id/resultados/mensajes`). La organización pega los mensajes como los copia WhatsApp; lo que pasa todos los controles se carga solo, y lo dudoso queda en la pantalla, cada uno con su motivo, para cargarlo como se leyó, abrirlo en *Cargar resultado* o descartarlo. El diseño está en [06-ia.md](06-ia.md) §2 y la [decisión 119](decisiones/119-resultados-desde-los-mensajes.md).

| Endpoint | Qué hace |
|---|---|
| `POST /api/organizaciones/:slug/torneos/:id/mensajes` | `{ texto }`, hasta 20.000 caracteres. Lee los mensajes con IA, audita cada resultado y carga los seguros con el mismo guardado que el `PUT` de arriba. Devuelve la lectura, en `PROCESADO`, o en `ERROR` si la IA no pudo leer nada. `409 TORNEO_SIN_PARTIDOS` antes del sorteo |
| `GET /api/organizaciones/:slug/torneos/:id/mensajes/:lectura` | La lectura: cuántos mensajes tenía y cada resultado leído con su mensaje, el partido como está ahora, lo que se carga, su estado (`cargado`, `ya_estaba`, `a_revisar`, `descartado`) y su motivo |
| `POST /api/organizaciones/:slug/torneos/:id/mensajes/:lectura/resultados/:n` | `{ accion: 'cargar' \| 'descartar' }` sobre un resultado a revisar. Cargar responde los mismos errores que el `PUT`; si falla, la lectura no cambia. `409 RESULTADO_YA_DECIDIDO` si ya no está a revisar |

---

## 11. Cierre de fase de grupos

**Las zonas las cierra la organización**, cuando todos los partidos tienen resultado ([decisión 026](decisiones/026-cierre-de-zonas.md)). Los cancelados no frenan el cierre; los vencidos sí, porque antes hay que resolverlos. Al cerrar, el sistema:

1. Ordena cada grupo con la cascada de desempates
2. Manda los N primeros de cada grupo al cuadro **principal** (N configurable; en POLENTA, 2, y lo llaman Campeonato)
3. **Si el torneo tiene cuadro consuelo**, manda al resto a ese segundo cuadro
4. Genera los cuadros completos: dónde va cada uno sale de una siembra única de los clasificados ([decisión 022](decisiones/022-ubicacion-en-el-cuadro.md)), y quien tiene bye ya queda en la segunda ronda ([decisión 023](decisiones/023-byes-sin-partido.md))

El torneo pasa a `eliminatorias`. Cerrar no se deshace.

Cuando hay dos cuadros, corren en paralelo con el mismo plazo por ronda, contado desde el día del cierre (en POLENTA, la primera ronda vence a los 7 días y la segunda a los 14). Cada resultado de cuadro hace avanzar al ganador al partido siguiente.

---

## 12. Cierre del torneo

Con los campeones definidos (uno por cuadro), la organización cierra el torneo. Se puede cerrar cuando todos los partidos de los cuadros tienen resultado; los cancelados no frenan. Al cerrar, el sistema:

- Calcula la **instancia** de cada jugador que tuvo zona. Cuenta solo el cuadro principal: quien perdió en la final es finalista, en semis semifinalista, y así hasta octavos. Todo el cuadro consuelo, con su campeón, es participación, y también quien perdió en el principal antes de octavos ([decisión 056](decisiones/056-instancias-fuera-de-la-tabla-de-puntos.md)). Con byes, cuenta la ronda en que perdió cada uno.
- Genera un `MovimientoRanking` por jugador (`RESULTADO_TORNEO`), con los puntos de su instancia según la tabla de la organización, aunque sumen 0.
- **Reemplaza el casillero de ese torneo del calendario** en el ranking de cada jugador: el movimiento nuevo es el más reciente de su casillero. No se borra nada.
- Si es un torneo suelto o la organización no lleva ranking, produce las posiciones finales y no otorga puntos ([decisión 057](decisiones/057-cierre-sin-ranking.md)).

El torneo pasa a `finalizado`. Cerrar no se deshace, pero un resultado se puede corregir después: si alguien cambia de instancia, su movimiento se actualiza en la misma transacción y conserva la fecha del cierre ([decisión 055](decisiones/055-correccion-despues-del-cierre.md)).

**Antes de confirmar**, la pantalla *Cerrar el torneo* muestra los campeones, los puntos de cada jugador con lo que reemplazan en su casillero, el acumulado y el puesto antes y después, cuántos jugadores de la categoría cambian de puesto y quién queda número uno. Lo calcula la API sin guardar nada, con las mismas funciones del ranking. Se llega desde *Cargar resultado*, al cargar el último resultado de los cuadros ([decisión 058](decisiones/058-como-se-llega-al-cierre.md)), desde el tablero y con la pestaña Cierre (§2).

| Endpoint | Qué hace |
|---|---|
| `GET /api/organizaciones/:slug/torneos/:id/cierre` | Lo que va a pasar al cerrar, o lo que pasó si ya se cerró |
| `POST /api/organizaciones/:slug/torneos/:id/cierre` | Cierra el torneo y da los puntos. Devuelve la misma vista, ya cerrada |

Solo para quien administra la organización. Responden `409 TORNEO_NO_CERRABLE` si el torneo no está en cuadros (o, al cerrar, si ya se cerró) y `409 CUADROS_INCOMPLETOS` si falta algún resultado de los cuadros.
