# Configurabilidad

> **Principio rector:** el sistema es multi-organización. POLENTA es el cliente de validación, no el molde. Pero generalizar de más también es un riesgo: un motor de reglas totalmente configurable no funciona bien para nadie y no se termina a tiempo.
>
> Criterio: **configurable lo que es barato y varía obviamente entre circuitos; fijo lo que es caro y probablemente no cambie.**

---

## 1. Parámetros de la organización

Se definen una vez, al dar de alta el circuito.

| Parámetro | Tipo | Ejemplo POLENTA |
|---|---|---|
| **`usa_ranking`** | `sí` \| `no` | `sí` |
| Categorías | Lista | Segunda, Tercera |
| Torneos del calendario (`Etapa`) | Lista ordenada | Primavera, Verano, Pretemporada, Otoño, Invierno |
| Tabla de puntos por instancia | Tabla | 100 / 75 / 50 / 25 / 15 / 10 |
| Ventana del ranking | Meses | 12 |
| ¿Cuentan todas las etapas o las mejores N? | `todas` \| `mejores_n` | `todas` |
| Puntos de ingreso de jugador nuevo | Número | 0 |
| **`quien_carga_resultados`** | `organizacion` \| `organizacion_y_jugadores` | `organizacion` |
| **Nombre del cuadro consuelo** | Texto, hasta 40 caracteres | "Complementaria" (por defecto: "Cuadro consuelo") |
| **Cuenta de MercadoPago** | Conectada por OAuth desde *Tu circuito*, o ninguna. Sin cuenta, solo torneos gratis ([decisión 137](decisiones/137-cada-organizacion-cobra-con-su-mercadopago.md)) | La de POLENTA, cuando la conecte |

**`usa_ranking`** — si la organización administra un circuito con ranking acumulado o solo corre torneos sueltos.

| Valor | Consecuencias |
|---|---|
| `sí` | Requiere definir etapas y tabla de puntos. Los torneos otorgan puntos y el sorteo se siembra por ranking |
| `no` | No hace falta configurar etapas ni tabla de puntos. Cada torneo produce sus **posiciones finales** y no acumula. La siembra del sorteo es manual o aleatoria. **Las categorías se siguen usando**: todo torneo se juega en una categoría, tenga o no ranking |

**Al registrarse, toda organización arranca con `usa_ranking: no`**, aunque el default de la columna en el schema sea `true`. Lo fija el endpoint de alta. El motivo: con el ranking encendido, habría que configurar etapas y tabla de puntos antes del primer torneo, y la promesa es "empezá con un torneo suelto, sin configurar nada".

**Por qué las categorías no dependen de `usa_ranking`.** Un torneo suelto también divide a sus jugadores por nivel, y en el schema `Torneo.categoria_id` es obligatorio mientras que `Torneo.etapa_id` es opcional. Por eso en la pantalla *Tu circuito* las categorías van en una sección propia, y apagar el ranking solo oculta las etapas y la tabla de puntos.

**El torneo suelto es ajeno al circuito** ([decisión 089](decisiones/089-torneo-suelto-ajeno-al-circuito.md)). Al crear un torneo se elige si es *del circuito* (sus categorías y, con ranking, su torneo del calendario, que se exige para publicar: [decisión 207](decisiones/207-el-torneo-del-circuito-suma-al-ranking.md)) o *suelto*. Con ranking, el del circuito también puede no sumar, eligiendo «Ninguno: no suma puntos» en lugar del torneo del calendario, como el Master de POLENTA: se siembra con el ranking de su categoría y no da puntos ([decisión 216](decisiones/216-un-torneo-del-circuito-puede-no-sumar.md)). Las categorías del suelto se escriben en el torneo, arranca con "General", y no aparecen en *Tu circuito*. No suma al ranking y se anota cualquiera del padrón, sin importar su categoría. Sin categorías en el circuito, todo torneo es suelto: es lo que permite crear el primero sin configurar nada.

**Apagar el ranking no borra nada.** Las etapas y los puntos ya cargados quedan guardados y vuelven al reactivarlo. Es lo que permite empezar con un torneo suelto y activar el ranking más adelante sin rehacer la configuración.

> Es la puerta de entrada al producto: una organización puede probar la plataforma creando un torneo suelto en dos minutos, y activar el ranking más adelante sin rehacer nada.

**`quien_carga_resultados`** — si los jugadores pueden reportar el resultado de su partido con confirmación del rival, o si la carga es exclusiva de la organización. POLENTA usa el modo restringido, alineado con el principio de mínima carga. Con el otro modo, el resultado que carga un jugador desde la app cuenta cuando lo confirma el rival o la organización, y el W.O. lo sigue dando solo la organización ([decisión 127](decisiones/127-resultados-de-los-jugadores.md)). Toda organización arranca en `organizacion`, y lo cambia en *Tu circuito*, en "Los jugadores cargan sus resultados".

