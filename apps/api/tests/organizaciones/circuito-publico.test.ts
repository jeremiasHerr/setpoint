import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { SLUGS_RESERVADOS } from '../../src/lib/slug';
import { avance, campeones, seJugaronLasFinales, type PartidoDelCircuito } from '../../src/modules/organizaciones/circuito-publico';

const persona = (id: number) => ({ id, nombre: 'Jugador', apellido: `N${id}` });

function partido(datos: Partial<PartidoDelCircuito> & { gano?: number }): PartidoDelCircuito {
  const { gano, ...resto } = datos;
  return {
    cuadro: 'CAMPEONATO',
    ronda: 1,
    jugadorAId: 1,
    jugadorBId: 2,
    ganadorId: gano ?? null,
    ganador: gano ? persona(gano) : null,
    estado: gano ? 'JUGADA' : 'PENDIENTE_COORDINACION',
    fechaAcordada: null,
    ...resto,
  };
}

const deZona = (datos: Parameters<typeof partido>[0]) => partido({ cuadro: null, ronda: null, ...datos });

describe('campeones', () => {
  const semis = [partido({ gano: 1 }), partido({ gano: 3, jugadorAId: 3, jugadorBId: 4 })];

  it('son los que ganaron la última ronda de cada cuadro', () => {
    const partidos = [
      deZona({ gano: 5 }),
      ...semis,
      partido({ ronda: 2, gano: 3 }),
      partido({ cuadro: 'COMPLEMENTARIA', ronda: 1, gano: 6 }),
    ];
    expect(campeones(partidos)).toMatchObject({ campeon: { jugadorId: 3 }, campeonDelConsuelo: { jugadorId: 6 } });
  });

  it('sin cuadro consuelo, no hay campeón del consuelo', () => {
    expect(campeones([...semis, partido({ ronda: 2, gano: 1 })])).toMatchObject({ campeon: { jugadorId: 1 }, campeonDelConsuelo: null });
  });

  it('una final cancelada no tiene campeón', () => {
    expect(campeones([...semis, partido({ ronda: 2, estado: 'CANCELADA' })])).toBeNull();
  });
});

describe('seJugaronLasFinales', () => {
  it('espera a los dos cuadros', () => {
    const principal = partido({ gano: 1 });
    expect(seJugaronLasFinales([principal, partido({ cuadro: 'COMPLEMENTARIA' })])).toBe(false);
    expect(seJugaronLasFinales([principal, partido({ cuadro: 'COMPLEMENTARIA', gano: 2 })])).toBe(true);
  });
});

describe('avance', () => {
  it('cuenta los partidos del momento, y el doble W.O. como jugado', () => {
    const partidos = [deZona({ gano: 1 }), deZona({ estado: 'DOBLE_WALKOVER' }), deZona({}), partido({ gano: 1 }), partido({})];
    expect(avance(partidos, 'zonas')).toEqual({ jugados: 2, partidos: 3 });
    expect(avance(partidos, 'cuadros')).toEqual({ jugados: 1, partidos: 2 });
  });
});

describe('SLUGS_RESERVADOS', () => {
  // Una ruta nueva que no esté en la lista dejaría sin página al circuito que ya se llame así.
  it('tiene el primer tramo de todas las rutas de la web', () => {
    const app = readFileSync(resolve(__dirname, '../../../web/src/App.tsx'), 'utf8');
    const tramos = [...app.matchAll(/path="\/([a-z-]+)/g)].map((m) => m[1]);
    expect(tramos.length).toBeGreaterThan(10);
    expect([...new Set(tramos)].filter((t) => !SLUGS_RESERVADOS.includes(t))).toEqual([]);
  });
});
