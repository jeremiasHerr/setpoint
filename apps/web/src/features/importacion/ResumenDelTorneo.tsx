import { MARCA } from '../../components/marcas';
import { ConCifras, Numero } from '../../components/Numero';
import { cuantasZonas, quienesPasan, type TorneoDelFinal, type ZonaDelFinal } from './final-del-torneo';
import { fechaLimite } from './historial';

type Props = {
  torneo: TorneoDelFinal;
  // Al llegar desde Confirmar, las marcas se llenan; al volver a la página, aparecen quietas.
  animar: boolean;
};

// La llegada dura poco más de medio segundo, haya los partidos que haya.
const LLEGADA_MS = 520;

const suma = (zonas: ZonaDelFinal[], cuenta: (z: ZonaDelFinal) => number) => zonas.reduce((total, z) => total + cuenta(z), 0);

// "Los 3 que faltan, hasta el 14/12". Sin fecha, se cargan desde el tablero.
function loQueFalta(faltan: number, hasta: string | null) {
  if (faltan === 0) return 'No quedó ninguno por jugar';
  const cuales = faltan === 1 ? 'El que falta' : `Los ${faltan} que faltan`;
  if (hasta) return `${cuales}, hasta el ${fechaLimite(hasta)}`;
  return `${cuales} ${faltan === 1 ? 'se carga' : 'se cargan'} desde el tablero`;
}

// "La F: 2 jugadores cambian de puesto." o "Las zonas B y F."
function cualesCambian(distintas: ZonaDelFinal[]) {
  if (distintas.length === 1) {
    const [zona] = distintas;
    const cambian = zona.jugadores.filter((j) => j.enElPdf !== null && j.enElPdf !== j.puesto).length;
    if (cambian === 0) return `La ${zona.nombre}: un total no es el que da su grilla. Abajo, por qué.`;
    return `La ${zona.nombre}: ${cambian === 1 ? 'un jugador cambia' : `${cambian} jugadores cambian`} de puesto. Abajo, por qué.`;
  }
  const nombres = distintas.map((z) => z.nombre);
  return `Las zonas ${nombres.slice(0, -1).join(', ')} y ${nombres.at(-1)}. Abajo, por qué.`;
}

// La barra de marcas de las zonas, sobre noche: una marca por partido, papel el que entró con su resultado
// y punteado el que falta. Con más de 8 zonas, en el celular va en cuatro columnas.
function MarcasDeLasZonas({ zonas, animar }: { zonas: ZonaDelFinal[]; animar: boolean }) {
  const conResultado = suma(zonas, (z) => z.conResultado);
  const paso = Math.min(13, LLEGADA_MS / Math.max(1, conResultado));
  let orden = 0;
  return (
    <div className={zonas.length > 8 ? 'grid grid-cols-4 gap-x-4 gap-y-3 md:flex md:gap-[18px]' : 'flex gap-2.5 md:gap-[18px]'}>
      {zonas.map((z) => (
        <div key={z.nombre} className="flex min-w-0 flex-1 basis-0 flex-col gap-1.5 md:gap-2">
          <div aria-hidden="true" className="grid gap-0.5 md:gap-[3px]" style={{ gridTemplateColumns: `repeat(${z.partidos}, minmax(0, 1fr))` }}>
            {Array.from({ length: z.partidos }, (_, i) => {
              const jugado = i < z.conResultado;
              const demora = jugado ? Math.round(orden++ * paso) : 0;
              return (
                <span
                  key={i}
                  className={`h-9 origin-bottom rounded-[2px] md:h-11 md:rounded-[3px] ${MARCA[jugado ? 'con-resultado' : 'sin-resultado']} ${animar && jugado ? 'motion-safe:animate-marca-llena' : ''}`}
                  style={animar && jugado ? { animationDelay: `${demora}ms` } : undefined}
                />
              );
            })}
          </div>
          <p className="flex flex-col items-center text-[12.5px] text-pizarra-400 md:flex-row md:justify-between md:text-sm">
            <b className="font-semibold text-white">{z.nombre}</b>
            <span className="sr-only">: </span>
            <ConCifras>{`${z.conResultado}/${z.partidos}`}</ConCifras>
          </p>
        </div>
      ))}
    </div>
  );
}

