import type { CierreDelTorneo } from '@setpoint/shared';
import { MensajeError } from '../components/Aviso';
import type { ReactNode } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { Boton } from '../components/Boton';
import { Numero } from '../components/Numero';
import { leerSesion, type Sesion } from '../features/auth/sesion';
import { useSesionInvalida } from '../features/auth/useSesionInvalida';
import { ResumenCierre } from '../features/cierre/ResumenCierre';
import { TablaPuntosAOtorgar } from '../features/cierre/TablaPuntosAOtorgar';
import { TarjetaCampeon } from '../features/cierre/TarjetaCampeon';
import { useCerrarTorneo, useCierre } from '../features/cierre/useCierre';
import { EncabezadoDelTorneo } from '../features/torneos/EncabezadoDelTorneo';
import { TodaviaNo } from '../features/torneos/TodaviaNo';
import { Esqueleto } from '../components/Esqueleto';

// Cerrar el torneo (F16). Se llega desde el tablero y desde Cargar resultado, con las finales cargadas
// (decisiones 058 y 063), y desde la pestaña Cierre de cualquier pantalla del torneo (decisión 095).
export function CierrePage() {
  const sesion = leerSesion();
  const { id } = useParams();
  if (!sesion) return <Navigate to="/ingresar" replace />;
  return <Cierre sesion={sesion} torneoId={Number(id)} />;
}

function Marco({ sesion, torneoId, children }: { sesion: Sesion; torneoId: number; children: ReactNode }) {
  return (
    <div className="min-h-screen bg-papel text-noche md:pl-16">
      <EncabezadoDelTorneo sesion={sesion} torneoId={torneoId} actual="cierre" />
      {children}
    </div>
  );
}

const ERRORES: Record<string, string> = {
  TORNEO_NO_ENCONTRADO: 'No encontramos ese torneo.',
  TORNEO_NO_CERRABLE: 'Este torneo todavía no llegó a los cuadros: se cierra cuando se definen los campeones.',
  CUADROS_INCOMPLETOS: 'Todavía faltan resultados de los cuadros. Cargalos y volvé a cerrar el torneo.',
  SIN_CONEXION: 'No hay conexión. Probá de nuevo.',
};

function Cierre({ sesion, torneoId }: { sesion: Sesion; torneoId: number }) {
  const slug = sesion.organizacion.slug;
  const cierre = useCierre(slug, torneoId);
  const sesionInvalida = useSesionInvalida(cierre.error);
  const navegar = useNavigate();

  if (cierre.data) return <VistaDelCierre sesion={sesion} cierre={cierre.data} />;

  const codigo = cierre.error?.message ?? '';
  if (codigo === 'TORNEO_NO_CERRABLE' || codigo === 'CUADROS_INCOMPLETOS') {
    return (
      <Marco sesion={sesion} torneoId={torneoId}>
        <TodaviaNo slug={slug} torneoId={torneoId} titulo="Cerrar el torneo">
          {codigo === 'CUADROS_INCOMPLETOS'
            ? 'Todavía faltan resultados de los cuadros. Cuando estén todos, acá ves a los campeones y cerrás el torneo.'
            : 'El torneo se cierra cuando se definen los campeones, y todavía no llegó a los cuadros.'}
        </TodaviaNo>
      </Marco>
    );
  }
  return (
    <Marco sesion={sesion} torneoId={torneoId}>
      <div className="flex flex-col items-start gap-3 px-4 md:px-7 pt-[34px]">
        {cierre.error && !sesionInvalida ? (
          <>
            <p className="text-[15px] text-pizarra-500">{ERRORES[codigo] ?? 'No pudimos cargar el cierre del torneo.'}</p>
            {codigo === 'TORNEO_NO_ENCONTRADO' ? (
              <Boton onClick={() => navegar('/inicio')}>Volver al inicio</Boton>
            ) : (
              <Boton onClick={() => void cierre.refetch()}>Probar de nuevo</Boton>
            )}
          </>
        ) : (
          <Esqueleto forma="pagina" />
        )}
      </div>
    </Marco>
  );
}

function Subtitulo({ cierre }: { cierre: CierreDelTorneo }) {
  const partidos = (
    <>
      Los <Numero>{cierre.partidosJugados}</Numero> partidos están cargados.
    </>
  );
  if (cierre.cerrado) {
    return cierre.torneoDelCalendario
      ? <>Los puntos ya están en el ranking. Si corregís un resultado, se recalculan solos.</>
      : <>El torneo quedó con sus posiciones finales.</>;
  }
  return cierre.torneoDelCalendario ? (
    <>
      {partidos} Revisá los puntos antes de confirmar: después del cierre, corregir un resultado recalcula el ranking.
    </>
  ) : (
    <>{partidos} Este torneo no da puntos de ranking: al cerrarlo quedan sus posiciones finales.</>
  );
}

