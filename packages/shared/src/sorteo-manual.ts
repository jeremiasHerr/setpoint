// El modo manual con puestos (decisión 214): la organización ubica a algunos jugadores en una zona
// y un puesto, y el sistema sortea al resto en los lugares que quedan.

// Sin ranking, el puesto que se elige en la zona es la siembra: primero los 1.º de todas las
// zonas, de la A en adelante, después los 2.º, y así. Las zonas llegan con sus jugadores en orden.
export function siembraPorPuestos(zonas: { jugadorIds: number[] }[]): Map<number, number> {
  const posicion = new Map<number, number>();
  const filas = Math.max(0, ...zonas.map((z) => z.jugadorIds.length));
  for (let fila = 0; fila < filas; fila++) {
    for (const { jugadorIds } of zonas) {
      const jugadorId = jugadorIds[fila];
      if (jugadorId !== undefined) posicion.set(jugadorId, posicion.size + 1);
    }
  }
  return posicion;
}

// Dónde quedó un jugador mientras se carga el sorteo. `sorteado`: lo puso «Sortear el resto», y
// el próximo sorteo lo puede mover; si no, lo ubicó la organización y queda fijo.
export type Lugar = { grupo: string; puesto: number; sorteado: boolean };
export type Lugares = Record<number, Lugar>;

function mezclar<T>(lista: T[], azar: () => number): T[] {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(azar() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

type DatosDelResto = {
  // En orden de siembra.
  jugadorIds: number[];
  grupos: string[];
  // Cuántos entran como máximo en cada zona, y cuántos necesita como mínimo.
  capacidad: number;
  minimo: number;
  lugares: Lugares;
  // Sin ranking el resto sale entero al azar; con ranking va en orden de siembra, y cada vuelta
  // se reparte al azar entre las zonas, como en bombos.
  conRanking: boolean;
  azar?: () => number;
};

// Deja a los fijos donde están y ubica a todos los demás en los lugares libres, de a una vuelta
// de puestos. Primero completa las zonas que no llegan al mínimo, así ninguna queda corta aunque
// los fijos estén en los últimos puestos.
export function sortearElResto({ jugadorIds, grupos, capacidad, minimo, lugares, conRanking, azar = Math.random }: DatosDelResto): Lugares {
  const nuevos: Lugares = {};
  for (const [id, lugar] of Object.entries(lugares)) {
    if (!lugar.sorteado) nuevos[Number(id)] = lugar;
  }
  const ocupado = new Set(Object.values(nuevos).map((l) => `${l.grupo}:${l.puesto}`));
  const cantidad = new Map(grupos.map((g) => [g, 0]));
  for (const { grupo } of Object.values(nuevos)) cantidad.set(grupo, (cantidad.get(grupo) ?? 0) + 1);

  const sinLugar = jugadorIds.filter((id) => !(id in nuevos));
  const resto = conRanking ? sinLugar : mezclar(sinLugar, azar);

  for (const hastaElMinimo of [true, false]) {
    for (let puesto = 0; puesto < capacidad; puesto++) {
      for (const grupo of mezclar(grupos, azar)) {
        if (resto.length === 0) return nuevos;
        if (ocupado.has(`${grupo}:${puesto}`)) continue;
        if (hastaElMinimo && (cantidad.get(grupo) ?? 0) >= minimo) continue;
        nuevos[resto.shift()!] = { grupo, puesto, sorteado: true };
        ocupado.add(`${grupo}:${puesto}`);
        cantidad.set(grupo, (cantidad.get(grupo) ?? 0) + 1);
      }
    }
  }
  return nuevos;
}
