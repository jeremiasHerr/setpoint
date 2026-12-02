import { buscarPorNombre, coincideConElNombre, coincideConLaBusqueda, estaBuscando, seParecenLosNombres } from '@setpoint/shared';
import { describe, expect, it } from 'vitest';

const juan = { nombre: 'Juan Martín', apellido: 'Pérez' };

describe('coincideConElNombre', () => {
  it('encuentra por el nombre, por el apellido o por los dos, en cualquier orden', () => {
    expect(coincideConElNombre(juan, 'juan')).toBe(true);
    expect(coincideConElNombre(juan, 'perez')).toBe(true);
    expect(coincideConElNombre(juan, 'Juan Pérez')).toBe(true);
    expect(coincideConElNombre(juan, 'pérez juan')).toBe(true);
  });

  it('acepta el comienzo o un pedazo de cada palabra, sin tildes ni mayúsculas', () => {
    expect(coincideConElNombre(juan, 'ju pe')).toBe(true);
    expect(coincideConElNombre(juan, 'MARTIN')).toBe(true);
    expect(coincideConElNombre({ nombre: 'Lucas', apellido: 'Quilodrán' }, 'quilodran')).toBe(true);
  });

  it('pide que estén todas las palabras escritas', () => {
    expect(coincideConElNombre(juan, 'juan gomez')).toBe(false);
    expect(coincideConElNombre(juan, 'pedro')).toBe(false);
  });

  it('sin nada escrito coinciden todos', () => {
    expect(coincideConElNombre(juan, '')).toBe(true);
    expect(coincideConElNombre(juan, '   ')).toBe(true);
  });

  it('no tolera errores: la usa la importación', () => {
    expect(coincideConElNombre(juan, 'peres')).toBe(false);
  });
});

const tomas = { nombre: 'Tomás', apellido: 'Mengón' };

describe('coincideConLaBusqueda', () => {
  it('con menos de 3 letras todavía no filtra', () => {
    expect(coincideConLaBusqueda(juan, '')).toBe(true);
    expect(coincideConLaBusqueda(juan, 'xz')).toBe(true);
    expect(coincideConLaBusqueda(juan, 'x z')).toBe(true);
    expect(estaBuscando('xz')).toBe(false);
    expect(estaBuscando('xyz')).toBe(true);
  });

  it('desde la tercera letra filtra', () => {
    expect(coincideConLaBusqueda(juan, 'xyz')).toBe(false);
  });

  it('encuentra por nombre, apellido o los dos, como coincideConElNombre', () => {
    expect(coincideConLaBusqueda(juan, 'juan')).toBe(true);
    expect(coincideConLaBusqueda(juan, 'pérez juan')).toBe(true);
    expect(coincideConLaBusqueda(juan, 'ju pe')).toBe(true);
  });

  it('tolera una letra cambiada, de más, de menos o dos invertidas', () => {
    expect(coincideConLaBusqueda(tomas, 'tomas')).toBe(true);
    expect(coincideConLaBusqueda(tomas, 'tpmas')).toBe(true);
    expect(coincideConLaBusqueda(tomas, 'tomsa')).toBe(true);
    expect(coincideConLaBusqueda(tomas, 'tommas')).toBe(true);
    expect(coincideConLaBusqueda(tomas, 'toms')).toBe(true);
    expect(coincideConLaBusqueda(tomas, 'tpmas mengon')).toBe(true);
    expect(coincideConLaBusqueda(juan, 'peres')).toBe(true);
  });

  it('tolera errores mientras se escribe la palabra', () => {
    expect(coincideConLaBusqueda(tomas, 'tpm')).toBe(true);
    expect(coincideConLaBusqueda({ nombre: 'Lucas', apellido: 'Quilodrán' }, 'quilidr')).toBe(true);
  });

  it('con 6 letras o más tolera dos errores, con menos uno solo', () => {
    expect(coincideConLaBusqueda({ nombre: 'Lucas', apellido: 'Quilodrán' }, 'kilodran')).toBe(true);
    expect(coincideConLaBusqueda(tomas, 'tpmsa')).toBe(false);
  });

  it('cada palabra escrita tiene que parecerse a alguna del nombre', () => {
    expect(coincideConLaBusqueda(juan, 'juan gomez')).toBe(false);
    expect(coincideConLaBusqueda(juan, 'pedro')).toBe(false);
  });
});

