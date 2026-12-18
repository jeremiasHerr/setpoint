# 221 — Las reglas para los agentes viven en AGENTS.md, y CLAUDE.md lo importa

**Estado:** aceptada — 18 de diciembre de 2026.

## Contexto

Las reglas para los agentes de IA estaban en dos archivos: `CLAUDE.md`, que Claude Code carga en cada sesión, y `AGENTS.md`, que es el que leen los otros agentes. AGENTS.md se escribió el 26 de noviembre a partir de CLAUDE.md y siguió creciendo: los comandos, la verificación antes de cerrar un cambio, la tipografía de Última luz, «no correr `npm audit fix --force`». CLAUDE.md se quedó en la versión de agosto.

Una revisión de las instrucciones encontró que se contradecían. CLAUDE.md decía que el código iba en inglés, y el repositorio está en español; decía que el W.O. «se registra como 6-0 6-0», y la [decisión 016](016-walkover-sin-sets-guardados.md) dice que no se guardan sets. Claude Code no veía nada de lo que AGENTS.md agregaba.

## Opciones consideradas

1. **CLAUDE.md importa AGENTS.md** (`@AGENTS.md`) y suma solo lo propio de Claude Code.
   - En contra: cada sesión de Claude Code carga unas 140 líneas más que antes.
2. **Mantener los dos y sincronizarlos a mano.**
   - En contra: ya se separaron una vez, y nada avisa cuando pasa.
3. **Dejar solo CLAUDE.md y borrar AGENTS.md.**
   - En contra: un integrante que use otro agente se queda sin reglas.

## Decisión

Opción 1, elegida por el grupo. Las reglas se escriben en `AGENTS.md`. `CLAUDE.md` lo importa y suma los imports de `docs/README.md`, `docs/02-dominio.md` y `docs/07-configurabilidad.md`, que Claude Code ya cargaba enteros en cada sesión y AGENTS.md solo nombra.

## Por qué

- **Una sola fuente:** una regla se escribe una vez y la ven todos los agentes, así que no pueden volver a contradecirse.
- **AGENTS.md era el más completo y el más nuevo**, y lo que tenía CLAUDE.md ya estaba ahí, salvo los imports.

## Qué se resigna

- **Más contexto en cada sesión de Claude Code**: unas 140 líneas, con comandos que no toda tarea necesita.
- **Lo que sea solo de Claude Code va en CLAUDE.md**, debajo del import, y hay que acordarse de no ponerlo en AGENTS.md.
