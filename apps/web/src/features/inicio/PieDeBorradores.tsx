import { Link } from 'react-router-dom';
import { BotonLink } from '../../components/Boton';
import { IconoMas } from '../../components/IconoMas';
import { soyTitular } from '../auth/sesion';
import { BotonBorrarTorneo } from './BotonBorrarTorneo';
import { EtiquetaDeEtapa } from './EtiquetaDeEtapa';
import type { TorneoEnBorrador } from './tiposDeInicio';

// Lo que pasa al borrar un borrador: nadie lo vio todavía (decisión 189).
function consecuenciasDeBorrar({ categorias }: TorneoEnBorrador) {
  return [
    categorias > 1 ? `Se borra el borrador con sus ${categorias} categorías. Nadie lo vio todavía.` : 'Se borra el borrador. Nadie lo vio todavía.',
  ];
}

// Al pie de la línea: los torneos a medio armar, que no los ve nadie, y cómo empezar otro (decisión 193).
// "Importar un torneo que ya empezó" estaba al pie de la columna En juego (decisión 169).
export function PieDeBorradores({ borradores }: { borradores: TorneoEnBorrador[] }) {
  return (
    <div className="flex flex-col gap-4 border-t border-linea py-5 lg:flex-row lg:flex-wrap lg:items-center lg:justify-between lg:gap-x-6 lg:bg-niebla lg:px-6">
      <div className="flex flex-col items-start gap-2.5 lg:flex-row lg:flex-wrap lg:items-center lg:gap-x-5">
        <EtiquetaDeEtapa etapa="armando" />
        {borradores.map((borrador) => (
          <div key={borrador.id} className="flex flex-wrap items-center gap-x-2.5 text-[15px]">
            <b className="font-semibold">{borrador.nombre}</b>
            <Link to={`/torneos/${borrador.id}`} className="font-medium underline underline-offset-[3px] hover:text-pizarra-500">
              Seguir editando
            </Link>
            {borrador.sePuedeBorrar && (
              <BotonBorrarTorneo id={borrador.id} nombre={borrador.nombre} consecuencias={consecuenciasDeBorrar(borrador)} />
            )}
          </div>
        ))}
        {borradores.length === 0 && <span className="text-[15px] text-pizarra-450">No hay ninguno a medio armar.</span>}
      </div>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:gap-5">
        {/* Importar también carga jugadores y puntos: es del titular (decisión 227). */}
        {soyTitular() && (
          <Link to="/padron/importar?para=torneo" className="text-[15px] font-medium underline underline-offset-[3px] hover:text-pizarra-500">
            Importar un torneo que ya empezó
          </Link>
        )}
        <BotonLink to="/torneos/nuevo" className="h-12 w-full text-[15px] lg:h-11 lg:w-auto">
          <IconoMas className="size-3.5 stroke-[2.4]" />
          Armar el próximo torneo
        </BotonLink>
      </div>
    </div>
  );
}