describe('buscarPorNombre', () => {
  it('primero los escritos tal cual, y entre iguales en el orden en que venían', () => {
    const lista = [
      { nombre: 'Juan', apellido: 'Peres' },
      { nombre: 'Ana', apellido: 'Gómez' },
      { nombre: 'Juan', apellido: 'Pérez' },
      { nombre: 'Luis', apellido: 'Pérez' },
    ];
    expect(buscarPorNombre(lista, 'perez').map((p) => p.nombre + ' ' + p.apellido)).toEqual(['Juan Pérez', 'Luis Pérez', 'Juan Peres']);
  });
});

describe('seParecenLosNombres (decisión 186)', () => {
  const de = (nombre: string, apellido: string) => ({ nombre, apellido });

  it('encuentra los repetidos reales: un error de tipeo en el apellido', () => {
    expect(seParecenLosNombres(de('Marcelo', 'Luconi'), 'Marcelo Lucconi')).toBe(true);
    expect(seParecenLosNombres(de('Marcelo', 'Tomasela'), 'Marcelo Tomasella')).toBe(true);
    expect(seParecenLosNombres(de('Javier', 'Villarruel'), 'Javier Villarroel')).toBe(true);
  });

  it('no distingue tildes, mayúsculas, comas ni el orden', () => {
    expect(seParecenLosNombres(de('Marcelo', 'Luconi'), 'Luconi, Marcelo')).toBe(true);
    expect(seParecenLosNombres(de('Matías', 'Ibáñez'), 'IBANEZ MATIAS')).toBe(true);
    expect(seParecenLosNombres(de('Marcelo', 'Luconi'), 'Lucconi Marcelo')).toBe(true);
  });

  it('no junta a quienes solo comparten el nombre de pila o el apellido', () => {
    expect(seParecenLosNombres(de('Javier', 'Brizuela'), 'Javier Fontaine')).toBe(false);
    expect(seParecenLosNombres(de('Marcelo', 'Rojas'), 'Marcelo López')).toBe(false);
    expect(seParecenLosNombres(de('Juan', 'Pérez'), 'Pedro Pérez')).toBe(false);
  });

  it('compara palabras enteras: el comienzo de una palabra no alcanza', () => {
    expect(seParecenLosNombres(de('Marcelo', 'Luconi'), 'Marcelo Luc')).toBe(false);
  });

  it('en las palabras cortas tolera un error, y en las de 2 letras ninguno', () => {
    expect(seParecenLosNombres(de('Ana', 'Ruiz'), 'Anna Ruiz')).toBe(true);
    expect(seParecenLosNombres(de('Luis', 'Rios'), 'Luis Rivas')).toBe(false);
    expect(seParecenLosNombres(de('Li', 'Xu'), 'Li Xu')).toBe(true);
    expect(seParecenLosNombres(de('Li', 'Xu'), 'Lo Xu')).toBe(false);
  });

  it('en los apellidos compuestos no cuentan las partículas, y alcanza una palabra del apellido', () => {
    expect(seParecenLosNombres(de('Ana', 'De la Fuente'), 'Ana Fuentes')).toBe(true);
    expect(seParecenLosNombres(de('Ana', 'De la Fuente'), 'Ana de Fuente')).toBe(true);
    expect(seParecenLosNombres(de('Ana', 'Ríos Pereyra'), 'Ana Pereira')).toBe(true);
  });

  it('un nombre vacío no se parece a nadie', () => {
    expect(seParecenLosNombres(juanPerez, '')).toBe(false);
  });
});

const juanPerez = { nombre: 'Juan', apellido: 'Pérez' };
