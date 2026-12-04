import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { borrarTorneo, listarConvocatorias, obtenerPanel } from './api';

export function useTorneos(slug: string) {
  return useQuery({
    queryKey: ['torneos', slug],
    queryFn: () => listarConvocatorias(slug),
    retry: false,
  });
}

// Si falla, el inicio se ve igual sin el panel (decisión 193).
export function usePanelDelCircuito(slug: string) {
  return useQuery({
    queryKey: ['panel', slug],
    queryFn: () => obtenerPanel(slug),
    retry: false,
  });
}

export function useBorrarTorneo(slug: string, id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => borrarTorneo(slug, id),
    // Se espera la recarga: así la tarjeta se va recién cuando el inicio ya no la trae.
    onSuccess: () => Promise.all([queryClient.invalidateQueries({ queryKey: ['torneos', slug] }), queryClient.invalidateQueries({ queryKey: ['panel', slug] })]),
  });
}
