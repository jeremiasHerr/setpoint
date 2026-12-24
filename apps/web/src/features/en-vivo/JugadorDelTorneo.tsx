import { delConsuelo, type PartidoDelRecorrido, type Recorrido } from '@setpoint/shared';
import { NombreJugador } from '../../components/NombreJugador';
import { ConCifras } from '../../components/Numero';
import { rotuloDeRonda } from '../cuadros/cuadro';
import { hastaDonde } from '../ficha/hastaDonde';

// "Octavos de final, ganó 3 de 4". En el cuadro consuelo lo dice con su nombre.
function resumen({ instancia, jugados, ganados }: Recorrido, consuelo: string) {
  const enElConsuelo = instancia.tipo === 'cuadro' && instancia.cuadro === 'complementaria';
  const llego = `${hastaDonde(instancia)}${enElConsuelo ? ` ${delConsuelo(consuelo)}` : ''}`;
  return jugados > 0 ? `${llego}, ganó ${ganados} de ${jugados}` : llego;
}

const donde = ({ donde }: PartidoDelRecorrido) =>
  donde.tipo === 'zona' ? `zona ${donde.grupo}` : rotuloDeRonda(donde.ronda, donde.rondas);

// Cómo le fue en este torneo a quien se eligió en el buscador (decisión 222): hasta dónde llegó y sus
// partidos, de la final hacia la zona. La barra noche marca los ganados. En la compu, los 7 de un
// finalista con zonas de 4 y cuadro de 16 entran sin deslizar.
export function JugadorDelTorneo({ recorrido, nombreCuadroConsuelo }: { recorrido: Recorrido | null; nombreCuadroConsuelo: string }) {
  if (!recorrido) return <p className="py-3 text-[15px]">No jugó este torneo</p>;

  return (
    <div className="flex flex-col pt-3">
      <p className="pb-1 text-[15px] sm:text-sm">
        <ConCifras>{resumen(recorrido, nombreCuadroConsuelo)}</ConCifras>
      </p>
      <ul className="flex flex-col">
        {recorrido.partidos.map((partido) => (
          <li
            key={partido.id}
            className="flex items-center gap-2.5 border-b border-linea-suave py-2 last:border-b-0 sm:border-b-0 sm:py-1"
          >
            <span aria-hidden className={`w-1 shrink-0 self-stretch rounded-full ${partido.gano ? 'bg-noche' : 'bg-linea'}`} />
            <div className="flex min-w-0 flex-1 flex-col sm:flex-row sm:items-center sm:gap-2">
              <span className="text-[15px] text-pizarra-500 sm:w-[58px] sm:shrink-0 sm:text-[13px]">
                <ConCifras>{donde(partido)}</ConCifras>
                <span className="sm:sr-only">, {partido.gano ? 'le ganó a' : 'perdió con'}</span>
              </span>
              <span className={`min-w-0 text-[15px] sm:flex-1 sm:text-sm ${partido.gano ? 'font-semibold' : 'text-pizarra-500'}`}>
                <NombreJugador jugador={partido.rival} />
              </span>
            </div>
            <ConCifras className="shrink-0 text-[15px] sm:text-[13px]">{partido.marcador}</ConCifras>
          </li>
        ))}
      </ul>
    </div>
  );
}
