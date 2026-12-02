import type { MisTorneos } from '@setpoint/shared';
import { useQuery } from '@tanstack/react-query';
import { pedir } from '../../lib/api';
import { useSesion } from '../auth/SesionProvider';

// Tus torneos en el circuito elegido (decisión 182): en los que estás y los que tienen la
// inscripción abierta. La franja de Cuándo juego, la lista y el detalle leen la misma consulta.
export function useMisTorneos() {
  const { sesion, perfil } = useSesion();
  const slug = perfil?.organizacion.slug ?? '';

  return useQuery({
    queryKey: ['mis-torneos', slug],
    queryFn: () => pedir<MisTorneos>('GET', `/api/jugador/${slug}/torneos`, undefined, sesion?.token),
    enabled: slug !== '',
    retry: 1,
  });
}