// Quienes no pasaron al cuadro principal suman participación, y reemplazan su casillero.
function AvisoParticipacion({ cierre }: { cierre: CierreDelTorneo }) {
  const participacion = cierre.filas.filter((f) => f.instancia === 'participacion');
  const puntos = participacion[0]?.ranking?.puntos;
  if (cierre.cerrado || puntos === undefined) return null;
  return (
    <div className="flex items-start gap-[11px] rounded-tarjeta border border-linea bg-papel px-[18px] py-4">
      <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" className="mt-px shrink-0 text-pizarra-500">
        <circle cx="12" cy="12" r="9" />
        <path d="M12 8v5M12 16v.01" />
      </svg>
      <p className="text-sm leading-normal text-pizarra-500">
        {participacion.length === 1 ? (
          <>
            El jugador de participación recibe <Numero className="text-noche">{puntos}</Numero>{' '}
            {puntos === 1 ? 'punto' : 'puntos'} de participación. Reemplaza lo que tenía en el casillero de{' '}
            {cierre.torneoDelCalendario}, no se suma encima.
          </>
        ) : (
          <>
            Los <Numero>{participacion.length}</Numero> jugadores de participación reciben{' '}
            <Numero className="text-noche">{puntos}</Numero> {puntos === 1 ? 'punto' : 'puntos'} de participación. Cada uno
            reemplaza lo que tenía en el casillero de {cierre.torneoDelCalendario}, no se suma encima.
          </>
        )}
      </p>
    </div>
  );
}

function VistaDelCierre({ sesion, cierre }: { sesion: Sesion; cierre: CierreDelTorneo }) {
  const slug = sesion.organizacion.slug;
  const { torneoId } = cierre;
  const cerrar = useCerrarTorneo(slug, torneoId);
  useSesionInvalida(cerrar.error);
  const navegar = useNavigate();
  const conRanking = cierre.torneoDelCalendario !== null;

  return (
    <Marco sesion={sesion} torneoId={torneoId}>
      <div className="flex flex-col gap-[7px] px-4 md:px-7 pt-[26px] pb-5">
        <h1 className="text-[28px] font-display font-semibold tracking-[-0.02em]">{cierre.cerrado ? 'Torneo cerrado' : 'Cerrar el torneo'}</h1>
        <p className="text-[15px] text-pizarra-500">
          <Subtitulo cierre={cierre} />
        </p>
      </div>

      <div className="grid items-start gap-[22px] px-4 md:px-7 pb-7 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex min-w-0 flex-col gap-4">
          <div className="grid gap-4 md:grid-cols-2">
            {cierre.campeones.map((campeon) => (
              <TarjetaCampeon key={campeon.cuadro} campeon={campeon} consuelo={cierre.nombreCuadroConsuelo} />
            ))}
          </div>
          <TablaPuntosAOtorgar cierre={cierre} />
          <AvisoParticipacion cierre={cierre} />
        </div>

        <div className="flex flex-col gap-4">
          {cierre.resumen && <ResumenCierre resumen={cierre.resumen} cerrado={cierre.cerrado} />}
          {cierre.cerrado ? (
            <div className="flex flex-col gap-2.5">
              {/* En otra pestaña: la página pública no tiene menú para volver (decisión 084). */}
              {conRanking && (
                <Boton variante="organizador" grande onClick={() => window.open(`/c/${slug}/ranking`, '_blank', 'noopener')}>
                  Ver el ranking
                </Boton>
              )}
              <Boton onClick={() => navegar(`/torneos/${torneoId}/tablero`)}>Ver el tablero</Boton>
            </div>
          ) : (
            <div className="flex flex-col gap-2.5">
              {cerrar.error && (
                <MensajeError>{ERRORES[cerrar.error.message] ?? 'No se pudo cerrar el torneo. Probá de nuevo.'}</MensajeError>
              )}
              <Boton variante="organizador" grande disabled={cerrar.isPending} onClick={() => cerrar.mutate()}>
                {cerrar.isPending ? 'Cerrando…' : conRanking ? 'Cerrar y actualizar el ranking' : 'Cerrar el torneo'}
              </Boton>
              <Boton onClick={() => navegar(`/torneos/${torneoId}/tablero`)}>Volver al tablero</Boton>
            </div>
          )}
        </div>
      </div>
    </Marco>
  );
}
