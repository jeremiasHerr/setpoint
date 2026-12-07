import { MotivoMovimiento } from '@prisma/client';
import type { CasilleroDelJugador } from '@setpoint/shared';
import { fechaDelCasillero } from '../padron/importacion/confirmacion';
import { esMasReciente, type MovimientoDeRanking } from '../ranking/ranking';

// Los casilleros de un jugador y si se pueden corregir desde el padrón (decisión 212).
// Lógica pura: recibe movimientos, devuelve casilleros. No toca la base.

export type MovimientoDeCasillero = MovimientoDeRanking & {
  motivo: MotivoMovimiento;
  importacionId: number | null;
  detalle: string | null;
};

// Con qué se guarda la corrección: la fecha del movimiento que corrige, para que siga siendo la misma
// edición y el próximo torneo de ese calendario la reemplace, y su importación, para que deshacerla
// también la borre.
export type Correccion = { fecha: Date; importacionId: number | null };

export type CasilleroCalculado = CasilleroDelJugador & { correccion: Correccion | null };

function origenDe(motivo: MotivoMovimiento): CasilleroDelJugador['origen'] {
  if (motivo === MotivoMovimiento.RESULTADO_TORNEO) return 'torneo';
  if (motivo === MotivoMovimiento.IMPORTACION_INICIAL) return 'planilla';
  return 'a_mano';
}

function masReciente<M extends MovimientoDeRanking>(movimientos: M[]): M | null {
  return movimientos.reduce<M | null>((vigente, m) => (!vigente || esMasReciente(m, vigente) ? m : vigente), null);
}

// Uno por torneo del calendario, en el orden de `etapas`. `movimientos` son los de la categoría del
// jugador, de todos los jugadores: un casillero vacío es de la misma edición que el de los demás.
export function casillerosDelJugador(
  jugadorId: number,
  etapas: { id: number; nombre: string }[],
  movimientos: MovimientoDeCasillero[],
  hoy = new Date(),
): CasilleroCalculado[] {
  const conEtapa = movimientos.filter((m) => m.etapaId !== null);
  // Si nadie tiene puntos en ese torneo del calendario, el vacío es del año de la planilla importada.
  const importados = conEtapa.filter((m) => m.motivo === MotivoMovimiento.IMPORTACION_INICIAL);
  const anioSinEdicion = importados.length > 0 ? Math.max(...importados.map((m) => m.fecha.getUTCFullYear())) : hoy.getUTCFullYear();

  return etapas.map((etapa) => {
    const deLaEtapa = conEtapa.filter((m) => m.etapaId === etapa.id);
    const propios = deLaEtapa.filter((m) => m.jugadorId === jugadorId);
    const vigente = masReciente(propios);
    const base = { etapaId: etapa.id, etapa: etapa.nombre };

    if (vigente) {
      const origen = origenDe(vigente.motivo);
      const corregible = origen !== 'torneo';
      const anterior = origen === 'a_mano' ? masReciente(propios.filter((m) => m !== vigente)) : null;
      return {
        ...base,
        anio: vigente.fecha.getUTCFullYear(),
        puntos: vigente.puntos,
        origen,
        antes: anterior?.puntos ?? null,
        torneo: origen === 'torneo' ? vigente.detalle : null,
        corregible,
        correccion: corregible ? { fecha: vigente.fecha, importacionId: vigente.importacionId } : null,
      };
    }

    // Vacío. Si la edición se jugó en Setpoint, no lo jugó: no hay puntos que corregir.
    const edicion = masReciente(deLaEtapa);
    if (edicion?.motivo === MotivoMovimiento.RESULTADO_TORNEO) {
      return {
        ...base,
        anio: edicion.fecha.getUTCFullYear(),
        puntos: null,
        origen: 'vacio',
        antes: null,
        torneo: edicion.detalle,
        corregible: false,
        correccion: null,
      };
    }

    const fecha = edicion?.fecha ?? fechaDelCasillero(anioSinEdicion);
    return {
      ...base,
      anio: fecha.getUTCFullYear(),
      puntos: null,
      origen: 'vacio',
      antes: null,
      torneo: null,
      corregible: true,
      correccion: { fecha, importacionId: null },
    };
  });
}
