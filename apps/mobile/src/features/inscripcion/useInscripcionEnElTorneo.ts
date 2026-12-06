import type {
  AnotadoEnLaLista,
  DatosPagoSimulado,
  EstadoDeLaInscripcion,
  InicioDePago,
  InscripcionParaPagar,
  Reserva,
  SituacionEnElTorneo,
  TorneoDelJugador,
} from '@setpoint/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { pedir } from '../../lib/api';
import { useSesion } from '../auth/SesionProvider';
import { abrirElCheckout } from './checkout';
import { mensajeDeError } from './errores';

// Mientras se espera el aviso de MercadoPago, cada cuánto se pregunta y hasta cuándo. Si cerró el
// checkout sin pagar, después de la espera vuelve a ver su lugar guardado y "Pagar".
const CADA_MS = 3_000;
const HASTA_MS = 45_000;

// Las inscripciones que todavía piden algo en la pantalla del torneo.
const EN_CURSO: (EstadoDeLaInscripcion | null)[] = ['reservando', 'aprobada', 'solicitada', 'en_lista_espera'];

// Lo que muestra la pantalla del torneo debajo de los datos.
export type Vista =
  | { tipo: 'nada' }
  | { tipo: 'cargando' }
  | { tipo: 'error'; error: Error; reintentar: () => void }
  | { tipo: 'inscribirme' }
  | { tipo: 'lista_de_espera'; horas: number }
  | { tipo: 'sin_lugares' }
  | { tipo: 'reservando'; vence: string | null }
  | { tipo: 'confirmando'; vence: string | null }
  | { tipo: 'simulado' }
  | { tipo: 'listo'; email: string }
  | { tipo: 'en_lista'; puesto: number | null; horas: number }
  | { tipo: 'aprobada' }
  | { tipo: 'solicitada' };

// Cómo terminó el último intento desde esta pantalla, si no salió.
export type Fallo = 'rechazado' | 'vencida' | null;

