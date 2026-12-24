import type { TorneoEnVivo } from '@setpoint/shared';
import { useQuery } from '@tanstack/react-query';
import { pedir } from '../../lib/api';

// Sin login: las zonas y el calendario del torneo para cualquiera con el enlace (F10).
// Se vuelve a pedir cada minuto: abierta en el club o proyectada, nadie la recarga. Con la pestaña
// oculta no pide nada. Con el torneo cerrado deja de pedirlo, para que una pestaña olvidada no tenga la
// base prendida (decisiones 163 y 222).
export function useTorneoEnVivo(slug: string, torneoId: string) {
  return useQuery({
    queryKey: ['torneo-en-vivo', slug, torneoId],
    queryFn: () => pedir<TorneoEnVivo>('GET', `/api/publico/${slug}/torneos/${torneoId}/en-vivo`),
    retry: false,
    refetchInterval: (consulta) => (consulta.state.data?.terminado?.cerrado ? false : 60_000),
  });
}
