import { useEffect, useState } from 'react';
import { BarraProgreso } from '../../components/BarraProgreso';
import { Numero } from '../../components/Numero';
import { Tarjeta } from '../../components/Tarjeta';

// Lo que suele tardar una planilla de un circuito como POLENTA; un PDF lleva más. Si hay que reintentar, más.
const SEGUNDOS_CON_EXCEL = 30;
const SEGUNDOS_CON_PDF = 60;

export function EstadoProcesando({ archivo, archivos }: { archivo: string; archivos: File[] }) {
  const hayPdf = archivos.some((a) => a.name.toLowerCase().endsWith('.pdf'));
  const segundosEstimados = hayPdf ? SEGUNDOS_CON_PDF : SEGUNDOS_CON_EXCEL;
  const [segundos, setSegundos] = useState(0);

  useEffect(() => {
    const intervalo = setInterval(() => setSegundos((s) => s + 1), 1000);
    return () => clearInterval(intervalo);
  }, []);

  return (
    <Tarjeta className="flex max-w-[560px] flex-col gap-4 p-[22px]" aria-live="polite">
      <div className="flex flex-col gap-1.5">
        <h2 className="text-[17px] font-semibold">Leyendo {archivo}</h2>
        <p className="text-[15px] leading-normal text-pizarra-500">
          La IA lee cada fila del ranking o cada resultado de las zonas, y después se controla cada número contra el
          archivo, para que no entre ninguno que no esté.
        </p>
      </div>
      {/* No hay avance real que medir: la barra marca el tiempo y se queda cerca del final. */}
      <BarraProgreso valor={Math.min(segundos, segundosEstimados * 0.95)} total={segundosEstimados} rotulo="Tiempo de lectura" />
      <p className="text-sm text-pizarra-500">
        <Numero>{segundos}</Numero> s · suele tardar {hayPdf ? 'alrededor de' : 'menos de'} un minuto. No cierres esta pestaña.
      </p>
    </Tarjeta>
  );
}
