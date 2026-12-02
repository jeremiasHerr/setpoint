import type { DatosCrearJugador, DatosEditarJugador, DatosUnirJugadores } from '@setpoint/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  crearJugador,
  desvincularCuenta,
  editarJugador,
  generarLink,
  listarPadron,
  reenviarInvitacion,
  registrarVisita,
  simularUnion,
  unirJugadores,
} from './api';

export function usePadron(slug: string) {
  return useQuery({
    queryKey: ['padron', slug],
    queryFn: () => listarPadron(slug),
    retry: false,
  });
}

// Cualquier cambio vuelve a pedir el padrón entero: el puesto de un jugador depende de los demás.
// También el circuito, que muestra cuántos jugadores hay.
function useRefrescar(slug: string) {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({ queryKey: ['padron', slug] });
    void queryClient.invalidateQueries({ queryKey: ['circuito', slug] });
  };
}

export function useCrearJugador(slug: string) {
  const refrescar = useRefrescar(slug);
  return useMutation({
    mutationFn: (datos: DatosCrearJugador) => crearJugador(slug, datos),
    onSuccess: refrescar,
  });
}

export function useEditarJugador(slug: string) {
  const refrescar = useRefrescar(slug);
  return useMutation({
    mutationFn: ({ id, datos }: { id: number; datos: DatosEditarJugador }) => editarJugador(slug, id, datos),
    onSuccess: refrescar,
  });
}

export function useDesvincularCuenta(slug: string) {
  const refrescar = useRefrescar(slug);
  return useMutation({
    mutationFn: (id: number) => desvincularCuenta(slug, id),
    onSuccess: refrescar,
  });
}

// Vuelve a mandar el mail con sus torneos (decisión 174).
export function useReenviarInvitacion(slug: string) {
  return useMutation({ mutationFn: (id: number) => reenviarInvitacion(slug, id) });
}

// Crea el link personal, o uno nuevo que deja sin efecto al anterior (decisión 050).
export function useGenerarLink(slug: string) {
  const refrescar = useRefrescar(slug);
  return useMutation({
    mutationFn: (id: number) => generarLink(slug, id),
    onSuccess: refrescar,
  });
}

// Lo que pasaría al unir, para decirlo antes de confirmar (decisión 187). Sin repetido elegido no pide nada.
export function useSimulacionUnion(slug: string, id: number, otroId: number | null) {
  return useQuery({
    queryKey: ['union', slug, id, otroId],
    queryFn: () => simularUnion(slug, id, otroId!),
    enabled: otroId !== null,
    retry: false,
    // Lo que se mueve cambia con cada partido que se carga: no se guarda.
    gcTime: 0,
  });
}

export function useUnirJugadores(slug: string, id: number) {
  const refrescar = useRefrescar(slug);
  return useMutation({
    mutationFn: (datos: DatosUnirJugadores) => unirJugadores(slug, id, datos),
    onSuccess: refrescar,
  });
}

// La visita anterior al padrón, para "Nuevas" (decisión 083). Se guarda una vez al abrir la
// pantalla y no se vuelve a pedir mientras está abierta: si se refrescara, las nuevas se irían
// apenas se miran. Al volver después de unos minutos, cuenta como otra visita.
export function useVisitaPadron(slug: string) {
  return useQuery({
    queryKey: ['visita-padron', slug],
    queryFn: () => registrarVisita(slug),
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    retry: false,
  });
}
