# 167 — La importación no lee dos veces la misma planilla

**Estado:** aceptada — 30 de noviembre de 2026.

## Contexto

*Importar planilla* recibe un lote de hasta 10 archivos ([decisión 012](012-importacion-de-varios-archivos-y-hojas.md)). Cada hoja se lee con IA, se audita y lo seguro se aplica solo ([decisión 118](118-importacion-por-excepcion.md)); el control entre hojas avisa, fila por fila, cuando un jugador aparece en dos.

Si alguien sube **la misma planilla dos veces** (el mismo archivo, o el PDF y el Excel del mismo ranking), pasan dos cosas:

- Se llama dos veces al modelo por lo mismo: cuesta plata, tarda unos 20 segundos más y gasta el tope de uso de la organización ([decisión 121](121-limites-de-la-ia.md)).
- La revisión se llena de un conflicto por jugador, porque cada uno «aparece dos veces». En una prueba fueron 28, y ninguno era un problema real.

## Opciones consideradas

- **A. Solo los archivos idénticos.** Se compara el contenido byte por byte y se avisa antes de subir.
  - En contra: el PDF y el Excel de la misma planilla no son idénticos y pasaban igual, con la revisión llena de conflictos. Es justo el caso que más se da: exportar el mismo ranking en dos formatos.
- **B. Idénticos, y la misma planilla en otro formato.** Además del control de A, antes de llamar al modelo se comparan las hojas de ranking del lote por sus renglones. La segunda de dos hojas iguales no se lee: se avisa, y se puede leer igual. Elegida.
- **C. Preguntar antes de leer cuál se lee.** Detectar lo parecido y detener el proceso hasta que la organización elija.
  - En contra: un paso más, y una espera, en un flujo que es por excepción ([decisión 118](118-importacion-por-excepcion.md)): casi siempre la respuesta es «la primera».

## Decisión

Opción B.

- **Archivos idénticos.** Si dos archivos del lote tienen el mismo contenido (SHA-256), no se suben.
  - La web lo controla al elegir los archivos, con el botón deshabilitado hasta que se saca uno: «Elegiste dos veces el mismo archivo: ranking.pdf. Sacá uno para seguir». Si el navegador no tiene `crypto.subtle` (una página sin https), compara nombre y tamaño.
  - La API hace el mismo control con hash, como red de seguridad: responde `400 ARCHIVO_REPETIDO`, con el nombre del archivo, y la web lo traduce al mismo texto.
- **La misma planilla en otro formato.** Después de leer las hojas y antes de llamar al modelo, se comparan de a pares las hojas de ranking del lote (`importacion/misma-planilla.ts`). Cada renglón se reduce a una clave:
  - las palabras del texto, sin tildes ni mayúsculas ni comas ni puntos, y ordenadas: «SANHUEZA, Martín» y «Martín Sanhueza» dan lo mismo;
  - y la secuencia de números del renglón.
  - Los renglones sin letras o sin números (títulos, encabezados) no cuentan.
  - Dos hojas son la misma planilla si al menos el **80%** de las claves de la más chica están en la otra, con un mínimo de **5** renglones comparables.
- **Qué pasa con la segunda.** La segunda, en el orden del lote, no se procesa: no se llama al modelo ni se registra uso de IA.
  - Queda como hoja del lote en estado `PENDIENTE`, que ya significa «todavía no se leyó» y no entra en nada de lo que se aplica ni se confirma. Su `resumen` guarda con qué archivo y hoja se la tomó por igual (`igualA`) y sus filas ya leídas (`filasLeidas`). No hace falta migración.
  - La revisión muestra, arriba y una sola vez por hoja salteada, un aviso: «04-nombres-distintos.xlsx parece la misma planilla que 08-pdf-exportado.pdf: no la leímos», con el botón «Leerla igual».
- **«Leerla igual»** (`POST /api/organizaciones/:slug/importaciones/:id/hojas/:hojaId/leer`) procesa esa hoja con las filas guardadas, con las mismas funciones que la subida: IA, auditoría, control entre hojas con el resto del lote y aplicación de lo seguro.
  - Respeta los límites de IA, y solo se puede mientras la importación no está confirmada, descartada ni deshecha: si no, `409`.
  - Si la importación ya se aplicó, lo que se importó de las otras hojas no se toca: la hoja nueva solo suma sus filas seguras, y como sus jugadores están en la otra hoja, casi siempre van a revisión.
  - Si trae una categoría o un torneo del calendario que el circuito no tiene, no se crean solos: la pregunta ya se hizo al aplicar. Sus filas van a revisión, y si no dice su categoría, queda como error con el motivo.
- Si el lote queda con una sola hoja sin salteadas, todo sigue como antes.
- **Qué se compara.** Las hojas de ranking entre sí. Las planillas de zonas ([decisión 165](165-importar-un-torneo-en-curso.md)) no: su clave no son renglones de nombre y números, y comparar grillas era un cambio más grande que el problema.

## Por qué

- **Corta el problema antes de gastar IA.** La comparación es una cuenta sobre las filas ya leídas: no cuesta nada, y evita la llamada al modelo y los conflictos falsos.
- **No frena a nadie.** El lote sigue con lo demás, sin preguntar nada; y si el parecido era casual, un botón la lee.
- **Con los números en la clave, dos temporadas no se confunden.** El ranking de Tercera 2025 y el de 2026 tienen casi los mismos jugadores con otros puntos: con solo los nombres serían «la misma planilla» y se perdería una de las dos sin avisar. Son hojas distintas, y siguen por el camino de siempre.
- **`PENDIENTE` y el resumen, y no un estado nuevo.** Ya hay un estado que dice «no se leyó», y el resto del código ya lo trata como una hoja que no entra en nada. Evita una migración a días de la entrega.

## Qué se resigna

- **Un umbral.** Una planilla editada a mano, con más del 20% de los renglones cambiados, no se detecta como repetida; y una que se parece sin serlo se saltea (se lee con «Leerla igual»).
- **Los números tienen que coincidir tal como están en las hojas.** Si el PDF o un texto pegado traen una columna de posición que el Excel no tiene, los renglones no coinciden y las dos hojas se leen, como antes.
- **Solo se compara dentro del lote.** Subir mañana la planilla de ayer no se detecta: de eso se ocupa que la importación sea idempotente ([06-ia.md](../06-ia.md)).
- **«Leerla igual» solo mientras la importación está en revisión.** Si la primera hoja se importó entera sin dudas, la importación queda confirmada de una vez, y la salteada se avisa en el resultado; para leerla hay que importarla por separado.
- **Las planillas de zonas repetidas** se leen las dos veces.
