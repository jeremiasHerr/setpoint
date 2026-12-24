import type { InscripcionDelTorneo, InscripcionesDelTorneo } from '@setpoint/shared';
import { describe, expect, it } from 'vitest';
import { hojasDeInscriptos } from '../../src/modules/inscripciones/excel-de-inscriptos';

const inscripcion = (apellido: string, datos: Partial<InscripcionDelTorneo> = {}): InscripcionDelTorneo => ({
  id: 1,
  jugadorId: 1,
  nombre: 'Ana',
  apellido,
  estado: 'pagada',
  medio: 'efectivo',
  monto: 45000,
  fecha: '2026-12-01',
  reservaVence: null,
  deLaListaDeEspera: false,
  revision: null,
  ...datos,
});

const torneo = (datos: Partial<InscripcionesDelTorneo>) =>
  ({ inscripciones: [], listaDeEspera: [], bajas: [], ...datos }) as InscripcionesDelTorneo;

describe('hojasDeInscriptos', () => {
  it('pone primero a los que pagaron, por apellido, y después las reservas', () => {
    const [hoja] = hojasDeInscriptos(
      torneo({
        inscripciones: [
          inscripcion('Abad', { estado: 'reservando', medio: 'mercadopago', monto: null }),
          inscripcion('Vera'),
          inscripcion('Ñáñez'),
          inscripcion('Ojeda'),
        ],
      }),
    );
    expect(hoja.filas.map((f) => f[0])).toEqual(['Ñáñez', 'Ojeda', 'Vera', 'Abad']);
    expect(hoja.filas[0]).toEqual(['Ñáñez', 'Ana', 'Pagada', 'Efectivo', { plata: 45000 }, { dia: '2026-12-01' }]);
    expect(hoja.filas[3]).toEqual(['Abad', 'Ana', 'Reservando', null, null, { dia: '2026-12-01' }]);
  });

  it('suma las hojas de la lista de espera y de las bajas solo si hay alguien', () => {
    expect(hojasDeInscriptos(torneo({})).map((h) => h.nombre)).toEqual(['Inscriptos']);

    const hojas = hojasDeInscriptos(
      torneo({
        listaDeEspera: [{ id: 1, jugadorId: 1, nombre: 'Ana', apellido: 'Rivas', posicion: 1, fecha: '2026-12-02' }],
        bajas: [
          { id: 2, jugadorId: 2, nombre: 'Ana', apellido: 'Lagos', fecha: '2026-12-03', medio: 'mercadopago', monto: 45000, devolucion: 'pendiente' },
        ],
      }),
    );
    expect(hojas.map((h) => h.nombre)).toEqual(['Inscriptos', 'Lista de espera', 'Bajas']);
    expect(hojas[2].filas).toEqual([['Lagos', 'Ana', { dia: '2026-12-03' }, 'Mercado Pago', { plata: 45000 }, 'Pendiente']]);
  });
});
