import type { RespuestaMiZona } from '@setpoint/shared';
import { useQuery } from '@tanstack/react-query';
import { pedir } from '../../lib/api';
import { useSesion } from '../auth/SesionProvider';

// La zona del jugador en el circuito elegido. Pide login (decisión 044); cambiar de circuito
// cambia la clave y se pide de nuevo. Con torneoId, la de ese torneo (decisión 182); sin él, la
// que elige la API: la que se está jugando.
export function useMiZona(torneoId?: string) {
  const { sesion, perfil } = useSesion();
  const slug = perfil?.organizacion.slug ?? '';
  const consulta = torneoId ? `?torneoId=${encodeURIComponent(torneoId)}` : '';

  return useQuery({
    queryKey: ['mi-zona', slug, torneoId ?? null],
    queryFn: () => pedir<RespuestaMiZona>('GET', `/api/jugador/${slug}/zona${consulta}`, undefined, sesion?.token),
    enabled: slug !== '',
    retry: 1,
    // Al cambiar de torneo, la zona anterior queda a la vista hasta que llega la nueva.
    placeholderData: (anterior) => anterior,
  });
}
