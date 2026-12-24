import type { CircuitoPublico } from '@setpoint/shared';
import { useQuery } from '@tanstack/react-query';
import { pedir } from '../../lib/api';

// Sin login: la página del circuito es pública (decisión 226).
export function useCircuitoPublico(slug: string) {
  return useQuery({
    queryKey: ['circuito-publico', slug],
    queryFn: () => pedir<CircuitoPublico>('GET', `/api/publico/${slug}`),
    retry: false,
  });
}