// La inscripción desde la app (decisión 198): con la sesión iniciada y el perfil del circuito, sin
// código. Reserva el lugar, o lo anota en la lista de espera con el cupo lleno, abre el checkout y,
// al volver, pregunta a la API hasta que el webhook confirma el pago. Usa las mismas rutas que la web.
export function useInscripcionEnElTorneo(torneo: TorneoDelJugador) {
  const { sesion, perfil } = useSesion();
  const token = sesion?.token;
  const slug = perfil?.organizacion.slug ?? '';
  const queryClient = useQueryClient();
  const enLaInscripcion = torneo.momento === 'inscripcion' || EN_CURSO.includes(torneo.miInscripcion);

  // La inscripción que se reservó o se anotó desde esta pantalla. Si ya tenía una, la da la API.
  const [propia, setPropia] = useState<number | null>(null);
  // Si pagó, o intentó pagar, desde esta pantalla: para decir "Listo" o por qué no salió.
  const [recien, setRecien] = useState(false);
  const [confirmando, setConfirmando] = useState(false);
  const [simulado, setSimulado] = useState(false);

  // Con una inscripción en curso, de acá sale su número para pagar. Solo se lee prendida y pedida en
  // esta visita: si no, react-query devuelve lo que tenía guardado de otra.
  const pideSituacion = slug !== '' && propia === null && EN_CURSO.includes(torneo.miInscripcion);
  const situacion = useQuery({
    queryKey: ['situacion-en-el-torneo', slug, torneo.id],
    queryFn: () => pedir<SituacionEnElTorneo>('GET', `/api/inscripcion/${slug}/torneos/${torneo.id}`, undefined, token),
    enabled: pideSituacion,
  });
  const situacionAlDia = pideSituacion && situacion.isFetchedAfterMount ? (situacion.data ?? null) : null;
  const id = propia ?? situacionAlDia?.inscripcion?.id ?? null;

  const detalle = useQuery({
    queryKey: ['inscripcion-para-pagar', slug, id],
    queryFn: () => pedir<InscripcionParaPagar>('GET', `/api/inscripcion/${slug}/inscripciones/${id}`, undefined, token),
    enabled: slug !== '' && id !== null,
    refetchInterval: (consulta) => (confirmando && consulta.state.data?.estado === 'reservando' ? CADA_MS : false),
  });
  const estado = detalle.data?.estado;

  useEffect(() => {
    if (!confirmando) return;
    const corte = setTimeout(() => setConfirmando(false), HASTA_MS);
    return () => clearTimeout(corte);
  }, [confirmando]);

  // Cuando se resuelve lo que se hizo acá, el resto de la app también cambia: Tus torneos, la cuenta
  // y, después del sorteo, Cuándo juego.
  useEffect(() => {
    if (!recien || !estado || estado === 'reservando') return;
    setConfirmando(false);
    setSimulado(false);
    void queryClient.invalidateQueries({ queryKey: ['mis-torneos'] });
    void queryClient.invalidateQueries({ queryKey: ['cuenta'] });
  }, [recien, estado, queryClient]);

  const actualizarTorneos = () => queryClient.invalidateQueries({ queryKey: ['mis-torneos'] });

  // Abre el pago de una reserva, o reserva primero si la organización aprobó la solicitud.
  async function pagar(inscripcionId: number, aprobada: boolean) {
    const base = `/api/inscripcion/${slug}/inscripciones/${inscripcionId}`;
    const datos = aprobada
      ? await pedir<InscripcionParaPagar>('POST', `${base}/reservar`, undefined, token)
      : await pedir<InscripcionParaPagar>('GET', base, undefined, token);
    queryClient.setQueryData(['inscripcion-para-pagar', slug, inscripcionId], datos);
    // Queda fija: cuando se paga, Tus torneos deja de tenerla en curso, y la pantalla la sigue.
    setPropia(inscripcionId);
    setRecien(true);
    // Sin credenciales de MercadoPago (decisiones 053 y 138). Un torneo gratis no pasa por el pago:
    // la API lo confirma con el pedido de abajo.
    if (datos.pagoSimulado && datos.precio > 0) {
      setSimulado(true);
      return;
    }
    const { url } = await pedir<InicioDePago>('POST', `${base}/pago`, { desde: 'app' }, token);
    if (url) {
      await abrirElCheckout(url);
      setConfirmando(true);
    }
    await queryClient.invalidateQueries({ queryKey: ['inscripcion-para-pagar', slug, inscripcionId] });
  }

  const inscribirme = useMutation({
    mutationFn: async () => {
      if (!perfil) throw new Error('SIN_PERFIL');
      const { inscripcionId } = await pedir<Reserva>(
        'POST',
        `/api/inscripcion/${slug}/torneos/${torneo.id}`,
        { jugadorId: perfil.jugador.id },
        token,
      );
      setPropia(inscripcionId);
      void actualizarTorneos();
      await pagar(inscripcionId, false);
    },
    // Si no quedaban lugares, el cupo de la pantalla estaba viejo.
    onError: () => void actualizarTorneos(),
  });

  const pagarReserva = useMutation({
    mutationFn: () => {
      if (id === null) throw new Error('SIN_INSCRIPCION');
      return pagar(id, estado === 'aprobada');
    },
  });

  const anotarme = useMutation({
    mutationFn: async () => {
      if (!perfil) throw new Error('SIN_PERFIL');
      const { inscripcionId } = await pedir<AnotadoEnLaLista>(
        'POST',
        `/api/inscripcion/${slug}/torneos/${torneo.id}/lista-de-espera`,
        { jugadorId: perfil.jugador.id },
        token,
      );
      setPropia(inscripcionId);
    },
    onSettled: () => void actualizarTorneos(),
  });

  const simular = useMutation({
    mutationFn: (datos: DatosPagoSimulado) => pedir<void>('POST', `/api/inscripcion/${slug}/inscripciones/${id}/simulado`, datos, token),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['inscripcion-para-pagar', slug, id] }),
  });

  // Un error viejo no queda abajo de lo que se hizo después.
  const acciones = [inscribirme, pagarReserva, anotarme, simular];
  const limpiar = () => acciones.forEach((accion) => accion.reset());

  // Cómo está su inscripción: la de la API si ya se cargó, la de Tus torneos mientras tanto. Si Tus
  // torneos estaba viejo y la API ya no la tiene en curso (venció), se puede volver a anotar.
  const esperando = id !== null || (pideSituacion && !situacionAlDia);
  const actual = estado ?? (esperando ? 'cargando' : situacionAlDia ? null : torneo.miInscripcion);
  const errorDeCarga = detalle.error ?? (pideSituacion ? situacion.error : null);
  const libres = Math.max(0, torneo.cupo - torneo.ocupados);

  function vista(): Vista {
    if (!enLaInscripcion && !recien) return { tipo: 'nada' };
    switch (actual) {
      case 'cargando':
        if (errorDeCarga) {
          return {
            tipo: 'error',
            error: errorDeCarga,
            reintentar: () => void (detalle.error ? detalle.refetch() : situacion.refetch()),
          };
        }
        return { tipo: 'cargando' };
      case 'pagada':
        return recien && detalle.data ? { tipo: 'listo', email: detalle.data.email } : { tipo: 'nada' };
      case 'reservando':
        if (simulado) return { tipo: 'simulado' };
        return { tipo: confirmando ? 'confirmando' : 'reservando', vence: detalle.data?.reservaVence ?? null };
      case 'aprobada':
        return { tipo: 'aprobada' };
      case 'solicitada':
        return { tipo: 'solicitada' };
      case 'en_lista_espera':
        return {
          tipo: 'en_lista',
          puesto: detalle.data?.listaDeEspera?.espera?.posicion ?? null,
          horas: detalle.data?.listaDeEspera?.horas ?? torneo.listaDeEspera?.horas ?? 24,
        };
      default:
        // Sin inscripción, o la que tenía no cuenta (vencida, rechazada, cancelada): se puede volver a anotar.
        if (torneo.momento !== 'inscripcion') return { tipo: 'nada' };
        if (libres > 0) return { tipo: 'inscribirme' };
        return torneo.listaDeEspera ? { tipo: 'lista_de_espera', horas: torneo.listaDeEspera.horas } : { tipo: 'sin_lugares' };
    }
  }

  const tuLugar: 'guardado' | 'pagado' | null =
    actual === 'reservando' ? 'guardado' : actual === 'pagada' || torneo.miInscripcion === 'pagada' ? 'pagado' : null;

  return {
    vista: vista(),
    fallo: (recien && estado === 'rechazada' ? 'rechazado' : recien && estado === 'vencida' ? 'vencida' : null) as Fallo,
    // Su lugar en la barra de marcas, y si se acaba de pagar: es lo único que se anima.
    tuLugar,
    recienPagado: recien && estado === 'pagada',
    nombre: perfil ? `${perfil.jugador.nombre} ${perfil.jugador.apellido}` : '',
    ocupado: acciones.some((accion) => accion.isPending),
    abriendoElPago: inscribirme.isPending || pagarReserva.isPending,
    error: mensajeDeError(acciones.find((accion) => accion.error)?.error ?? null),
    inscribirme: () => {
      limpiar();
      inscribirme.mutate();
    },
    pagar: () => {
      limpiar();
      pagarReserva.mutate();
    },
    anotarme: () => {
      limpiar();
      anotarme.mutate();
    },
    simular: (resultado: DatosPagoSimulado['resultado']) => {
      limpiar();
      simular.mutate({ resultado });
    },
  };
}

export type InscripcionEnElTorneo = ReturnType<typeof useInscripcionEnElTorneo>;
