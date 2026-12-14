import { describe, expect, it } from 'vitest';
import { formasDelNombre, nombreCompleto, nombreEnFrase, nombresEnFrase } from '@setpoint/shared';

describe('nombre de un jugador (decisión 218)', () => {
  it('se abrevia de a poco: el segundo nombre el primero y, si no alcanza, queda el apellido', () => {
    expect(formasDelNombre('Tomas Agustin')).toEqual(['Tomas Agustin', 'Tomas A.', 'T.', '']);
    expect(formasDelNombre('Juan Carlos Maria')).toEqual(['Juan Carlos Maria', 'Juan C. M.', 'J.', '']);
  });

  it('son siempre cuatro, para abreviar parejo a los dos de un partido', () => {
    expect(formasDelNombre('Tomas')).toEqual(['Tomas', 'Tomas', 'T.', '']);
    expect(formasDelNombre('T.')).toEqual(['T.', 'T.', 'T.', '']);
  });

  it('no le pone inicial a las partículas, y conserva las tildes', () => {
    expect(formasDelNombre('María de los Ángeles')).toEqual(['María de los Ángeles', 'María Á.', 'M.', '']);
  });

  it('aguanta espacios de más y un nombre vacío', () => {
    expect(formasDelNombre('  Tomas   Agustin ')[0]).toBe('Tomas Agustin');
    expect(formasDelNombre('')).toEqual(['', '', '', '']);
    expect(nombreCompleto({ nombre: '', apellido: 'Mengon' })).toBe('Mengon');
  });

  it('en una frase va el primer nombre, salvo que los dos queden iguales', () => {
    const tomas = { nombre: 'Tomas Agustin', apellido: 'Mengon' };
    expect(nombreEnFrase(tomas)).toBe('Tomas Mengon');
    expect(nombresEnFrase(tomas, { nombre: 'Lucas', apellido: 'Bravo' })).toEqual(['Tomas Mengon', 'Lucas Bravo']);
    expect(nombresEnFrase({ nombre: 'Juan Carlos', apellido: 'Pérez' }, { nombre: 'Juan Martin', apellido: 'Pérez' })).toEqual([
      'Juan Carlos Pérez',
      'Juan Martin Pérez',
    ]);
  });
});
