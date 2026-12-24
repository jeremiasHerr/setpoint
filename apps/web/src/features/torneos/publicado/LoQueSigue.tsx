import { MINIMO_POR_ZONA, letrasDeZonas, type Convocatoria } from '@setpoint/shared';
import type { ReactNode } from 'react';
import { Etiqueta } from '../../../components/Etiqueta';
import { ConCifras, Numero } from '../../../components/Numero';
import { diaConSemanaCorto } from '../texto';

// Los cuatro pasos que vienen después de publicar (decisión 210): qué hace la organización y cuándo.
// Las fechas son las del torneo; sin fecha, el paso queda sin día.

function plazo(dias: number) {
  if (dias % 7 === 0) return dias === 7 ? '1 semana' : `${dias / 7} semanas`;
  return dias === 1 ? '1 día' : `${dias} días`;
}

function Paso({
  dibujo,
  titulo,
  children,
  actual = false,
}: {
  dibujo: ReactNode;
  titulo: ReactNode;
  children: ReactNode;
  actual?: boolean;
}) {
  return (
    <li
      className={`flex flex-col gap-3 rounded-tarjeta bg-papel p-4 ${actual ? 'border-2 border-noche' : 'border border-linea m-px'}`}
    >
      <div
        aria-hidden="true"
        className="hidden h-[84px] items-center justify-center gap-2.5 rounded-control bg-niebla sm:flex"
      >
        {dibujo}
      </div>
      <div className="flex items-center justify-between gap-2 text-base font-semibold">
        {titulo}
      </div>
      <p className="text-sm leading-[1.45] text-pizarra-450">{children}</p>
    </li>
  );
}

function Fecha({ dia }: { dia: string | null }) {
  return dia ? (
    <>
      <ConCifras className="font-medium">{diaConSemanaCorto(dia)}</ConCifras>
      <span className="font-normal text-pizarra-450"> · </span>
    </>
  ) : null;
}

export function LoQueSigue({ convocatoria }: { convocatoria: Convocatoria }) {
  const {
    precio,
    cierreInscripcion,
    fechaInicio,
    cantidadGrupos,
    jugadoresPorGrupo,
    plazoGruposDias,
    tieneListaEspera,
  } = convocatoria;
  const pago = precio > 0;
  const varias = convocatoria.torneos.length > 1;
  const minimo = cantidadGrupos * MINIMO_POR_ZONA;
  const zonas = letrasDeZonas(Math.min(cantidadGrupos, 4));

  return (
    <section aria-labelledby="lo-que-sigue" className="flex flex-col gap-3.5">
      <h2 id="lo-que-sigue" className="text-[15px] font-semibold">
        Lo que sigue
      </h2>
      <ol className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <Paso
          actual
          titulo={
            <>
              <span>{pago ? 'Se anotan y pagan' : 'Se anotan'}</span>
              <Etiqueta>ahora</Etiqueta>
            </>
          }
          dibujo={
            <>
              <div className="flex gap-[3px]">
                <span className="h-[34px] w-[9px] rounded-[2px] bg-noche" />
                <span className="h-[34px] w-[9px] rounded-[2px] bg-noche" />
                <span className="h-[34px] w-[9px] rounded-[2px] bg-azul" />
                <span className="h-[34px] w-[9px] rounded-[2px] outline-[1.5px] outline-offset-[-1.5px] outline-dotted outline-pizarra-500" />
              </div>
              <div className="flex gap-[3px]">
                {[0, 1, 2, 3].map((i) => (
                  <span
                    key={i}
                    className="h-[34px] w-[9px] rounded-[2px] outline-[1.5px] outline-offset-[-1.5px] outline-dotted outline-pizarra-500"
                  />
                ))}
              </div>
            </>
          }
        >
          {pago
            ? 'Cada pago llena una marca en Inscripciones.'
            : 'Cada inscripto llena una marca en Inscripciones.'}
          {tieneListaEspera && ' Con el cupo lleno, los demás van a la lista de espera.'}
        </Paso>

        <Paso
          titulo={
            <span>
              <Fecha dia={cierreInscripcion} />
              {cierreInscripcion ? 'cerrás la inscripción' : 'Cerrás la inscripción'}
            </span>
          }
          dibujo={
            <div className="w-[62px] overflow-hidden rounded-control border-[1.8px] border-noche bg-papel">
              <div className="h-3.5 bg-noche" />
              <div className="flex h-[38px] items-center justify-center font-mono text-xl font-medium">
                {cierreInscripcion ? Number(cierreInscripcion.slice(8)) : '–'}
              </div>
            </div>
          }
        >
          {cierreInscripcion
            ? 'No se cierra sola: la fecha es un aviso para los jugadores.'
            : 'Se cierra cuando decidas.'}{' '}
          Hacen falta <Numero>{minimo}</Numero> {pago ? 'pagos' : 'inscriptos'}
          {varias ? ' en cada categoría' : ''} para las zonas.
        </Paso>

        <Paso
          titulo={<span>Sorteás las zonas</span>}
          dibujo={zonas.map((letra) => (
            <div key={letra} className="flex flex-col items-center gap-[3px]">
              <span className="h-2 w-[22px] rounded-[2px] bg-noche" />
              <span className="h-2 w-[22px] rounded-[2px] bg-pizarra-700" />
              <span className="h-2 w-[22px] rounded-[2px] bg-borde-campo" />
              <span className="h-2 w-[22px] rounded-[2px] bg-linea" />
              <span className="mt-0.5 text-[11px] text-pizarra-500">{letra}</span>
            </div>
          ))}
        >
          {cantidadGrupos === 1 ? (
            'Una zona'
          ) : (
            <>
              <Numero>{cantidadGrupos}</Numero> zonas
            </>
          )}{' '}
          de <Numero>{jugadoresPorGrupo}</Numero>, con la inscripción cerrada. Lo hacés desde Zonas.
        </Paso>

        <Paso
          titulo={
            <span>
              <Fecha dia={fechaInicio} />
              {fechaInicio ? 'arrancan las zonas' : 'Arrancan las zonas'}
            </span>
          }
          dibujo={
            <svg
              width="112"
              height="58"
              viewBox="0 0 112 58"
              fill="none"
              className="stroke-noche"
              strokeWidth="1.8"
              strokeLinecap="round"
            >
              <rect x="2" y="2" width="108" height="54" rx="2" />
              <path d="M2 9h108M2 49h108M56 2v54M26 9v40M86 9v40M26 29h60" />
            </svg>
          }
        >
          Tienen <ConPlazo dias={plazoGruposDias} /> para jugarlas. Cada uno ve sus partidos en la
          app.
        </Paso>
      </ol>
    </section>
  );
}

function ConPlazo({ dias }: { dias: number }) {
  const [numero, ...resto] = plazo(dias).split(' ');
  return (
    <>
      <Numero>{numero}</Numero> {resto.join(' ')}
    </>
  );
}
