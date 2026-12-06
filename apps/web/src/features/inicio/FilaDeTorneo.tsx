import { Link } from 'react-router-dom';
import { BotonLink } from '../../components/Boton';
import { IconoEngranaje } from '../../components/IconoEngranaje';
import { ConCifras } from '../../components/Numero';
import { BotonBorrarTorneo } from './BotonBorrarTorneo';
import { BotonCopiarLink } from './BotonCopiarLink';
import { CuadritoDeEtapa, EtiquetaDeEtapa } from './EtiquetaDeEtapa';
import { ESTACIONES, ETAPAS, type ClaveEtapa } from './etapas';
import { MiniaturaDeEtapa } from './MiniaturaDeEtapa';
import type { FilaDeTorneo as Fila } from './tiposDeInicio';

// Las columnas de la línea en la compu: el torneo, las cinco estaciones y la acción. La cabecera
// y las filas la comparten.
export const COLUMNAS_DE_LA_LINEA = 'lg:grid lg:grid-cols-[300px_repeat(5,minmax(0,1fr))_250px]';

// Lo que pasa al borrar una categoría con la inscripción abierta, sin lo que vale 0 (decisión 189).
function consecuenciasDeBorrar({ esperando, otrasCategorias }: Fila) {
  return [
    'Se borra la inscripción de esta categoría y su link deja de funcionar.',
    ...(esperando > 0
      ? [`Se cancela${esperando === 1 ? ' 1 reserva o solicitud' : `n ${esperando} reservas o solicitudes`} sin pagar, sin avisarles.`]
      : []),
    ...(otrasCategorias > 0 ? ['Las otras categorías del torneo siguen como están.'] : []),
  ];
}

// A dónde lleva la fila entera: donde se sigue el torneo en su etapa.
function destinoDe({ id, etapa }: Fila) {
  if (etapa === 'inscripcion' || etapa === 'sorteo') return `/torneos/${id}/inscripciones`;
  if (etapa === 'terminado') return `/torneos/${id}/cierre`;
  return `/torneos/${id}/tablero`;
}

// El botón del momento (null si no hay), uno solo y principal como mucho. Ocupa todo el ancho en el celular.
function accionDe(fila: Fila) {
  const ancho = 'w-full lg:w-auto text-[15px]';
  switch (fila.etapa) {
    case 'inscripcion':
      return <BotonCopiarLink torneo={fila} className={`${ancho} h-12 lg:h-11 px-4`} />;
    case 'sorteo':
      return (
        <BotonLink variante="principal" className={`${ancho} h-12 font-semibold lg:h-11`} to={`/torneos/${fila.id}/sorteo`}>
          Sortear las zonas
        </BotonLink>
      );
    case 'zonas':
      // El botón de cerrar las zonas está en el tablero.
      return fila.sePuedeCerrar ? (
        <BotonLink variante="principal" className={`${ancho} h-12 font-semibold lg:h-11`} to={`/torneos/${fila.id}/tablero`}>
          Cerrar las zonas
        </BotonLink>
      ) : null;
    case 'cuadros':
      return fila.sePuedeCerrar ? (
        <BotonLink variante="principal" className={`${ancho} h-12 font-semibold lg:h-11`} to={`/torneos/${fila.id}/cierre`}>
          Cerrar el torneo
        </BotonLink>
      ) : null;
    default:
      return null;
  }
}

// Una fila de la línea chica del celular: cinco puntos unidos, con la estación actual en anillo.
function PuntosDeEtapa({ etapa }: { etapa: ClaveEtapa }) {
  const actual = ESTACIONES.findIndex((e) => e.etapa === etapa);
  return (
    <div aria-hidden="true" className="flex w-[150px] items-center lg:hidden">
      {ESTACIONES.map(({ etapa: clave }, i) => (
        <span key={clave} className="contents">
          {i === actual ? (
            <i className={`size-4 shrink-0 rounded-full border-4 bg-papel outline-1 outline-noche ${ETAPAS[etapa].anillo}`} />
          ) : (
            <i className={`size-2.5 shrink-0 rounded-full border-[1.5px] ${i < actual ? 'border-noche bg-noche' : 'border-pizarra-400 bg-papel'}`} />
          )}
          {i < ESTACIONES.length - 1 && <em className={`h-0.5 flex-1 ${i < actual ? 'bg-noche' : 'bg-linea'}`} />}
        </span>
      ))}
    </div>
  );
}

