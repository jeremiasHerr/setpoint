import { useEffect, useState } from 'react';
import { Numero } from '../../components/Numero';
import { PelotaQuePica } from '../../components/PelotaQuePica';
import { Tarjeta } from '../../components/Tarjeta';

export function EstadoProcesando({ archivo, archivos }: { archivo: string; archivos: File[] }) {
  const hayPdf = archivos.some((a) => a.name.toLowerCase().endsWith('.pdf'));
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
      {/* No hay avance real que medir: la pelota dice que sigue leyendo, y el tiempo va abajo. */}
      <PelotaQuePica className="size-16 self-center" />
      <p className="text-sm text-pizarra-500">
        <Numero>{segundos}</Numero> s · suele tardar {hayPdf ? 'alrededor de' : 'menos de'} un minuto. No cierres esta pestaña.
      </p>
    </Tarjeta>
  );
}
