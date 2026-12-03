import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { borrarTorneo, listarConvocatorias } from './api';

export function useTorneos(slug: string) {
  return useQuery({
    queryKey: ['torneos', slug],
    queryFn: () => listarConvocatorias(slug),
    retry: false,
  });
}

export function useBorrarTorneo(slug: string, id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => borrarTorneo(slug, id),
    // Se espera la recarga: así la tarjeta se va recién cuando el inicio ya no la trae.
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['torneos', slug] }),
  });
}
