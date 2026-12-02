import type { PestanaDelTorneo } from '@setpoint/shared';
import type { ComponentType, SVGProps } from 'react';
import { Link } from 'react-router-dom';
import { IconoCierre, IconoInscripciones, IconoResultados, IconoTablero, IconoZonas } from './IconosDelTorneo';

const ICONOS: Record<PestanaDelTorneo, ComponentType<SVGProps<SVGSVGElement>>> = {
  inscripciones: IconoInscripciones,
  zonas: IconoZonas,
  tablero: IconoTablero,
  resultados: IconoResultados,
  cierre: IconoCierre,
};

export type PantallaDeLaColumna = {
  clave: PestanaDelTorneo;
  etiqueta: string;
  ruta: string;
  estado: 'actual' | 'disponible' | 'apagada';
};

type Props = {
  pantallas: PantallaDeLaColumna[];
  // Al tocar una apagada, el encabezado dice por qué, como con las pestañas.
  alTocarApagada: (clave: PestanaDelTorneo) => void;
  motivoId?: string;
};

const fila = 'relative flex h-11 items-center gap-3.5 rounded-lg px-3 text-sm whitespace-nowrap';
// El nombre aparece cuando la columna se abre, y se va antes que ella al cerrarse.
const nombre =
  'opacity-0 transition-opacity duration-100 group-hover:opacity-100 group-hover:delay-75 group-focus-within:opacity-100 group-focus-within:delay-75 motion-reduce:transition-none';

// Las pantallas del torneo desde 768 px: una columna noche de 64 px con un ícono por pantalla, fija
// debajo del encabezado. Al acercar el mouse o llegar con Tab se abre a 232 px por encima del
// contenido, sin correrlo, y dice los nombres (decisión 177). Por encima de los menús de las filas
// (z-10) y por debajo del encabezado (z-30).
export function ColumnaDelTorneo({ pantallas, alTocarApagada, motivoId }: Props) {
  return (
    <nav
      aria-label="Pantallas del torneo"
      className="group fixed top-[60px] bottom-0 left-0 z-20 hidden w-16 flex-col gap-1 overflow-hidden border-t border-borde-noche bg-noche-900 px-2.5 py-3.5 transition-[width,box-shadow] duration-200 ease-out hover:w-[232px] hover:shadow-[18px_0_40px_-24px_rgba(11,18,32,0.55)] focus-within:w-[232px] focus-within:shadow-[18px_0_40px_-24px_rgba(11,18,32,0.55)] motion-reduce:transition-none md:flex"
    >
      {pantallas.map(({ clave, etiqueta, ruta, estado }) => {
        const Icono = ICONOS[clave];
        const contenido = (
          <>
            <Icono className="shrink-0" />
            <span className={nombre}>{etiqueta}</span>
          </>
        );
        if (estado === 'apagada') {
          return (
            <button
              key={clave}
              type="button"
              aria-label={etiqueta}
              title={etiqueta}
              aria-disabled="true"
              aria-describedby={motivoId}
              onClick={() => alTocarApagada(clave)}
              className={`${fila} cursor-default text-pizarra-500`}
            >
              {contenido}
            </button>
          );
        }
        const activa = estado === 'actual';
        return (
          <Link
            key={clave}
            to={ruta}
            aria-label={etiqueta}
            title={etiqueta}
            aria-current={activa ? 'page' : undefined}
            className={
              activa
                ? `${fila} bg-noche-2 font-semibold text-papel before:absolute before:top-2.5 before:bottom-2.5 before:-left-2.5 before:w-[3px] before:rounded-r-sm before:bg-lona [&>svg]:text-lona`
                : `${fila} font-medium text-pizarra-400 hover:bg-noche-2 hover:text-papel`
            }
          >
            {contenido}
          </Link>
        );
      })}
    </nav>
  );
}
