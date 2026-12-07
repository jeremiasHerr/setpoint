import type { Importacion, ResultadoDeshacer } from '@setpoint/shared';
import { useState, type ReactNode } from 'react';
import { Boton, BotonLink } from '../../components/Boton';
import { Numero } from '../../components/Numero';
import { Tarjeta } from '../../components/Tarjeta';
import { BotonCopiarLink } from '../inicio/BotonCopiarLink';
import { useRankingPublico } from '../ranking/useRankingPublico';
import { CompararConElPdf } from './CompararConElPdf';
import { categoriasSinPuntos } from './final';
import { torneosDelFinal } from './final-del-torneo';
import { PieDeshacer } from './PieDeshacer';
import { ResumenDelTorneo } from './ResumenDelTorneo';

type Props = {
  slug: string;
  importacion: Importacion;
  // Al llegar desde Confirmar o Importar: las marcas del resumen se llenan.
  animar: boolean;
  alDeshacer: (resultado: ResultadoDeshacer) => void;
  alSubirOtro: () => void;
  // Lo que no se leyó por ser la misma planilla que otra, en una línea.
  avisos?: ReactNode;
};

// Un paso de "Lo que sigue": qué hacer, por qué, y el botón que lo hace.
function Paso({ titulo, texto, children }: { titulo: ReactNode; texto: string; children: ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-[3px] border-t border-linea-suave pt-3.5">
      <b className="font-semibold">{titulo}</b>
      <p className="mb-2 text-sm leading-normal text-pizarra-500">{texto}</p>
      {children}
    </div>
  );
}

const cuantos = (n: number, uno: string, varios: string) => (
  <>
    <Numero>{n}</Numero> {n === 1 ? uno : varios}
  </>
);

