import type { SituacionDelPartido } from '@setpoint/shared';
import { nombreDelCuadro } from '../cuadros/cuadro';
import { ConCifras, Numero } from '../../components/Numero';
import { MARCA, type EstadoDeMarca } from '../../components/marcas';
import { rondaCorta } from './etapas';
import type { Miniatura } from './tiposDeInicio';

// De la situación de un partido a su marca: lo jugado en noche, con fecha en azul, sin coordinar
// punteado, vencido en rojo, y los que esperan al anterior en gris claro (decisión 193).
function marcaDe(situacion: SituacionDelPartido): EstadoDeMarca {
  switch (situacion) {
    case 'jugado':
      return 'hecho';
    case 'con_fecha':
    case 'falta_cargar':
      return 'en-curso';
    case 'sin_coordinar':
      return 'pendiente';
    case 'vencido':
      return 'vencido';
    default:
      return 'esperando';
  }
}

// Un grupo de marcas con su rótulo abajo. Cada grupo ocupa el ancho de las marcas que tiene, así
// todas miden lo mismo entre grupos.
function GrupoDeMarcas({ marcas, rotulo }: { marcas: EstadoDeMarca[]; rotulo?: string }) {
  return (
    <div style={{ flexGrow: marcas.length }} className="flex min-w-0 basis-0 flex-col gap-2">
      <div style={{ gridTemplateColumns: `repeat(${marcas.length}, minmax(0, 1fr))` }} className="grid gap-1">
        {marcas.map((marca, i) => (
          <span key={i} className={`block h-6 rounded-[3px] ${MARCA[marca]}`} />
        ))}
      </div>
      {rotulo && <span className="text-[14px] whitespace-nowrap text-pizarra-450">{rotulo}</span>}
    </div>
  );
}

// Lo que se ve de la estación actual de una fila: qué cuenta ("Pagaron 0 / 9") y una marca por cada
// cosa que se cuenta.
export function MiniaturaDeEtapa({ miniatura, nombreCuadroConsuelo }: { miniatura: Miniatura; nombreCuadroConsuelo: string }) {
  if (miniatura.tipo === 'cierre') {
    return (
      // Apilado: en la columna de Cierre, el nombre y la fecha en un renglón se cortaban por la mitad.
      <p className="flex flex-col gap-0.5 text-[14.5px] text-pizarra-450">
        {miniatura.campeon ? (
          <>
            <span>Campeón</span>
            <b className="text-[15px] font-semibold text-noche">{miniatura.campeon}</b>
            {miniatura.termino && <ConCifras>{`terminó el ${miniatura.termino}`}</ConCifras>}
          </>
        ) : (
          'Sin campeón del cuadro principal'
        )}
      </p>
    );
  }

  const [titulo, hechos, total, nota] =
    miniatura.tipo === 'cupo'
      ? ['Pagaron', miniatura.pagaron, miniatura.cupo, miniatura.nota]
      : [miniatura.titulo, miniatura.hechos, miniatura.total, miniatura.nota];

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-3">
      <p className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 text-[14.5px] text-pizarra-450">
        <b className="text-[15px] font-semibold text-noche">{titulo}</b>
        <Numero className="text-[15px] font-medium text-noche">
          {hechos} / {total}
        </Numero>
        {nota && <ConCifras>{String(nota)}</ConCifras>}
      </p>

      {miniatura.tipo === 'cupo' && (
        <div
          role="img"
          aria-label={`${miniatura.pagaron} de ${miniatura.cupo} pagaron`}
          className="flex max-w-[420px]"
        >
          <GrupoDeMarcas
            marcas={Array.from({ length: miniatura.cupo }, (_, i): EstadoDeMarca => (i < miniatura.pagaron ? 'hecho' : 'pendiente'))}
          />
        </div>
      )}

      {miniatura.tipo === 'zonas' && (
        <div role="img" aria-label={`${miniatura.hechos} de ${miniatura.total} partidos de zona jugados`} className="grid grid-cols-4 gap-x-3 gap-y-2.5 lg:flex lg:items-start">
          {miniatura.zonas.map((zona) => (
            <GrupoDeMarcas key={zona.grupo} rotulo={zona.grupo} marcas={zona.partidos.map(marcaDe)} />
          ))}
        </div>
      )}

      {miniatura.tipo === 'cuadros' &&
        miniatura.cuadros.map(({ cuadro, rondas }) => (
          <div key={cuadro} role="img" aria-label={`${nombreDelCuadro(cuadro, nombreCuadroConsuelo)}: ${rondas.length} rondas`} className="flex flex-col items-start gap-2">
            {/* El Campeonato en ámbar y el consuelo en petróleo, como en los cuadros. */}
            <span
              className={`rounded-full px-2.5 py-0.5 text-[14px] leading-normal font-medium ${cuadro === 'campeonato' ? 'bg-ambar-fondo text-ambar' : 'bg-petroleo-fondo text-petroleo'}`}
            >
              {nombreDelCuadro(cuadro, nombreCuadroConsuelo)}
            </span>
            <div className="flex w-full items-start gap-3">
              {rondas.map((ronda, i) => (
                <GrupoDeMarcas key={i} rotulo={rondaCorta(i + 1, rondas.length)} marcas={ronda.map(marcaDe)} />
              ))}
            </div>
          </div>
        ))}
    </div>
  );
}
