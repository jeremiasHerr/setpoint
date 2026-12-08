import type { JugadorDelSorteo, Lugares, ZonaSorteada } from '@setpoint/shared';

// La suma de las posiciones de siembra: si todas las zonas dan lo mismo, quedaron parejas.
export function sumaDeSiembra(zona: ZonaSorteada) {
  return zona.integrantes.reduce((total, integrante) => total + integrante.posicionSiembra, 0);
}

// Todos contra todos: una zona de 4 juega 6 partidos.
export function partidosDeZona(zonas: { integrantes: unknown[] }[]) {
  return zonas.reduce((total, { integrantes }) => total + (integrantes.length * (integrantes.length - 1)) / 2, 0);
}

// En el modo manual, cada zona como va quedando: un lugar por puesto, vacío o con su jugador
// (decisión 214). `integrantes` son los mismos, sin los lugares vacíos.
export type ZonaACargar = { grupo: string; puestos: (JugadorDelSorteo | null)[]; integrantes: JugadorDelSorteo[] };

// Cada uno queda en el puesto en que lo pusieron, con o sin ranking.
export function zonasDeLosLugares(jugadores: JugadorDelSorteo[], letras: string[], lugares: Lugares, capacidad: number): ZonaACargar[] {
  return letras.map((grupo) => {
    const puestos: (JugadorDelSorteo | null)[] = Array.from({ length: capacidad }, () => null);
    for (const j of jugadores) {
      const lugar = lugares[j.jugadorId];
      if (lugar?.grupo === grupo) puestos[lugar.puesto] = j;
    }
    return { grupo, puestos, integrantes: puestos.filter((j) => j !== null) };
  });
}

// Los lugares de un borrador ya guardado, para seguir desde ahí: quedan todos fijos.
export function lugaresDeLasZonas(zonas: ZonaSorteada[] | null): Lugares {
  return Object.fromEntries(
    (zonas ?? []).flatMap((z) => z.integrantes.map((i, puesto) => [i.jugadorId, { grupo: z.grupo, puesto, sorteado: false }])),
  );
}