function Chevron() {
  return (
    <svg width="20" height="20" viewBox="0 0 18 18" aria-hidden="true">
      <path d="M7 4l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// Una fila de la línea de etapas: un torneo, con lo que ya pasó, dónde está y qué hacer ahora
// (decisión 193). En la compu es una fila de la grilla; en el celular, una tarjeta.
export function FilaDeTorneo({ fila, nombreCuadroConsuelo }: { fila: Fila; nombreCuadroConsuelo: string }) {
  const accion = accionDe(fila);
  const estacion = ESTACIONES.findIndex((e) => e.etapa === fila.etapa);
  // Cada uno solo mientras se puede: si apareciera para decir que no, confundiría (decisiones 101 y 189).
  const editar = fila.etapa === 'inscripcion' && fila.sePuedeEditar;
  const borrar = fila.etapa === 'inscripcion' && fila.sePuedeBorrar;

  return (
    <div className={`relative flex min-h-[112px] flex-col gap-3.5 border-t border-linea px-0 py-4 lg:gap-0 lg:p-0 ${COLUMNAS_DE_LA_LINEA}`}>
      <div className="flex flex-col items-start gap-0.5 pr-12 lg:px-6 lg:py-[22px] lg:pr-6">
        <div className="mb-2 flex items-center gap-2.5">
          <EtiquetaDeEtapa etapa={fila.etapa} />
          <span className="text-[14.5px] text-pizarra-450">{fila.calendario}</span>
        </div>
        {/* El nombre lleva al mismo lugar que el chevrón: es lo primero que se toca para entrar. */}
        <h3 className="text-lg font-semibold tracking-[-0.02em]">
          <Link
            to={destinoDe(fila)}
            className="rounded-sm underline-offset-[3px] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-noche"
          >
            {fila.nombre}
          </Link>
        </h3>
        <p className="text-[14.5px] text-pizarra-450">
          <ConCifras>{fila.detalle}</ConCifras>
        </p>
        {(editar || borrar) && (
          <div className="-mx-2.5 mt-1 flex">
            {editar && (
              <Link
                to={`/torneos/${fila.convocatoriaId}`}
                state={{ desde: fila.id }}
                aria-label="Editar el torneo"
                title="Editar el torneo"
                className="flex size-11 shrink-0 items-center justify-center rounded-control text-pizarra-500 hover:text-noche"
              >
                <IconoEngranaje className="size-5" />
              </Link>
            )}
            {borrar && (
              <BotonBorrarTorneo id={fila.id} nombre={fila.nombre} consecuencias={consecuenciasDeBorrar(fila)} />
            )}
          </div>
        )}
      </div>

      <PuntosDeEtapa etapa={fila.etapa} />

      {/* Las estaciones que ya pasaron: un punto y la línea que sigue, con su leyenda. */}
      {fila.pasadas.slice(0, estacion).map((leyenda, i) => (
        <div key={ESTACIONES[i].etapa} className="relative hidden items-center lg:flex">
          <span className="absolute top-1/2 right-0 left-[7px] -mt-px h-0.5 bg-noche" />
          <i className="relative size-3.5 rounded-full bg-noche" />
          {leyenda && (
            <span className="absolute top-[calc(50%+14px)] left-0 text-[14px] whitespace-nowrap text-pizarra-450">
              <ConCifras>{leyenda}</ConCifras>
            </span>
          )}
        </div>
      ))}

      {/* La estación actual: el anillo del color de la etapa y la miniatura hasta el final de la línea.
          Sin acción, ocupa también su columna: en Cierre, la sola columna no alcanza para el campeón. */}
      <div
        style={{ gridColumn: `${estacion + 2} / ${accion ? 7 : 8}` }}
        className={`flex items-center gap-4 lg:py-[22px] ${accion ? 'lg:pr-5' : 'lg:pr-16'}`}
      >
        <i className={`hidden size-5 shrink-0 rounded-full border-[5px] bg-papel outline-1 outline-noche lg:block ${ETAPAS[fila.etapa].anillo}`} />
        <MiniaturaDeEtapa miniatura={fila.miniatura} nombreCuadroConsuelo={nombreCuadroConsuelo} />
      </div>

      <div className={`flex items-center justify-end gap-2.5 lg:px-5 lg:pl-2 ${accion ? '' : 'max-lg:-mt-3.5 lg:absolute lg:inset-y-0 lg:right-0'}`}>
        {accion}
        {/* El mismo link que el nombre, para el mouse y el dedo: en el celular va arriba a la derecha de
            la tarjeta. Fuera del tabulador y de los lectores de pantalla, que ya tienen el del nombre. */}
        <Link
          to={destinoDe(fila)}
          tabIndex={-1}
          aria-hidden="true"
          className="absolute top-2 right-0 flex size-11 items-center justify-center rounded-control text-pizarra-450 hover:text-noche lg:static"
        >
          <Chevron />
        </Link>
      </div>
    </div>
  );
}

// La cabecera de la línea: el nombre de cada estación con su color, que hace de leyenda.
export function CabeceraDeLaLinea() {
  return (
    <div className={`hidden items-center bg-niebla text-[14px] font-medium ${COLUMNAS_DE_LA_LINEA}`}>
      <div className="py-3.5 pl-6">Torneo</div>
      {ESTACIONES.map(({ etapa, nombre }) => (
        <div key={etapa} className="flex items-center gap-2 py-3.5">
          <CuadritoDeEtapa etapa={etapa} />
          {nombre}
        </div>
      ))}
      <div />
    </div>
  );
}
