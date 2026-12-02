import type { SimulacionUnion } from '@setpoint/shared';

// Lo que hace falta saber de cada uno para decidir si se pueden unir y qué se mueve (decisión 187).
export type FichaParaUnir = {
  id: number;
  nombre: string;
  apellido: string;
  usuarioId: number | null;
  // Tiene una vinculación para revisar (decisión 051): no se une hasta resolverla.
  conRevision: boolean;
  telefono: string | null;
  email: string | null;
  dni: string | null;
  fotoUrl: string | null;
  inscripciones: { torneoId: number; torneo: string }[];
  partidos: number;
  movimientos: number;
  resultadosPropuestos: number;
};

// Lo que el que queda toma del otro: solo lo que le falta.
export type HerenciaDelOtro = Partial<Pick<FichaParaUnir, 'telefono' | 'email' | 'dni' | 'fotoUrl' | 'usuarioId'>>;

const nombreCompleto = (j: { nombre: string; apellido: string }) => `${j.nombre} ${j.apellido}`;

// La cuenta de quien queda tiene prioridad: el otro solo la pasa si el que queda no tiene ninguna.
export function planDeUnion(
  queda: FichaParaUnir,
  otro: FichaParaUnir,
  // Partidos que jugaron entre sí: unidos serían un partido de alguien contra sí mismo.
  partidosEntreSi: number,
): { simulacion: SimulacionUnion; herencia: HerenciaDelOtro } {
  const impedimentos: string[] = [];

  if (queda.id === otro.id) impedimentos.push('Elegí a otro jugador: no se puede unir a alguien con él mismo.');

  const torneosDelQueda = new Map(queda.inscripciones.map((i) => [i.torneoId, i.torneo]));
  const repetidos = otro.inscripciones.filter((i) => torneosDelQueda.has(i.torneoId));
  if (repetidos.length > 0) {
    impedimentos.push(`Los dos están en ${repetidos.map((i) => i.torneo).join(' y ')}.`);
  }

  if (partidosEntreSi > 0) {
    impedimentos.push(`${nombreCompleto(queda)} y ${nombreCompleto(otro)} jugaron entre ellos: unidos, serían un partido contra sí mismo.`);
  }

  if (queda.usuarioId !== null && otro.usuarioId !== null && queda.usuarioId !== otro.usuarioId) {
    impedimentos.push('Cada uno está vinculado a una cuenta distinta: desvinculá una antes de unirlos.');
  }

  for (const j of [queda, otro]) {
    if (j.conRevision) impedimentos.push(`${nombreCompleto(j)} tiene una vinculación para revisar: resolvela antes de unirlo.`);
  }

  const herencia: HerenciaDelOtro = {};
  if (queda.usuarioId === null && otro.usuarioId !== null) herencia.usuarioId = otro.usuarioId;
  for (const campo of ['telefono', 'email', 'dni', 'fotoUrl'] as const) {
    if (!queda[campo] && otro[campo]) herencia[campo] = otro[campo];
  }

  return {
    herencia,
    simulacion: {
      queda: { id: queda.id, nombre: queda.nombre, apellido: queda.apellido },
      otro: { id: otro.id, nombre: otro.nombre, apellido: otro.apellido },
      inscripciones: otro.inscripciones.map((i) => i.torneo),
      partidos: otro.partidos,
      movimientos: otro.movimientos,
      resultadosPropuestos: otro.resultadosPropuestos,
      pasaLaCuenta: herencia.usuarioId !== undefined,
      impedimentos,
    },
  };
}
