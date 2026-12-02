# 182 — La subida de Importar planilla muestra las planillas que acepta, y se pueden soltar y quitar archivos

**Estado:** aceptada — 2 de diciembre de 2026. Reemplaza en parte a la [decisión 141](141-pdf-y-texto-pegado-en-la-importacion.md): cómo se ofrece subir un archivo o pegar el texto. Qué formatos se leen no cambia.

## Contexto

La tarjeta de subida abría con dos párrafos que explicaban qué se puede subir, y seguía con dos chips, «Subir archivos» y «Pegar el texto». El chip activo se veía igual que el botón principal, así que parecían botones y no un selector, y había que elegir una forma antes de empezar. Además, la organización ya reconoce su planilla a la vista: leer un párrafo para saber si la suya entra era un paso de más.

## Opciones consideradas

1. **Sin selector, con un link al texto y las planillas dibujadas.** Los archivos son el camino por defecto, con dos dibujos (el ranking y las zonas) en lugar de los párrafos, y debajo un «¿Lo tenés como texto? Pegalo acá».
   - En contra: pegar texto queda un paso más escondido.
2. **Un selector segmentado de dos opciones en un riel gris.**
   - En contra: seguía siendo una elección antes de empezar.
3. **Los archivos y el texto a la vista a la vez.**
   - En contra: el formulario es más largo, y si se completan los dos hay que decir cuál vale.

## Decisión

Opción 1, elegida por el grupo, a partir de una maqueta.

- **Las planillas dibujadas.** Dos miniaturas con su epígrafe: «Ranking» (Excel, CSV o PDF) y «Zonas de un torneo» (PDF, con los resultados). En «Importar un torneo que ya empezó» van primero las zonas y el ranking queda como «si querés».
- **Soltar archivos.** El área acepta archivos arrastrados; mientras hay uno encima, el borde pasa a 2 px `noche` y el fondo a `papel`, y dice «Soltalos para subirlos». Lo que no es .xlsx, .xls, .csv o .pdf no se suma y se avisa.
- **Una lista de lo elegido.** Con archivos, las miniaturas se reemplazan por una fila por archivo, con su tamaño y «Quitar». Elegir o soltar suma a la lista, no la reemplaza.
- **El texto, detrás de un link.** «Pegalo acá» cambia el área por el campo, y «Subilo» vuelve.

## Por qué

- **Se entiende sin leer.** El dibujo dice qué planilla va mejor que un párrafo, y la organización la reconoce.
- **No hay nada que parezca un botón y no lo sea.** Los dos caminos dejan de competir: uno es el área, el otro un link.
- **El borde es sólido, no punteado.** En este sistema el punteado significa «pendiente», y una zona de soltar no está pendiente de nada.
- **Soltar y quitar** eran lo que faltaba para subir varios archivos sin volver a elegirlos todos.

## Qué se resigna

- **Pegar texto queda un paso más escondido.** Es el camino menos usado, y es un clic.
- **Las miniaturas son dibujos fijos**, que no se parecen exactamente a la planilla de cada circuito.
- **«En Excel todavía no se leen» las zonas** queda dicho solo como «PDF» en el epígrafe, sin la aclaración.
