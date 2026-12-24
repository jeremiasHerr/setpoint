import { describe, expect, it } from 'vitest';
import {
  asignarPuestos,
  puntosVigentes,
  tablaDeCategoria,
  temporadaDeCategoria,
  type MovimientoDeRanking,
  type TorneoDeLaTemporada,
} from '../../src/modules/ranking/ranking';

let proximoId = 1;

function movimiento(jugadorId: number, etapaId: number | null, puntos: number, fecha = '2026-01-01'): MovimientoDeRanking {
  return { id: proximoId++, jugadorId, etapaId, puntos, fecha: new Date(fecha) };
}

// Un movimiento por casillero, en el orden Primavera, Verano, Pretemporada, Otoño, Invierno.
function casilleros(jugadorId: number, puntos: number[]) {
  return puntos.map((p, i) => movimiento(jugadorId, i + 1, p));
}

describe('puntosVigentes', () => {
  // Ranking real de Tercera 2026 (02-dominio.md §7.2).
  it('suma los casilleros y da los acumulados del ranking real', () => {
    const puntos = puntosVigentes([
      ...casilleros(1, [10, 15, 50, 15, 75]), // German Fernández
      ...casilleros(2, [15, 10, 10, 50, 25]), // Diego Jacinto
      ...casilleros(3, [0, 0, 100, 0, 0]), // Juan Maffei
    ]);

    expect(puntos.get(1)).toBe(165);
    expect(puntos.get(2)).toBe(110);
    expect(puntos.get(3)).toBe(100);
  });

  it('al volver a jugarse una etapa, sus puntos reemplazan a los del año anterior', () => {
    const puntos = puntosVigentes([
      movimiento(1, 1, 100, '2025-10-01'), // Primavera 25
      movimiento(1, 2, 25, '2026-01-15'), // Verano
      movimiento(1, 1, 15, '2026-10-01'), // Primavera 26
    ]);

    expect(puntos.get(1)).toBe(40);
  });

  it('el reemplazo no depende del orden en que llegan los movimientos', () => {
    const puntos = puntosVigentes([movimiento(1, 1, 15, '2026-10-01'), movimiento(1, 1, 100, '2025-10-01')]);

    expect(puntos.get(1)).toBe(15);
  });

  it('con la misma fecha vale el movimiento cargado después', () => {
    const puntos = puntosVigentes([movimiento(1, 1, 50, '2026-10-01'), movimiento(1, 1, 75, '2026-10-01')]);

    expect(puntos.get(1)).toBe(75);
  });

  it('el casillero de un jugador no pisa el de otro', () => {
    const puntos = puntosVigentes([movimiento(1, 1, 100, '2025-10-01'), movimiento(2, 1, 75, '2026-10-01')]);

    expect(puntos.get(1)).toBe(100);
    expect(puntos.get(2)).toBe(75);
  });

  it('los ajustes manuales no ocupan casillero: se suman todos', () => {
    const puntos = puntosVigentes([movimiento(1, 1, 50), movimiento(1, null, 10), movimiento(1, null, -5)]);

    expect(puntos.get(1)).toBe(55);
  });

  it('un jugador sin movimientos no figura', () => {
    expect(puntosVigentes([]).has(1)).toBe(false);
  });
});

describe('asignarPuestos', () => {
  it('ordena de más a menos puntos', () => {
    const puestos = asignarPuestos(new Map([[1, 110], [2, 165], [3, 100]]));

    expect([puestos.get(2), puestos.get(1), puestos.get(3)]).toEqual([1, 2, 3]);
  });

  it('los empatados comparten puesto y el siguiente saltea los lugares ocupados', () => {
    const puestos = asignarPuestos(new Map([[1, 100], [2, 50], [3, 50], [4, 0]]));

    expect([puestos.get(1), puestos.get(2), puestos.get(3), puestos.get(4)]).toEqual([1, 2, 2, 4]);
  });
});

describe('tablaDeCategoria', () => {
  const jugadores = [
    { id: 1, nombre: 'German', apellido: 'Fernández' },
    { id: 2, nombre: 'Diego', apellido: 'Jacinto' },
    { id: 3, nombre: 'Ana', apellido: 'Zapata' },
    { id: 4, nombre: 'Bruno', apellido: 'Acosta' },
  ];

  it('ordena por puesto y, entre empatados, por apellido', () => {
    const filas = tablaDeCategoria(jugadores, [movimiento(1, 1, 100), movimiento(2, 1, 50)]);

    expect(filas.map((f) => [f.apellido, f.puesto, f.puntos])).toEqual([
      ['Fernández', 1, 100],
      ['Jacinto', 2, 50],
      ['Acosta', 3, 0],
      ['Zapata', 3, 0],
    ]);
  });

  it('de cada casillero muestra solo el vigente, con el año del que salió', () => {
    const filas = tablaDeCategoria(jugadores, [
      movimiento(1, 1, 10, '2025-10-01'), // Primavera 25
      movimiento(1, 1, 15, '2026-10-01'), // Primavera 26 lo reemplaza
      movimiento(1, 2, 25, '2026-01-01'), // Verano 26, importado (decisión 008)
    ]);

    expect(filas[0].casilleros).toEqual([
      { etapaId: 1, puntos: 15, anio: 2026 },
      { etapaId: 2, puntos: 25, anio: 2026 },
    ]);
  });

  it('un ajuste manual suma al total sin ocupar casillero', () => {
    const [fila] = tablaDeCategoria([jugadores[0]], [movimiento(1, 1, 50), movimiento(1, null, 5)]);

    expect(fila.puntos).toBe(55);
    expect(fila.casilleros).toEqual([{ etapaId: 1, puntos: 50, anio: 2026 }]);
  });

  it('un casillero en 0 no se lista', () => {
    const [fila] = tablaDeCategoria([jugadores[0]], [movimiento(1, 1, 0)]);

    expect(fila.casilleros).toEqual([]);
  });
});

