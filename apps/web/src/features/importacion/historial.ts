import type { EstadoDelHistorial, ImportacionDelHistorial } from '@setpoint/shared';

// Las fechas límite son días ('AAAA-MM-DD' a medianoche UTC): se muestran en UTC para que no se corran.
// Cuándo se hizo una importación, en cambio, es un instante: va en la hora de Argentina.
const diaYMes = new Intl.DateTimeFormat('es-AR', { day: '2-digit', month: '2-digit', timeZone: 'UTC' });
const diaMesYAnio = new Intl.DateTimeFormat('es-AR', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  timeZone: 'America/Argentina/Buenos_Aires',
});

// "14/12"
export const fechaLimite = (fecha: string) => diaYMes.format(new Date(fecha));

// "30/11/2026"
export const cuandoSeImporto = (fecha: string) => diaMesYAnio.format(new Date(fecha));

export const ESTADO_DEL_HISTORIAL: Record<EstadoDelHistorial, string> = {
  en_revision: 'en revisión',
  aplicada: 'aplicada',
  confirmada: 'confirmada',
  deshecha: 'deshecha',
  descartada: 'descartada',
  con_error: 'con error',
};

const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

// Lo que creó y todavía existe, sin lo que vale 0: "26 jugadores · 40 casilleros · 1 torneo".
export function loQueCreo({ jugadores, movimientos, torneos }: Pick<ImportacionDelHistorial, 'jugadores' | 'movimientos' | 'torneos'>) {
  const partes = [
    jugadores > 0 && plural(jugadores, 'jugador', 'jugadores'),
    movimientos > 0 && plural(movimientos, 'casillero', 'casilleros'),
    torneos > 0 && plural(torneos, 'torneo', 'torneos'),
  ];
  return partes.filter((p) => p !== false).join(' · ');
}
