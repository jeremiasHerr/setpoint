# 231 — Un tope de gasto diario de la IA para todos los circuitos juntos

**Estado:** aceptada — 25 de diciembre de 2026. Reemplaza en parte a la [121](121-limites-de-la-ia.md), que dejó pendiente el tope de la plataforma.

*Tomada durante la implementación: revisar el monto*

## Contexto

El gasto de la IA va a la cuenta de Setpoint. Cada organización tiene un tope de US$ 2 por día, pero registrar una organización es gratis, así que la suma de todas no tenía límite. La [decisión 121](121-limites-de-la-ia.md) lo había dejado para cuando hubiera más de un circuito real.

## Opciones consideradas

1. **Un tope diario entre todas las organizaciones, con la misma tabla `UsoIA`.**
   - En contra: si alguien lo agota, la IA se apaga hasta el otro día también para los circuitos que no gastaron nada.
2. **Solo el límite de gasto de la consola de Anthropic.**
   - En contra: es mensual y no avisa por qué; al llegar, la importación falla con un error genérico hasta que alguien lo suba.
3. **La IA habilitada a mano para cada organización.**
   - En contra: el circuito nuevo sube su planilla y queda configurado ([07](../07-configurabilidad.md) §1.1), y así tendría que esperar que alguien lo habilite.

## Decisión

Opción 1.

- **US$ 5 en las últimas 24 horas entre todas las organizaciones** (`IA_TOPE_DIARIO_TOTAL_USD`), con la misma cuenta que el tope de cada una. Pasado, `429 TOPE_TOTAL_DE_GASTO_IA`, y queda en el registro de la API.
- **La web dice que es de Setpoint** y no del circuito, y qué se puede hacer a mano mientras tanto.
- **El límite mensual de la consola de Anthropic se pone igual** ([11-publicar.md](../11-publicar.md)): es el que vale si falla la cuenta nuestra.

## Por qué

- **Acota lo que se puede perder en un día** sin pedirle nada a los circuitos. US$ 5 son unas 80 planillas como la de POLENTA.
- **No suma tablas ni consultas:** la misma consulta que mira el gasto de la organización trae el de todas.

## Qué se resigna

- **Un circuito puede quedarse sin IA por el gasto de otros.** Cargar a mano sigue andando, y el tope se sube con una variable.
- **El gasto se conoce después de la respuesta**, como en la 121: varios pedidos a la vez pueden pasarse un poco.
