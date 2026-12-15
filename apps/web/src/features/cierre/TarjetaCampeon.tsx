import { nombreEnFrase, type CampeonDelCuadro } from '@setpoint/shared';
import { Numero } from '../../components/Numero';
import { Tarjeta } from '../../components/Tarjeta';
import { nombreDelCuadro } from '../cuadros/cuadro';
import { iniciales } from '../organizador/encabezado';
import { NombreJugador } from '../../components/NombreJugador';

// Cómo ganó la final: el marcador, o cómo terminó si no se jugó entero.
function ComoGano({ campeon: { rival, estado, sets } }: { campeon: CampeonDelCuadro }) {
  if (estado === 'walkover') return <>le ganó a {nombreEnFrase(rival)} por W.O.</>;
  if (estado === 'abandono') return <>le ganó a {nombreEnFrase(rival)} por abandono</>;
  return (
    <>
      le ganó a {nombreEnFrase(rival)}{' '}
      <Numero className="whitespace-nowrap">{sets.map((s) => `${s.propios}-${s.rival}`).join(' ')}</Numero>
    </>
  );
}

export function TarjetaCampeon({ campeon, consuelo }: { campeon: CampeonDelCuadro; consuelo: string }) {
  const principal = campeon.cuadro === 'campeonato';
  return (
    <Tarjeta className="flex flex-col gap-[13px] p-[18px]">
      <span className="text-[12.5px] font-medium text-noche">{nombreDelCuadro(campeon.cuadro, consuelo)}</span>
      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className={`flex size-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${
            principal ? 'bg-lona-fondo text-lona-texto' : 'bg-linea-suave text-pizarra-500'
          }`}
        >
          {iniciales(`${campeon.nombre} ${campeon.apellido}`)}
        </span>
        <div className="flex min-w-0 flex-col gap-px">
          <NombreJugador jugador={campeon} className="text-[17px] font-semibold" />
          <p className="text-[13px] text-pizarra-500">
            campeón · <ComoGano campeon={campeon} />
          </p>
        </div>
      </div>
    </Tarjeta>
  );
}
