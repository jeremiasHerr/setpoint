// La orquestación de la lectura de zonas: IA, auditoría y un reintento con los problemas globales.
// Sin llamadas reales: cada test define qué devuelve la IA en cada intento.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { extraerZonasConIA, type ResultadoExtraccionZonas } from '../../src/modules/padron/importacion/extraer-zonas-con-ia';
import { grillaDeTrozos } from '../../src/modules/padron/importacion/leer-grilla-zonas';
import { trozosDelPdf } from '../../src/modules/padron/importacion/leer-pdf';
import { procesarZonas } from '../../src/modules/padron/importacion/procesar-zonas';
import { respuestaPerfecta } from './interprete-zonas';

vi.mock('../../src/modules/padron/importacion/extraer-zonas-con-ia', () => ({
  MODELO: 'modelo-de-prueba',
  extraerZonasConIA: vi.fn(),
}));
const extraer = vi.mocked(extraerZonasConIA);

const CONTEXTO = { archivo: '11-zonas-tercera.pdf', etapas: ['Primavera', 'Verano'], categorias: ['Segunda', 'Tercera'], hoy: new Date('2026-11-29') };
const TOKENS = { entrada: 3000, salida: 2000 };

const grilla = async () => grillaDeTrozos(await trozosDelPdf(readFileSync(join(__dirname, '../fixtures/11-zonas-tercera.pdf'))))!;

const correcta = (g: Awaited<ReturnType<typeof grilla>>): ResultadoExtraccionZonas => ({
  ok: true,
  respuesta: { ...respuestaPerfecta(g), edicion: 'Verano 2026', categoria: 'Tercera', etapa: 'Verano', anio: 2026 },
  crudo: '{}',
  tokens: TOKENS,
});

beforeEach(() => extraer.mockReset());

describe('procesarZonas', () => {
  it('lee y audita en un intento: cuenta las zonas seguras y las que van a revisión', async () => {
    const g = await grilla();
    extraer.mockResolvedValueOnce(correcta(g));

    const r = await procesarZonas(g, CONTEXTO);

    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.intentos).toBe(1);
    expect(r.tokens).toEqual(TOKENS);
    expect(r.torneo).toMatchObject({
      titulo: 'TORNEO POLENTA VERANO 2026 - TERCERA',
      edicion: 'Verano 2026',
      categoria: 'Tercera',
      etapa: 'Verano',
      anio: 2026,
      cantidadDeZonas: 7,
      jugadores: 28,
      partidos: 42,
      jugados: 42,
      mejoresTerceros: true,
      mejoresCuartos: true,
      zonasSeguras: 5,
      zonasARevisar: 2,
      problemas: [],
    });
  });

  it('el mensaje lleva el título, las categorías, las celdas numeradas y los totales', async () => {
    const g = await grilla();
    extraer.mockResolvedValueOnce(correcta(g));
    await procesarZonas(g, CONTEXTO);
    const mensaje = extraer.mock.calls[0][0];
    expect(mensaje).toContain('<titulo>TORNEO POLENTA VERANO 2026 - TERCERA</titulo>');
    expect(mensaje).toContain('Segunda, Tercera');
    expect(mensaje).toMatch(/celda 1 \(jugador 0 contra jugador 1\): \d\/\d/);
    expect(mensaje).toMatch(/jugador 0: .* \| partidos ganados 3 \| dif SET 5 \| dif game 11 \| puesto 1/);
  });

  it('reintenta una vez con los problemas de toda la respuesta como feedback', async () => {
    const g = await grilla();
    const incompleta = correcta(g);
    if (!incompleta.ok) throw new Error('el caso de prueba está mal armado');
    incompleta.respuesta = { ...incompleta.respuesta, celdas: incompleta.respuesta.celdas.slice(1) };
    extraer.mockResolvedValueOnce(incompleta).mockResolvedValueOnce(correcta(g));

    const r = await procesarZonas(g, CONTEXTO);

    expect(r.ok).toBe(true);
    expect(r.intentos).toBe(2);
    // Los tokens de los dos intentos.
    expect(r.tokens).toEqual({ entrada: 6000, salida: 4000 });
    expect(extraer.mock.calls[1][0]).toContain('Tu respuesta anterior tuvo estos problemas:\n- Faltan las celdas 1');
  });

  it('los problemas de una zona no se reintentan: los resuelve la persona', async () => {
    const g = await grilla();
    const r0 = correcta(g);
    if (!r0.ok) throw new Error('el caso de prueba está mal armado');
    // La IA copió mal el marcador de una celda: es un problema de esa zona, no de la respuesta.
    r0.respuesta.celdas[0] = { ...r0.respuesta.celdas[0], sets: [{ propios: 5, rival: 5, superTieBreak: false }] };
    extraer.mockResolvedValueOnce(r0);

    const r = await procesarZonas(g, CONTEXTO);

    expect(extraer).toHaveBeenCalledTimes(1);
    expect(r.ok && r.torneo.zonas[0].estado).toBe('para_revisar');
  });

  it('un error de la IA o de Zod también se reintenta, y si se repite termina en error', async () => {
    const g = await grilla();
    extraer
      .mockResolvedValueOnce({ ok: false, error: 'La respuesta no es JSON válido', crudo: '{', tokens: TOKENS })
      .mockRejectedValueOnce(new Error('503'));

    const r = await procesarZonas(g, CONTEXTO);

    expect(r.ok).toBe(false);
    expect(r.intentos).toBe(2);
    expect(r.ok === false && r.error).toBe('Falló la llamada a la IA: 503');
    expect(r.crudos).toEqual(['{']);
    expect(extraer.mock.calls[1][0]).toContain('- La respuesta no es JSON válido');
  });

  it('si después del reintento sigue habiendo problemas globales, termina en error con el motivo', async () => {
    const g = await grilla();
    const mala = { ...correcta(g), respuesta: { ...respuestaPerfecta(g), esPlanillaDeZonas: false, motivo: 'es un ranking' } } as ResultadoExtraccionZonas;
    extraer.mockResolvedValue(mala);

    const r = await procesarZonas(g, CONTEXTO);

    expect(r.ok).toBe(false);
    expect(r.ok === false && r.error).toContain('Dijiste que no es una planilla de zonas (es un ranking)');
    expect(r.intentos).toBe(2);
  });
});
