import type { Colaboradores } from '@setpoint/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { pedir } from '../../lib/api';

// Quienes ayudan a organizar (decisión 227). Cada acción devuelve la lista como quedó.

const ruta = (slug: string) => `/api/organizaciones/${slug}/colaboradores`;

export function useColaboradores(slug: string) {
  return useQuery({
    queryKey: ['colaboradores', slug],
    queryFn: () => pedir<Colaboradores>('GET', ruta(slug)),
    retry: false,
  });
}

export function useInvitarColaborador(slug: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (email: string) => pedir<Colaboradores>('POST', ruta(slug), { email }),
    onSuccess: (lista) => queryClient.setQueryData(['colaboradores', slug], lista),
  });
}

export function useSacarColaborador(slug: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (quien: { colaborador: number } | { invitacion: number }) =>
      pedir<Colaboradores>('DELETE', 'colaborador' in quien ? `${ruta(slug)}/${quien.colaborador}` : `${ruta(slug)}/invitaciones/${quien.invitacion}`),
    onSuccess: (lista) => queryClient.setQueryData(['colaboradores', slug], lista),
  });
}
