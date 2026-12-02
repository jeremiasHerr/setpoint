import { useCallback, useState, type ReactNode } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { Boton } from '../components/Boton';
import { Esqueleto } from '../components/Esqueleto';
import { Tarjeta } from '../components/Tarjeta';
import { leerSesion, type Sesion } from '../features/auth/sesion';
import { useSesionInvalida } from '../features/auth/useSesionInvalida';
import { CargaDelPartido } from '../features/resultados/CargaDelPartido';
import { ElegirPartido } from '../features/resultados/ElegirPartido';
import { primeroSinResultado } from '../features/resultados/resultado';
import { usePartidos } from '../features/resultados/useResultado';
import { EncabezadoDelTorneo } from '../features/torneos/EncabezadoDelTorneo';

// Sin partido en la ruta no se abre nada: se ve la zona o el cuadro y se elige (decisión 172). Con
// partido, su carga se abre al lado de su tarjeta.
export function CargarResultadoPage() {
  const sesion = leerSesion();
  const { id, partidoId } = useParams();
  if (!sesion) return <Navigate to="/ingresar" replace />;
  return <CargarResultado sesion={sesion} torneoId={Number(id)} partidoId={partidoId === undefined ? undefined : Number(partidoId)} />;
}

function Marco({ sesion, torneoId, children }: { sesion: Sesion; torneoId: number; children: ReactNode }) {
  return (
    <div className="min-h-screen bg-papel text-noche md:pl-16">
      <EncabezadoDelTorneo sesion={sesion} torneoId={torneoId} actual="resultados" />
      {/* Sin el ancho máximo de las otras pantallas: el cuadro usa todo el ancho, alineado con las
          migas y las pestañas. En 1920, la pantalla de escritorio más común, son unos 1850 px (decisión 172). */}
      <div className="px-4 pt-6 pb-10 sm:pt-[34px] md:px-7">
        <div className="flex w-full flex-col gap-4">
          <h1 className="sr-only">Cargar resultado</h1>
          {children}
        </div>
      </div>
    </div>
  );
}

function CargarResultado({ sesion, torneoId, partidoId }: { sesion: Sesion; torneoId: number; partidoId?: number }) {
  const slug = sesion.organizacion.slug;
  const partidos = usePartidos(slug, torneoId);
  const sesionInvalida = useSesionInvalida(partidos.error);
  const navegar = useNavigate();
  // Mientras se guarda, la carga avisa y el panel no se cierra.
  const [guardando, setGuardando] = useState(false);
  const alGuardando = useCallback((valor: boolean) => setGuardando(valor), []);
  const cerrar = () => navegar(`/torneos/${torneoId}/resultados`);

  if (partidos.error?.message === 'TORNEO_NO_ENCONTRADO' && !partidos.data) {
    return (
      <Marco sesion={sesion} torneoId={torneoId}>
        <div className="flex flex-col items-start gap-3">
          <p className="text-[15px] text-pizarra-500">No encontramos ese torneo.</p>
          <Boton onClick={() => navegar('/inicio')}>Volver al inicio</Boton>
        </div>
      </Marco>
    );
  }
  if (partidos.error && !partidos.data && !sesionInvalida) {
    return (
      <Marco sesion={sesion} torneoId={torneoId}>
        <div className="flex flex-col items-start gap-3">
          <p className="text-[15px] text-pizarra-500">No pudimos cargar los partidos.</p>
          <Boton onClick={() => void partidos.refetch()}>Probar de nuevo</Boton>
        </div>
      </Marco>
    );
  }
  if (!partidos.data) {
    return (
      <Marco sesion={sesion} torneoId={torneoId}>
        <Esqueleto forma="pagina" />
      </Marco>
    );
  }

  // Con los cuadros jugados, están los campeones: el torneo se puede cerrar (decisión 058).
  const nadaPendiente = !primeroSinResultado(partidos.data.partidos);
  const conCuadros = partidos.data.partidos.some((p) => p.fase === 'eliminatoria');

  return (
    <Marco sesion={sesion} torneoId={torneoId}>
      {nadaPendiente && (
        <Tarjeta className="flex flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="flex flex-col gap-1">
            <h2 className="text-[22px] font-display font-semibold tracking-[-0.02em]">No falta cargar ningún resultado</h2>
            <p className="text-sm text-pizarra-500">
              {conCuadros
                ? 'Los campeones están definidos. Si tenés que corregir un resultado, elegí el partido.'
                : 'Si tenés que corregir uno, elegí el partido.'}
            </p>
          </div>
          {conCuadros && (
            <Boton variante="organizador" className="font-semibold" onClick={() => navegar(`/torneos/${torneoId}/cierre`)}>
              Cerrar el torneo
            </Boton>
          )}
        </Tarjeta>
      )}
      <ElegirPartido
        slug={slug}
        torneoId={torneoId}
        actual={partidoId}
        alCerrar={cerrar}
        bloqueado={guardando}
        carga={
          partidoId === undefined ? undefined : (
            // Con la key, cambiar de partido arranca la carga de cero.
            <CargaDelPartido key={partidoId} sesion={sesion} torneoId={torneoId} partidoId={partidoId} alCerrar={cerrar} alGuardando={alGuardando} />
          )
        }
      />
    </Marco>
  );
}