// El resumen del final de un torneo importado (decisión 209), en la tarjeta noche de la pantalla: cuántos
// partidos de zona entraron con su resultado, una marca por partido, y lo que se armó con ellos.
export function ResumenDelTorneo({ torneo, animar }: Props) {
  const { creado, zonas } = torneo;
  const partidos = zonas ? suma(zonas, (z) => z.partidos) : creado.conResultado + creado.paraJugar;
  const conResultado = zonas ? suma(zonas, (z) => z.conResultado) : creado.conResultado;
  const nuevos = creado.jugadoresNuevos;
  const yaEstaban = creado.inscriptos - nuevos;
  const distintas = zonas?.filter((z) => z.distinta) ?? [];
  const formato = zonas ? cuantasZonas(zonas) : null;

  const dato = 'flex flex-wrap content-start items-center gap-x-2.5 gap-y-1.5 pt-3.5 md:pt-4';
  // En el celular van uno abajo del otro: el último no lleva espacio debajo.
  const conEspacio = 'pb-3.5 md:pb-0';
  const separado = 'border-t border-borde-noche md:border-t-0 md:border-l md:px-6';

  return (
    <section aria-label="El torneo importado" className="flex flex-col gap-5 rounded-superficie bg-noche p-5 text-white md:gap-6 md:px-7 md:pt-[26px] md:pb-6">
      <div className="grid gap-5 md:grid-cols-[310px_minmax(0,1fr)] md:items-end md:gap-11">
        <div className="flex flex-col">
          <p className="flex items-baseline gap-2.5">
            <Numero className="text-[56px] font-medium leading-[0.92] tracking-[-0.045em] md:text-[68px]">{conResultado}</Numero>
            <span className="text-[22px] text-pizarra-400 md:text-[26px]">
              de <Numero>{partidos}</Numero>
            </span>
          </p>
          <strong className="mt-3 text-[17px] font-semibold">partidos de zona, con su resultado</strong>
          <ConCifras className="mt-0.5 text-sm text-pizarra-400">{loQueFalta(partidos - conResultado, creado.fechaLimite)}</ConCifras>
        </div>
        {zonas && <MarcasDeLasZonas zonas={zonas} animar={animar} />}
      </div>

      <dl className={`grid border-t border-borde-noche ${zonas ? 'md:grid-cols-3' : 'md:grid-cols-2'}`}>
        <div className={`${dato} ${conEspacio}`}>
          <dt className="contents">
            <Numero className="text-2xl leading-none font-medium">{creado.inscriptos}</Numero>
            <span className="text-[15px]">{creado.inscriptos === 1 ? 'inscripto' : 'inscriptos'}</span>
          </dt>
          {nuevos > 0 && (
            <dd className="flex items-center gap-2 text-[15px]">
              <span aria-hidden="true" className={`size-2.5 shrink-0 rounded-full ${MARCA.nuevo}`} />
              <span>
                <Numero>{nuevos}</Numero> {nuevos === 1 ? 'nuevo' : 'nuevos'}
                <span className="hidden md:inline"> en el padrón</span>
              </span>
            </dd>
          )}
          <dd className="hidden basis-full text-[13.5px] text-pizarra-400 md:block">
            {nuevos === 0 ? (
              'Todos ya estaban en el padrón.'
            ) : yaEstaban === 0 ? (
              'Todos entraron al padrón con el torneo.'
            ) : yaEstaban === 1 ? (
              'El otro ya estaba.'
            ) : (
              <>
                Los otros <Numero>{yaEstaban}</Numero> ya estaban.
              </>
            )}
          </dd>
        </div>

        {zonas && formato && (
          <div className={`${dato} ${conEspacio} ${separado}`}>
            <dt className="contents">
              <Numero className="text-2xl leading-none font-medium">{formato.cantidad}</Numero>
              <span className="text-[15px]">
                {formato.cantidad === 1 ? 'zona' : 'zonas'}
                {formato.tamanos.length === 1 && (
                  <>
                    {' '}
                    de <Numero>{formato.tamanos[0][0]}</Numero>
                  </>
                )}
              </span>
            </dt>
            {formato.tamanos.length > 1 && (
              <dd className="text-[15px] text-pizarra-400">
                <ConCifras>{formato.tamanos.map(([tamano, cuantas]) => `${cuantas} de ${tamano}`).join(' y ')}</ConCifras>
              </dd>
            )}
            <dd className="hidden basis-full text-[13.5px] text-pizarra-400 md:block">
              <ConCifras>{quienesPasan(creado, zonas)}</ConCifras>
            </dd>
          </div>
        )}

        <div className={`${dato} ${separado}`}>
          {zonas ? (
            <>
              <dt className="contents">
                <Numero className="text-2xl leading-none font-medium">{distintas.length}</Numero>
                <span className="text-[15px]">{distintas.length === 1 ? 'zona distinta de tu PDF' : 'zonas distintas de tu PDF'}</span>
              </dt>
              <dd className="hidden basis-full text-[13.5px] text-pizarra-400 md:block">
                {distintas.length === 0 ? 'Todas quedaron como en tu PDF.' : <ConCifras>{cualesCambian(distintas)}</ConCifras>}
              </dd>
            </>
          ) : (
            <>
              <dt className="contents">
                <Numero className="text-2xl leading-none font-medium">{creado.paraJugar}</Numero>
                <span className="text-[15px]">{creado.paraJugar === 1 ? 'partido para jugar' : 'partidos para jugar'}</span>
              </dt>
              <dd className="hidden basis-full text-[13.5px] text-pizarra-400 md:block">Se cargan desde el tablero.</dd>
            </>
          )}
        </div>
      </dl>
    </section>
  );
}
