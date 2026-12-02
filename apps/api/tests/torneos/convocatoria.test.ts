import { describe, expect, it } from 'vitest';
import { convocatoriaSchema } from '@setpoint/shared';

const minima = { nombre: 'Torneo Primavera 26', categorias: [{ categoria: 'Tercera', cupo: 32 }] };

function errores(datos: unknown) {
  const resultado = convocatoriaSchema.safeParse(datos);
  return resultado.success ? [] : resultado.error.issues.map((i) => i.path.join('.'));
}

describe('convocatoriaSchema', () => {
  it('completa con los valores de POLENTA lo que no llega', () => {
    const datos = convocatoriaSchema.parse(minima);
    expect(datos).toMatchObject({
      etapa: null,
      cantidadGrupos: 8,
      jugadoresPorGrupo: 4,
      clasificanPorGrupo: 2,
      tieneComplementaria: true,
      setsPorPartido: 3,
      puntoDeOro: true,
      terceroSet: 'super_tiebreak',
      plazoGruposDias: 21,
      plazoPorRondaDias: 7,
      modoInscripcion: 'cerrada',
      sedeGrupos: 'libre',
      sedeEliminatorias: 'designada',
    });
  });

  it('acepta zonas de 3 a 6 y rechaza el resto', () => {
    expect(errores({ ...minima, jugadoresPorGrupo: 2 })).toContain('jugadoresPorGrupo');
    expect(errores({ ...minima, jugadoresPorGrupo: 7 })).toContain('jugadoresPorGrupo');
    expect(errores({ ...minima, jugadoresPorGrupo: 4.5 })).toContain('jugadoresPorGrupo');
    expect(errores({ ...minima, jugadoresPorGrupo: 6, categorias: [{ categoria: 'Tercera', cupo: 48 }] })).toEqual([]);
  });

  it('el cupo no pasa de grupos × jugadores por grupo', () => {
    const cupo = (n: number) => [{ categoria: 'Tercera', cupo: n }];
    expect(errores({ ...minima, jugadoresPorGrupo: 3, categorias: cupo(25) })).toContain('categorias.0.cupo');
    expect(errores({ ...minima, jugadoresPorGrupo: 3, categorias: cupo(24) })).toEqual([]);
    expect(errores({ ...minima, jugadoresPorGrupo: 5, categorias: cupo(40) })).toEqual([]);
    expect(errores({ ...minima, jugadoresPorGrupo: 5, categorias: cupo(41) })).toContain('categorias.0.cupo');
  });

  it('los que clasifican dejan al menos a uno en la zona', () => {
    const chica = [{ categoria: 'Tercera', cupo: 24 }];
    expect(errores({ ...minima, categorias: chica, jugadoresPorGrupo: 3, clasificanPorGrupo: 3 })).toContain('clasificanPorGrupo');
    expect(errores({ ...minima, categorias: chica, jugadoresPorGrupo: 3, clasificanPorGrupo: 2 })).toEqual([]);
    expect(errores({ ...minima, jugadoresPorGrupo: 6, clasificanPorGrupo: 5, categorias: [{ categoria: 'Tercera', cupo: 48 }] })).toEqual([]);
    expect(errores({ ...minima, jugadoresPorGrupo: 6, clasificanPorGrupo: 6, categorias: [{ categoria: 'Tercera', cupo: 48 }] })).toContain('clasificanPorGrupo');
  });

  it('pide al menos una categoría', () => {
    expect(errores({ ...minima, categorias: [] })).toContain('categorias');
  });

  it('rechaza categorías repetidas sin importar mayúsculas', () => {
    const categorias = [
      { categoria: 'Tercera', cupo: 32 },
      { categoria: 'tercera', cupo: 16 },
    ];
    expect(errores({ ...minima, categorias })).toContain('categorias');
  });

  it('no deja un cupo mayor a los lugares de los grupos', () => {
    expect(errores({ ...minima, cantidadGrupos: 4 })).toContain('categorias.0.cupo');
    expect(errores({ ...minima, cantidadGrupos: 8 })).toEqual([]);
  });

  it('no deja clasificar a los cuatro del grupo', () => {
    expect(errores({ ...minima, clasificanPorGrupo: 4 })).toContain('clasificanPorGrupo');
  });

  it('pide que la inscripción cierre antes del inicio', () => {
    const fechas = { cierreInscripcion: '2026-10-10', fechaInicio: '2026-10-06' };
    expect(errores({ ...minima, ...fechas })).toContain('cierreInscripcion');
    expect(errores({ ...minima, cierreInscripcion: '2026-09-26', fechaInicio: '2026-10-06' })).toEqual([]);
  });

  it('solo acepta partidos al mejor de 3 o de 5', () => {
    expect(errores({ ...minima, setsPorPartido: 4 })).toContain('setsPorPartido');
  });
});
