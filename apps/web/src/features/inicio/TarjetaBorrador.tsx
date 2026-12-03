import { BotonLink } from '../../components/Boton';
import { BotonBorrarTorneo } from './BotonBorrarTorneo';
import { TarjetaDeColumna } from './TarjetaDeColumna';
import type { TorneoEnBorrador } from './tiposDeInicio';

// Los borradores no los ve ningún jugador: se terminan o se borran (decisión 189). Es una sola
// tarjeta para todas sus categorías, así que el tachito lo borra entero.
export function TarjetaBorrador({ torneo }: { torneo: TorneoEnBorrador }) {
  return (
    <TarjetaDeColumna
      calendario={torneo.calendario}
      nombre={torneo.nombre}
      detalle={torneo.detalle}
      esquina={
        torneo.sePuedeBorrar && (
          <BotonBorrarTorneo
            id={torneo.id}
            nombre={torneo.nombre}
            consecuencias={[
              torneo.categorias > 1
                ? `Se borra el borrador con sus ${torneo.categorias} categorías. Nadie lo vio todavía.`
                : 'Se borra el borrador. Nadie lo vio todavía.',
            ]}
          />
        )
      }
      acciones={
        <BotonLink className="grow" to={`/torneos/${torneo.id}`}>
          Seguir editando
        </BotonLink>
      }
    />
  );
}
