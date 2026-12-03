import { Link } from 'react-router-dom';
import { BotonLink } from '../../components/Boton';
import { IconoEngranaje } from '../../components/IconoEngranaje';
import { BotonBorrarTorneo } from './BotonBorrarTorneo';
import { BotonCopiarLink } from './BotonCopiarLink';
import { CuentaDelCupo, TarjetaDeColumna } from './TarjetaDeColumna';
import type { TorneoConInscripcionAbierta } from './tiposDeInicio';

// Lo que pasa al borrar una categoría con la inscripción abierta, sin lo que vale 0.
function consecuenciasDeBorrar({ esperando, otrasCategorias }: TorneoConInscripcionAbierta) {
  return [
    'Se borra la inscripción de esta categoría y su link deja de funcionar.',
    ...(esperando > 0
      ? [`Se cancela${esperando === 1 ? ' 1 reserva o solicitud' : `n ${esperando} reservas o solicitudes`} sin pagar, sin avisarles.`]
      : []),
    ...(otrasCategorias > 0 ? ['Las otras categorías del torneo siguen como están.'] : []),
  ];
}

export function TarjetaInscripcionAbierta({ torneo }: { torneo: TorneoConInscripcionAbierta }) {

  return (
    <TarjetaDeColumna
      calendario={torneo.calendario}
      nombre={torneo.nombre}
      detalle={torneo.detalle}
      esquina={
        // Cada uno solo mientras se puede: si apareciera para decir que no, confundiría (decisiones
        // 101 y 189).
        (torneo.sePuedeEditar || torneo.sePuedeBorrar) && (
          <>
            {torneo.sePuedeEditar && (
              <Link
                to={`/torneos/${torneo.convocatoriaId}`}
                state={{ desde: torneo.id }}
                aria-label="Editar el torneo"
                title="Editar el torneo"
                className="flex size-11 shrink-0 items-center justify-center rounded-control text-pizarra-500 hover:text-noche"
              >
                <IconoEngranaje className="size-5" />
              </Link>
            )}
            {torneo.sePuedeBorrar && (
              <BotonBorrarTorneo id={torneo.id} nombre={torneo.nombre} consecuencias={consecuenciasDeBorrar(torneo)} />
            )}
          </>
        )
      }
      acciones={
        <>
          <BotonLink className="grow" to={`/torneos/${torneo.id}/inscripciones`}>
            Inscripciones
          </BotonLink>
          <BotonCopiarLink torneo={torneo} />
        </>
      }
    >
      <CuentaDelCupo pagaron={torneo.pagaron} cupo={torneo.cupo} />
    </TarjetaDeColumna>
  );
}