// El final de una importación que creó un torneo en curso (decisión 209): el torneo como quedó, cada zona
// al lado del PDF para comprobarla, el tablero, el link en vivo y lo que sigue. Deshacer queda al final.
export function FinalDelTorneo({ slug, importacion, animar, alDeshacer, alSubirOtro, avisos }: Props) {
  const torneos = torneosDelFinal(importacion);
  const [elegido, setElegido] = useState(0);
  const ranking = useRankingPublico(slug);
  const torneo = torneos[Math.min(elegido, torneos.length - 1)];
  if (!torneo) return null;
  const { creado } = torneo;

  const sinPuntos = !!ranking.data?.usaRanking && categoriasSinPuntos(ranking.data).includes(creado.categoria);
  const enVivo = `/torneos/${creado.id}/en-vivo`;
  const partidos = torneos.reduce((suma, t) => suma + t.creado.conResultado + t.creado.paraJugar, 0);
  const nuevos = torneos.reduce((suma, t) => suma + t.creado.jugadoresNuevos, 0);
  const uno = torneos.length === 1;

  return (
    <main className="flex flex-col gap-4 px-4 pb-8 md:gap-[22px] md:px-7 md:pb-11">
      {avisos}
      {!uno && (
        <div role="group" aria-label="Torneo" className="flex flex-wrap gap-2">
          {torneos.map((t, i) => (
            <button
              key={t.creado.id}
              type="button"
              aria-pressed={t === torneo}
              onClick={() => setElegido(i)}
              className={`h-11 rounded-control border px-3.5 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-noche md:h-9 ${
                t === torneo ? 'border-noche bg-noche text-white' : 'border-linea bg-papel text-noche hover:bg-linea-suave'
              }`}
            >
              {t.creado.nombre} · {t.creado.categoria}
            </button>
          ))}
        </div>
      )}

      <ResumenDelTorneo key={creado.id} torneo={torneo} animar={animar} />

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-4 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-6">
        {torneo.zonas ? (
          <CompararConElPdf key={creado.id} zonas={torneo.zonas} conTabla={torneo.conTabla} />
        ) : (
          <Tarjeta className="flex flex-col gap-1 p-5">
            <h2 className="text-[17px] font-semibold">Compará con tu PDF</h2>
            <p className="text-sm leading-normal text-pizarra-500">
              Esta importación es de antes de que Setpoint guardara de qué planilla salió cada torneo. Sus zonas están en el tablero.
            </p>
          </Tarjeta>
        )}

        <div className="flex flex-col gap-4 lg:gap-[18px]">
          <Tarjeta className="flex flex-col p-4 md:p-5">
            <h3 className="text-[17px] font-semibold">Seguilo desde el tablero</h3>
            <p className="mt-1 mb-3.5 text-sm leading-normal text-pizarra-500">
              {creado.paraJugar > 0 ? (
                <>
                  {creado.paraJugar === 1 ? 'Queda' : 'Quedan'} {cuantos(creado.paraJugar, 'partido', 'partidos')} por jugar. Ahí se cargan, y cuando
                  estén se cierran las zonas.
                </>
              ) : (
                'Están todos los resultados: desde ahí se cierran las zonas y se arman los cuadros.'
              )}
            </p>
            <BotonLink to={`/torneos/${creado.id}/tablero`} variante="principal" className="h-12 w-full md:h-10">
              Abrir el tablero
            </BotonLink>
          </Tarjeta>

          <Tarjeta className="flex flex-col p-4 md:p-5">
            <h3 className="text-[17px] font-semibold">Compartí el torneo con el grupo</h3>
            <p className="mt-1 mb-3.5 text-sm leading-normal text-pizarra-500">Reemplaza al PDF: se actualiza solo con cada resultado.</p>
            <a
              href={`/c/${slug}${enVivo}`}
              target="_blank"
              rel="noopener"
              className="mb-2.5 flex h-11 items-center truncate rounded-control border border-linea bg-niebla px-[13px] text-sm text-noche underline-offset-[3px] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-noche"
            >
              <span className="truncate">{`${window.location.host}/c/${slug}${enVivo}`}</span>
            </a>
            <BotonCopiarLink ruta={enVivo} texto="Copiar el link del torneo en vivo" className="h-12 w-full md:h-10" />
          </Tarjeta>

          <Tarjeta className="flex flex-col gap-3.5 p-4 md:px-5 md:py-[18px]">
            <h3 className="text-[17px] font-semibold">Lo que sigue</h3>
            {creado.jugadoresNuevos > 0 && (
              <Paso
                titulo={<>Cargales el email a {creado.jugadoresNuevos === 1 ? 'el nuevo' : <>los {cuantos(creado.jugadoresNuevos, '', 'nuevos')}</>}</>}
                texto="Les llega su zona y sus rivales, y siguen sus partidos desde la app."
              >
                <BotonLink to="/padron" className="w-full md:w-auto">
                  Ver los jugadores
                </BotonLink>
              </Paso>
            )}
            {sinPuntos ? (
              <Paso titulo={`${creado.categoria} todavía no tiene puntos`} texto="Si llevás su ranking en una planilla, subila igual que el PDF.">
                <Boton onClick={alSubirOtro} className="w-full md:w-auto">
                  Importar la planilla de {creado.categoria}
                </Boton>
              </Paso>
            ) : (
              <Paso titulo="¿Hay otra categoría en juego?" texto="Subí el PDF de sus zonas igual que este.">
                <Boton onClick={alSubirOtro} className="w-full md:w-auto">
                  Importar otro torneo
                </Boton>
              </Paso>
            )}
          </Tarjeta>
        </div>
      </div>

      <PieDeshacer slug={slug} id={importacion.id} alDeshacer={alDeshacer}>
        Deshacer borra {uno ? 'el torneo' : <>los {cuantos(torneos.length, '', 'torneos')}</>}, con sus {cuantos(partidos, 'partido', 'partidos')}
        {nuevos > 0 && <>, y {nuevos === 1 ? 'el jugador nuevo' : <>los {cuantos(nuevos, '', 'jugadores nuevos')}</>}</>}. Si cargás un resultado o
        alguien anota una fecha, {uno ? 'el torneo queda' : 'ese torneo queda'}.
      </PieDeshacer>
    </main>
  );
}
