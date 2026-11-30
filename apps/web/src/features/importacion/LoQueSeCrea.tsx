import type { Importacion, TorneoDetectado } from '@setpoint/shared';
import type { ReactNode } from 'react';
import { Numero } from '../../components/Numero';
import { partidosParaJugar } from './decisiones';

// "Primavera, Verano e Invierno".
function enumerar(nombres: string[]) {
  return nombres.length <= 1 ? nombres.join('') : `${nombres.slice(0, -1).join(', ')} y ${nombres.at(-1)}`;
}

// Lo que la importación crea en el circuito al confirmar, dicho antes (decisiones 011 y 098): las
// categorías y los torneos del calendario que las planillas traen y el circuito no tiene, y el ranking.
// `torneos` son los de las planillas de zonas que se van a crear, con una línea cada uno.
export function LoQueSeCrea({ crea, torneos = [] }: { crea: Importacion['crea']; torneos?: TorneoDetectado[] }) {
  const partes: ReactNode[] = [];
  if (crea.categorias.length > 0) {
    partes.push(
      <>
        {crea.categorias.length === 1 ? 'la categoría' : 'las categorías'}{' '}
        <span className="font-semibold text-noche">{enumerar(crea.categorias)}</span>
      </>,
    );
  }
  if (crea.etapas.length > 0) {
    partes.push(
      crea.etapas.length === 1 ? (
        <>
          el torneo del calendario <span className="font-semibold text-noche">{crea.etapas[0]}</span>
        </>
      ) : (
        <>
          los <Numero>{crea.etapas.length}</Numero> torneos del calendario:{' '}
          <span className="font-semibold text-noche">{enumerar(crea.etapas)}</span>
        </>
      ),
    );
  }
  if (partes.length === 0 && !crea.ranking && torneos.length === 0) return null;

  return (
    <div className="flex flex-col gap-1.5 rounded-tarjeta border border-linea bg-niebla px-[18px] py-4 text-[15px] leading-normal text-pizarra-700">
      {partes.length > 0 && (
        <p>
          Al importar, en tu circuito {crea.categorias.length + crea.etapas.length === 1 ? 'se crea' : 'se crean'} {partes[0]}
          {partes[1] && <> y {partes[1]}</>}.
        </p>
      )}
      {crea.ranking && <p>También se activa el ranking, porque la planilla trae puntos.</p>}
      {torneos.map((t) => {
        const paraJugar = partidosParaJugar(t);
        return (
          <p key={t.hojaId}>
            El torneo{' '}
            <span className="font-semibold text-noche">
              {[t.edicion ?? t.titulo, t.categoria].filter(Boolean).join(' · ')}
            </span>
            , con <Numero>{t.jugadores}</Numero> inscriptos y <Numero>{t.partidos}</Numero> partidos:{' '}
            <Numero>{t.partidos - paraJugar}</Numero> con resultado
            {paraJugar > 0 && (
              <>
                {' '}
                y <Numero>{paraJugar}</Numero> para jugar
              </>
            )}
            .
          </p>
        );
      })}
    </div>
  );
}