### 1.1 Configurar el circuito desde la planilla

Las categorías y los torneos del calendario no hace falta cargarlos a mano: **la importación los detecta en la planilla** que la organización ya usa ([06-ia.md](06-ia.md) §1, [decisión 011](decisiones/011-la-importacion-detecta-el-calendario.md)).

- **Torneos del calendario:** se detectan en los encabezados de las columnas y se proponen en orden. Si la organización ya tiene, se usan esos y una columna que no coincide se propone como nueva.
- **Categorías:** se detectan por el título de la hoja o el nombre del archivo.
- Se crean **al confirmar la importación, en la misma transacción**. Si se descarta, no queda nada.
- Si la importación trae puntos, al confirmarla se enciende `usa_ranking`. Una organización que importa su ranking tiene un ranking; dejarlo apagado escondería lo que acaba de cargar ([decisión 098](decisiones/098-importar-puntos-enciende-el-ranking.md)).
- Un jugador del padrón que está en otra categoría que la de la planilla no se vincula solo: la revisión pregunta en cuál queda, y vincularlo lo pasa a la de la planilla y le borra los puntos de la otra ([decisión 213](decisiones/213-el-jugador-queda-en-una-sola-categoria.md)).

Es lo que cierra la promesa de la puerta de entrada: el circuito nuevo empieza con un torneo suelto sin configurar nada, y **el circuito que ya existe sube su archivo y queda configurado**.

### 1.2 Nombres configurables

**La interfaz usa términos genéricos, no los de un circuito** ([devolucion-25.md](devolucion-25.md), cambio A3). Donde un circuito tiene un nombre propio arraigado para algo, el nombre es configurable:

| Concepto | Nombre por defecto | Configurable | POLENTA |
|---|---|---|---|
| Cuadro de los que no clasifican al principal | Cuadro consuelo | Sí, por organización, en *Tu circuito* ([decisión 120](decisiones/120-nombre-del-cuadro-consuelo.md)) | Complementaria |
| Cuadro de los clasificados | Campeonato | No ([decisión 129](decisiones/129-nombres-que-quedaban-abiertos.md)) | Campeonato |
| Torneo que se repite cada año (`Etapa`) | Torneo del calendario | No | Etapa |
| Una vez que se juega, en una categoría (`Torneo`) | Edición | No | — |

**Cómo se configura.** Es un campo de texto de la organización, en *Tu circuito* > *Quiénes son*. Vacío vale el nombre por defecto, y la API lo manda ya resuelto en cada respuesta que lo muestra: zonas, cuadros, tablero, cierre, ficha, resultados y Mi zona de la app.

**Por qué solo el cuadro consuelo.** Es el único caso en que el término de POLENTA es un nombre propio del circuito (es el que usa su reglamento) y no hay uno único establecido: otros circuitos le dicen de otra forma a lo mismo. "Torneo del calendario" y "edición" no se configuran porque son vocabulario de la plataforma, y parametrizarlos multiplicaría los textos de cada pantalla sin que ningún circuito lo pida. Es el criterio de este documento: configurable lo que es barato y varía de verdad.

---

## 2. Parámetros del torneo

Se eligen al crear cada torneo. Pueden variar entre torneos de una misma organización.

### 2.1 Formato

| Parámetro | Valores | POLENTA |
|---|---|---|
| Cantidad de participantes | Número | 32 |
| Cantidad de grupos | Número | 8 |
| **Jugadores por grupo** (`jugadoresPorGrupo`) | Número, de 3 a 6 ([decisión 180](decisiones/180-jugadores-por-grupo-del-torneo.md)) | 4 |
| Clasificados por grupo a Campeonato | Número | 2 |
| **¿Hay cuadro consuelo?** (`tieneComplementaria`) | `sí` \| `no` | `sí`, y lo llama "Complementaria" |
| **¿Se completa el Campeonato con los mejores del puesto siguiente?** (`completarCampeonato`) | `sí` \| `no`, apagado por defecto. Solo se ofrece si los clasificados no son potencia de 2 ([decisión 164](decisiones/164-mejores-terceros-completan-el-campeonato.md)) | `sí`, con 7 zonas |
| Modo de distribución | `serpentina` \| `directa` \| `bombos` | `serpentina` |
| **Modo de sorteo** | `automatico` \| `asistido` \| `manual` | a definir |

**Modo de sorteo** — resuelve el caso de los circuitos que hacen el sorteo como ceremonia:

