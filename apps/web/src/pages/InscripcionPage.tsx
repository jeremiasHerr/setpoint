import type { TorneoPublico } from '@setpoint/shared';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { EncabezadoPublico } from '../components/EncabezadoPublico';
import { LinkDeVuelta } from '../components/LinkDeVuelta';
import { EncontrarPerfil } from '../features/inscripcion/EncontrarPerfil';
import { EstadoInscripcion } from '../features/inscripcion/EstadoInscripcion';
import { CuentaVerificada } from '../features/inscripcion/piezas';
import {
  borrarSesionJugador,
  guardarSesionJugador,
  leerSesionJugador,
  type SesionJugador,
} from '../features/inscripcion/sesionJugador';
import { useSituacion } from '../features/inscripcion/useInscripcion';
import { VerificarEmail } from '../features/inscripcion/VerificarEmail';
import { useTorneoPublico } from '../features/torneo-publico/useTorneoPublico';
import { ErrorApi } from '../lib/api';
import { Esqueleto } from '../components/Esqueleto';

function mensajeDeError(error: Error) {
  if (error instanceof ErrorApi && error.codigo === 'TORNEO_NO_ENCONTRADO') return 'No encontramos ese torneo. Revisá el enlace.';
  if (error instanceof ErrorApi && error.codigo === 'SIN_CONEXION') return 'No pudimos conectarnos. Revisá tu conexión y probá de nuevo.';
  return 'No pudimos cargar el torneo. Probá de nuevo en unos minutos.';
}

// La inscripción desde el link del torneo: verificar el email y encontrar el perfil antes de pagar
// (F12, docs/pantallas/jugador/identificacion.html, decisiones 049 y 051).
export function InscripcionPage() {
  const { slug = '', id = '' } = useParams();
  const torneo = useTorneoPublico(slug, id);

  return (
    <>
    <EncabezadoPublico organizacion={torneo.data?.organizacion.nombre} />
    {/* 56 es el alto de la banda: en el celular, el botón queda al pie sin tener que bajar. En la compu va
        después del formulario, y no al pie de la ventana. */}
    <main className="mx-auto flex min-h-[calc(100dvh-56px)] max-w-[480px] flex-col gap-5 px-4 pt-5 pb-7 md:min-h-0">
      {torneo.isPending && <Esqueleto forma="lista" />}
      {torneo.error && <p className="text-[15px] text-pizarra-700">{mensajeDeError(torneo.error)}</p>}
      {torneo.data && <Inscripcion torneo={torneo.data} />}
    </main>
    </>
  );
}

function Inscripcion({ torneo }: { torneo: TorneoPublico }) {
  const navegar = useNavigate();
  const [sesion, setSesion] = useState<SesionJugador | null>(leerSesionJugador);
  const situacion = useSituacion(torneo.organizacion.slug, String(torneo.id), sesion?.token);

  const verificado = (nueva: SesionJugador) => {
    guardarSesionJugador(nueva);
    setSesion(nueva);
  };
  const cambiarEmail = () => {
    borrarSesionJugador();
    setSesion(null);
  };

  // Con la sesión vencida o inválida se limpia y se vuelve a pedir el código.
  const sesionVencida = situacion.error instanceof ErrorApi && situacion.error.codigo === 'NO_AUTENTICADO';
  useEffect(() => {
    if (sesionVencida) borrarSesionJugador();
  }, [sesionVencida]);
  const activa = sesionVencida ? null : sesion;

  return (
    <>
      {/* Las páginas públicas no tienen menú: esta vuelve a la del torneo, como la página en vivo (decisión 084). */}
      <div className="flex flex-col gap-1.5">
        <LinkDeVuelta ruta={`/c/${torneo.organizacion.slug}/torneos/${torneo.id}`}>El torneo</LinkDeVuelta>
        <h1 className="text-2xl leading-[1.15] font-display font-semibold tracking-[-0.02em]">
          {torneo.nombre}{' '}
          <span className="mt-0.5 block text-[19px] leading-[1.2] font-medium tracking-[-0.015em] text-pizarra-500">{torneo.categoria}</span>
        </h1>
      </div>

      {torneo.inscripcion === 'cerrada' ? (
        <p className="rounded-[12px] border border-linea bg-papel px-4 py-3.5 text-[15px] leading-[1.42] text-pizarra-700">
          La inscripción de este torneo ya cerró.
        </p>
      ) : !activa ? (
        <VerificarEmail onVerificado={verificado} />
      ) : (
        <>
          <CuentaVerificada email={activa.usuario.email} onCambiar={cambiarEmail} />
          {situacion.isPending && <p className="text-[15px] text-pizarra-500">Buscando tu perfil…</p>}
          {situacion.error && (
            <p className="text-[15px] text-pizarra-700">No pudimos cargar tu inscripción. Probá de nuevo en unos minutos.</p>
          )}
          {situacion.data &&
            (situacion.data.inscripcion ? (
              <EstadoInscripcion
                torneo={torneo}
                perfil={situacion.data.perfil}
                inscripcion={situacion.data.inscripcion}
                email={activa.usuario.email}
              />
            ) : (
              <EncontrarPerfil
                torneo={torneo}
                token={activa.token}
                email={activa.usuario.email}
                nombre={activa.usuario.nombre}
                situacion={situacion.data}
                onReservado={(inscripcionId) => navegar(`/c/${torneo.organizacion.slug}/inscripciones/${inscripcionId}`)}
              />
            ))}
        </>
      )}
    </>
  );
}