describe('temporadaDeCategoria', () => {
  const HOY = '2026-12-01';
  const temporadaDe = (torneos: TorneoDeLaTemporada[]) => temporadaDeCategoria(torneos, HOY);
  const torneo = (datos: Partial<TorneoDeLaTemporada> & { id: number; estado: string }): TorneoDeLaTemporada => ({
    slugPublico: null,
    nombre: `Torneo ${datos.id}`,
    etapaId: 1,
    fechaInicio: null,
    cierreInscripcion: null,
    lugaresLibres: 8,
    ...datos,
  });

  it('sin torneos, no hay nada en juego ni abierto', () => {
    expect(temporadaDe([])).toEqual({ enJuego: null, inscripcionAbierta: null });
  });

  it('en juego es la edición de un torneo del calendario que se está jugando', () => {
    const { enJuego } = temporadaDe([torneo({ id: 1, nombre: 'Primavera 2026', estado: 'GRUPOS_EN_CURSO', etapaId: 3 })]);

    expect(enJuego).toEqual({ nombre: 'Primavera 2026', etapaId: 3 });
  });

  it('un torneo suelto que se está jugando no está en juego: no cambia ningún casillero', () => {
    expect(temporadaDe([torneo({ id: 1, estado: 'ELIMINATORIAS', etapaId: null })]).enJuego).toBeNull();
  });

  it('con dos jugándose, en juego es el que arrancó más tarde', () => {
    const { enJuego } = temporadaDe([
      torneo({ id: 1, nombre: 'Invierno', estado: 'ELIMINATORIAS', etapaId: 5, fechaInicio: new Date('2026-07-01') }),
      torneo({ id: 2, nombre: 'Primavera', estado: 'GRUPOS_EN_CURSO', etapaId: 1, fechaInicio: new Date('2026-10-01') }),
    ]);

    expect(enJuego?.nombre).toBe('Primavera');
  });

  it('un publicado no está en juego: es el de la inscripción abierta', () => {
    const temporada = temporadaDe([
      torneo({ id: 7, slugPublico: 'verano-26-27', nombre: 'Verano 26/27', estado: 'PUBLICADO', cierreInscripcion: new Date('2026-12-07') }),
    ]);

    expect(temporada.enJuego).toBeNull();
    expect(temporada.inscripcionAbierta).toEqual({ id: 7, slugPublico: 'verano-26-27', nombre: 'Verano 26/27', cierreInscripcion: '2026-12-07' });
  });

  it('con dos abiertos, va el que cierra primero, y uno sin fecha de cierre va último', () => {
    const { inscripcionAbierta } = temporadaDe([
      torneo({ id: 1, estado: 'PUBLICADO' }),
      torneo({ id: 2, estado: 'PUBLICADO', cierreInscripcion: new Date('2026-12-20') }),
      torneo({ id: 3, estado: 'PUBLICADO', cierreInscripcion: new Date('2026-12-07') }),
    ]);

    expect(inscripcionAbierta?.id).toBe(3);
  });

  it('uno lleno o con la fecha de cierre pasada va después del que todavía recibe inscriptos (decisión 223)', () => {
    const { inscripcionAbierta } = temporadaDe([
      torneo({ id: 1, estado: 'PUBLICADO', cierreInscripcion: new Date('2026-11-20') }),
      torneo({ id: 2, estado: 'PUBLICADO', cierreInscripcion: new Date('2026-12-05'), lugaresLibres: 0 }),
      torneo({ id: 3, estado: 'PUBLICADO', cierreInscripcion: new Date('2026-12-20') }),
    ]);

    expect(inscripcionAbierta?.id).toBe(3);
  });

  it('el que cierra hoy todavía recibe inscriptos', () => {
    const { inscripcionAbierta } = temporadaDe([
      torneo({ id: 1, estado: 'PUBLICADO', cierreInscripcion: new Date('2026-12-20') }),
      torneo({ id: 2, estado: 'PUBLICADO', cierreInscripcion: new Date(HOY) }),
    ]);

    expect(inscripcionAbierta?.id).toBe(2);
  });

  it('el lugar pesa más que la fecha: con el cierre pasado todavía se anotan, y lleno no', () => {
    const { inscripcionAbierta } = temporadaDe([
      torneo({ id: 1, estado: 'PUBLICADO', cierreInscripcion: new Date('2026-12-10'), lugaresLibres: 0 }),
      torneo({ id: 2, estado: 'PUBLICADO', cierreInscripcion: new Date('2026-11-29') }),
      torneo({ id: 3, estado: 'PUBLICADO', cierreInscripcion: new Date('2026-11-20'), lugaresLibres: 0 }),
    ]);

    expect(inscripcionAbierta?.id).toBe(2);
  });

  it('si están todos llenos, va igual el que cierra primero', () => {
    const { inscripcionAbierta } = temporadaDe([
      torneo({ id: 1, estado: 'PUBLICADO', cierreInscripcion: new Date('2026-12-10'), lugaresLibres: 0 }),
      torneo({ id: 2, estado: 'PUBLICADO', cierreInscripcion: new Date('2026-12-05'), lugaresLibres: 0 }),
    ]);

    expect(inscripcionAbierta?.id).toBe(2);
  });

  it('un torneo suelto con la inscripción abierta también va: se anota cualquiera de la categoría', () => {
    expect(temporadaDe([torneo({ id: 4, estado: 'PUBLICADO', etapaId: null })]).inscripcionAbierta?.id).toBe(4);
  });
});