- `automatico` — el sistema sortea y publica el resultado
- `asistido` — sortea en pantalla con animación, para proyectar durante la reunión presencial
- `manual` — la organización carga a mano en qué grupo quedó cada jugador, después de hacer el sorteo físico, o ubica a los que quiere y el sistema sortea al resto ([decisión 214](decisiones/214-fijar-jugadores-y-sortear-el-resto.md))

> El modo `manual` es el que respeta las tradiciones existentes sin obligar a nadie a cambiarlas. Los tres modos están implementados (decisiones 020 y 021).

### 2.2 Sistema de juego

| Parámetro | Valores | POLENTA |
|---|---|---|
| Sets del partido | `mejor_de_3` \| `mejor_de_5` | `mejor_de_3` |
| Punto de oro en 40-40 | `sí` \| `no` | `sí` |
| Tercer set | `set_completo` \| `super_tiebreak` | `super_tiebreak` |
| Games por set | Número | 6 |
| Puntos del tie-break | Número | 7 |
| Puntos del super tie-break | Número | 10 |

Estos parámetros solo afectan la **validación** al cargar un resultado y el cómputo de sets/games para desempates. No cambian la lógica del torneo.

### 2.3 Plazos

| Parámetro | POLENTA |
|---|---|
| Plazo de la fase de grupos | 3 semanas |
| Plazo por ronda eliminatoria | 1 semana |
| Reprogramaciones permitidas por partido | 1 |
| Antelación mínima para reprogramar | 24 horas |

Las dos de reprogramación están en el torneo, con los valores de POLENTA por defecto, y se eligen en *Nuevo torneo*, en Plazos ([decisión 067](decisiones/067-parametros-de-reprogramacion.md)).

### 2.4 Sedes y costos

| Parámetro | Valores | POLENTA |
|---|---|---|
| Sede en fase de grupos | `libre` \| `designada` | `libre` |
| Sede en eliminatorias | `libre` \| `designada` | `designada` |
| Club designado (`clubSede`) | Uno de los clubes cargados, o ninguno todavía. Es uno por torneo y vale para las fases designadas | a confirmar |
| Instancia desde la que paga la organización | Ronda | a confirmar |

**Los clubes no son entidades obligatorias.** Hay dos formas de indicar dónde se juega:

| Modo | Cómo funciona | Cuándo conviene |
|---|---|---|
| **Sede libre** | Se escribe el nombre del lugar como texto | Por defecto. Cero configuración |
| **Sede registrada** | Se elige de la lista de clubes que la organización cargó, con sus canchas y superficies | Solo si el circuito quiere estadísticas por superficie |

> El club **no tiene usuario ni login** en ningún caso. Registrarlo es opcional y solo habilita funcionalidad adicional, como el head-to-head filtrado por superficie.

### 2.5 Devoluciones

| Parámetro | Valores | POLENTA |
|---|---|---|
| Política de reembolso | Texto informativo | a confirmar |

**El movimiento de dinero queda fuera del sistema.** Ante una baja, la plataforma registra la cancelación y marca si corresponde devolución, para que aparezca en la conciliación del torneo. La transferencia la realiza la organización, y la marca como hecha. No hay una política por torneo: la organización lo decide en cada baja ([decisión 075](decisiones/075-la-devolucion-se-anota.md)).

Que un circuito devuelva o no cuando alguien se baja después del sorteo es **regla del circuito, no de la plataforma** — mismo criterio que la obligación de enviar foto (§4). Muchos circuitos amateur no devuelven una vez cerrada la inscripción, porque las pelotas ya se compraron y las canchas ya se reservaron.

### 2.6 Inscripción

| Parámetro | Valores | POLENTA |
|---|---|---|
| **`modo_inscripcion`** | `cerrada` \| `con_aprobacion` \| `abierta` | `cerrada` |
| Cupo por categoría | Número | Según convocatoria |
| Importe | Monto | $45.000 ARS |
| ¿Hay lista de espera? | `sí` \| `no` | Sí |
| Minutos de reserva de cupo | Número | 15 |
| Horas de reserva para el primero de la lista de espera | Número | 24 |

Las horas de la lista de espera están en el torneo, con 24 por defecto, y se eligen en *Nuevo torneo*, en Inscripción ([decisión 076](decisiones/076-lista-de-espera-24-horas.md)). En la lista se anota quien tiene perfil en el padrón, en cualquier modo: en los modos con aprobación y abierto, quien no está en el padrón no tiene lista de espera ([decisión 081](decisiones/081-anotarse-en-la-lista-de-espera.md)).

**`modo_inscripcion`** — quién puede anotarse a un torneo:

