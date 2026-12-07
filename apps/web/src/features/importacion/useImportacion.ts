import type { DatosAplicarImportacion, DatosConfirmarImportacion } from '@setpoint/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  aplicarImportacion,
  borrarImportacion,
  confirmarImportacion,
  descartarImportacion,
  deshacerImportacion,
  leerHojaSalteada,
  limpiarImportaciones,
  listarImportaciones,
  obtenerImportacion,
  simularDeshacer,
  subirPlanilla,
} from './api';

const clave = (slug: string, id: number | null) => ['importacion', slug, id];

// Las últimas importaciones, para la sección de Jugadores. Se vuelve a pedir al volver: lo que se hace en
// la pantalla de importar cambia la lista.
export function useHistorialDeImportaciones(slug: string) {
  return useQuery({ queryKey: ['importaciones', slug], queryFn: () => listarImportaciones(slug), retry: false });
}

// Lo que borraría deshacer: se pide al abrir el aviso, y no se guarda, porque lo que pasó desde entonces
// cambia la respuesta.
export function useSimulacionDeDeshacer(slug: string, id: number, abierta: boolean) {
  return useQuery({
    queryKey: [...clave(slug, id), 'deshacer'],
    queryFn: () => simularDeshacer(slug, id),
    enabled: abierta,
    gcTime: 0,
    retry: false,
  });
}

export function useImportacion(slug: string, id: number | null) {
  return useQuery({
    queryKey: clave(slug, id),
    queryFn: () => obtenerImportacion(slug, id!),
    enabled: id !== null,
    retry: false,
  });
}

// La respuesta ya es la importación procesada: se deja en la caché para no pedirla de nuevo.
export function useSubirPlanilla(slug: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ archivos, texto, categoria }: { archivos: File[]; texto: string | null; categoria: string | null }) =>
      subirPlanilla(slug, archivos, texto, categoria),
    onSuccess: (importacion) => queryClient.setQueryData(clave(slug, importacion.id), importacion),
  });
}

// Confirmar cambia el padrón y el ranking: se vuelven a pedir, igual que tras un alta manual.
export function useConfirmarImportacion(slug: string, id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (datos: DatosConfirmarImportacion) => confirmarImportacion(slug, id, datos),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: clave(slug, id) });
      void queryClient.invalidateQueries({ queryKey: ['padron', slug] });
      void queryClient.invalidateQueries({ queryKey: ['circuito', slug] });
      // El final muestra el ranking como quedó (decisión 208).
      void queryClient.invalidateQueries({ queryKey: ['ranking-publico', slug] });
    },
  });
}

// Aplicar y deshacer también cambian el padrón y el ranking.
export function useAplicarImportacion(slug: string, id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (datos: DatosAplicarImportacion) => aplicarImportacion(slug, id, datos),
    onSuccess: (importacion) => {
      queryClient.setQueryData(clave(slug, id), importacion);
      void queryClient.invalidateQueries({ queryKey: ['padron', slug] });
      void queryClient.invalidateQueries({ queryKey: ['circuito', slug] });
      // El final muestra el ranking como quedó (decisión 208).
      void queryClient.invalidateQueries({ queryKey: ['ranking-publico', slug] });
    },
  });
}

// Leer una hoja salteada también puede importar lo seguro: se vuelven a pedir el padrón y el ranking.
export function useLeerHojaSalteada(slug: string, id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (hojaId: number) => leerHojaSalteada(slug, id, hojaId),
    onSuccess: (importacion) => {
      queryClient.setQueryData(clave(slug, id), importacion);
      void queryClient.invalidateQueries({ queryKey: ['padron', slug] });
      void queryClient.invalidateQueries({ queryKey: ['circuito', slug] });
      // El final muestra el ranking como quedó (decisión 208).
      void queryClient.invalidateQueries({ queryKey: ['ranking-publico', slug] });
    },
  });
}

export function useDeshacerImportacion(slug: string, id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => deshacerImportacion(slug, id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: clave(slug, id) });
      void queryClient.invalidateQueries({ queryKey: ['padron', slug] });
      void queryClient.invalidateQueries({ queryKey: ['circuito', slug] });
      // Sin los puntos que cargó, el ranking que muestra el final ya no es ese (decisión 208).
      void queryClient.invalidateQueries({ queryKey: ['ranking-publico', slug] });
    },
  });
}

export function useDescartarImportacion(slug: string, id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => descartarImportacion(slug, id),
    onSuccess: (importacion) => queryClient.setQueryData(clave(slug, id), importacion),
  });
}

// Borrar del historial no cambia el padrón ni el ranking: solo se vuelve a pedir la lista (decisión 203).
export function useBorrarImportacion(slug: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => borrarImportacion(slug, id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['importaciones', slug] }),
  });
}

export function useLimpiarImportaciones(slug: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => limpiarImportaciones(slug),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['importaciones', slug] }),
  });
}
