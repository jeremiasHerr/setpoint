import { describe, expect, it } from 'vitest';
import { planDeUnion, type FichaParaUnir } from '../../src/modules/jugadores/union';

// Unir a un repetido (decisión 187): qué se mueve y qué lo impide.
const ficha = (cambios: Partial<FichaParaUnir>): FichaParaUnir => ({
  id: 1,
  nombre: 'Marcelo',
  apellido: 'Luconi',
  usuarioId: null,
  conRevision: false,
  telefono: null,
  email: null,
  dni: null,
  fotoUrl: null,
  inscripciones: [],
  partidos: 0,
  movimientos: 0,
  resultadosPropuestos: 0,
  ...cambios,
});

const queda = ficha({ id: 1, movimientos: 3 });
const otro = ficha({
  id: 2,
  apellido: 'Lucconi',
  partidos: 3,
  inscripciones: [{ torneoId: 7, torneo: 'Verano 2026 · Segunda' }],
});

describe('planDeUnion', () => {
  it('cuenta lo que pasa del otro al que queda', () => {
    const { simulacion } = planDeUnion(queda, otro, 0);
    expect(simulacion).toMatchObject({
      inscripciones: ['Verano 2026 · Segunda'],
      partidos: 3,
      movimientos: 0,
      pasaLaCuenta: false,
      impedimentos: [],
    });
  });

  it('no deja unir a alguien con él mismo', () => {
    expect(planDeUnion(queda, queda, 0).simulacion.impedimentos).toHaveLength(1);
  });

  it('no deja unir si los dos están en el mismo torneo', () => {
    const q = ficha({ id: 1, inscripciones: [{ torneoId: 7, torneo: 'Verano 2026 · Segunda' }] });
    expect(planDeUnion(q, otro, 0).simulacion.impedimentos).toEqual(['Los dos están en Verano 2026 · Segunda.']);
  });

  it('no deja unir a dos que jugaron entre ellos', () => {
    expect(planDeUnion(queda, otro, 1).simulacion.impedimentos[0]).toContain('jugaron entre ellos');
  });

  it('no deja unir dos cuentas distintas, pero sí la misma o ninguna', () => {
    expect(planDeUnion(ficha({ usuarioId: 10 }), ficha({ id: 2, usuarioId: 11 }), 0).simulacion.impedimentos).toHaveLength(1);
    expect(planDeUnion(ficha({ usuarioId: 10 }), ficha({ id: 2, usuarioId: 10 }), 0).simulacion.impedimentos).toHaveLength(0);
  });

  it('no deja unir con una vinculación para revisar, de cualquiera de los dos', () => {
    expect(planDeUnion(ficha({ conRevision: true }), otro, 0).simulacion.impedimentos).toHaveLength(1);
    expect(planDeUnion(queda, ficha({ id: 2, conRevision: true }), 0).simulacion.impedimentos).toHaveLength(1);
  });

  it('pasa la cuenta del otro solo si el que queda no tiene', () => {
    const conCuenta = ficha({ id: 2, usuarioId: 11 });
    expect(planDeUnion(queda, conCuenta, 0)).toMatchObject({ herencia: { usuarioId: 11 }, simulacion: { pasaLaCuenta: true } });
    expect(planDeUnion(ficha({ usuarioId: 10 }), conCuenta, 0).herencia.usuarioId).toBeUndefined();
  });

  it('el que queda toma del otro solo los datos que le faltan', () => {
    const q = ficha({ telefono: '299 111' });
    const o = ficha({ id: 2, telefono: '299 222', email: 'a@b.com', dni: '30111222' });
    expect(planDeUnion(q, o, 0).herencia).toEqual({ email: 'a@b.com', dni: '30111222' });
  });
});