| Valor | Comportamiento | Quién entra al padrón |
|---|---|---|
| `cerrada` | Solo jugadores que ya están en el padrón de la organización | La organización los da de alta manualmente |
| `con_aprobacion` | Cualquiera solicita; la organización aprueba o rechaza | Al pagar, después de aprobada la solicitud |
| `abierta` | Cualquiera se inscribe pagando | Automáticamente al confirmarse el pago, con 0 puntos |

**Cuando el jugador no está en el padrón.** En los tres modos, el jugador verifica su email con un código y quien ya está se encuentra igual: por su perfil ya vinculado, buscándose por su nombre y apellido la primera vez, o desde su link personal ([04-flujo-jugador.md](04-flujo-jugador.md) §5). El modo solo decide qué pasa cuando no aparece en la búsqueda:

| Modo | Qué ve el jugador | Qué pasa |
|---|---|---|
| `cerrada` | *"Pedile a la organización que te agregue al padrón"*, con el contacto del circuito | No se crea nada. Cuando lo agregan, vuelve al link |
| `con_aprobacion` | Deja su nombre y apellido, o los toma de su cuenta. El email ya lo verificó | Queda como solicitud, sin reservar lugar ni cobrar. Si la organización la aprueba, le llega un email con el link para pagar; la reserva de cupo corre desde que lo abre, y si no llega a pagar puede volver a abrirlo mientras la inscripción siga abierta. Entra al padrón con 0 puntos al pagar. Si la rechaza, le llega un aviso, sin explicación. Al cerrar la inscripción, las solicitudes que siguen sin aprobar o sin pagar se cierran con ella |
| `abierta` | Deja su nombre y apellido, o los toma de su cuenta. El email ya lo verificó | Sigue al pago. El perfil entra al padrón, en la categoría del torneo y con 0 puntos, al confirmarse el pago |

En los tres modos, la cuenta es el email verificado: no hay registro ni contraseña ([decisión 049](decisiones/049-identidad-e-ingreso-con-codigo.md)).

**El perfil pendiente** ([decisión 054](decisiones/054-perfil-pendiente.md)). En los modos con aprobación y abierto, el perfil se crea pendiente con la solicitud o la reserva, en la categoría del torneo. No aparece en el padrón, el ranking, la búsqueda ni ninguna vista pública: solo lo ve la organización, en las solicitudes. Si la inscripción se abandona (la reserva vence, el pago se rechaza o la solicitud no se aprueba), queda descartado, sin borrarse.

> **POLENTA usa `cerrada`.** Su reglamento exige ser aceptado en el grupo de WhatsApp, y el Comité decide a quién incorpora según comportamiento y nivel de juego, sin obligación de explicar un rechazo. Un desconocido inscribiéndose solo **no es un caso a resolver: es un caso a impedir**.
>
> Los otros dos modos existen porque otros circuitos pueden querer inscripción abierta. Es un `if` en el endpoint de inscripción, no una funcionalidad aparte.

---

## 3. Fijo en v1

| Decisión | Por qué | Puerta abierta |
|---|---|---|
| **Solo single** | Dobles cambia el modelo de participante entero: la pareja pasa a ser la unidad, y el ranking se fragmenta | Es la decisión de alcance más importante del proyecto. No se revisa antes de la entrega |
| **Cascada de desempates fija** | La secuencia del reglamento POLENTA coincide con la práctica habitual | Implementada como **lista ordenada de comparadores**: reordenarla es cambiar un array, no reescribir lógica |
| **Ranking por casilleros** | Es el modelo de la ATP, no una particularidad de POLENTA (ver [02-dominio.md](02-dominio.md) §7) | Los parámetros que varían ya están en §1 |
| **Eliminación directa en cuadros** | Universal en tenis | — |

---

## 4. Lo que NO es responsabilidad de la plataforma

Distinción importante: hay reglas que son del **reglamento de cada circuito**, no del software.

| Regla POLENTA | Tratamiento en el sistema |
|---|---|
| Política de devolución de inscripciones | El sistema registra la cancelación y si corresponde reembolso. El movimiento de dinero lo hace la organización |
| Obligación de enviar foto de ambos jugadores al terminar | **El partido admite fotos adjuntas, opcionalmente.** Si un circuito quiere obligar, lo hace su reglamento |
| Penalidad de 1 game por cada 5 minutos de retraso | No se modela. Se refleja en el resultado que se carga |
| Código de conducta, saludo final, cantar el tanteador | Fuera de alcance |
| Asado de camaradería | Dato de la ficha del torneo, sin lógica asociada |
| Aceptación al grupo de WhatsApp como requisito de ingreso | La plataforma solo ofrece `modo_inscripcion: cerrada`. Cómo decide la organización a quién acepta es asunto suyo |

> La plataforma **habilita**, no impone. Es la diferencia entre un producto multi-organización y una herramienta hecha para un solo cliente.
