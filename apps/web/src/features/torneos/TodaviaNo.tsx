import type { ReactNode } from 'react';
import { BotonLink } from '../../components/Boton';
import { pasoQueFalta } from './pasoQueFalta';
import { useNavegacionDelTorneo } from './useNavegacionDelTorneo';

type Props = {
  slug: string;
  torneoId: number;
  titulo: string;
  // Para qué es la pantalla y qué falta para usarla.
  children: ReactNode;
};

// Una pantalla del torneo a la que se llegó antes de tiempo, por un link guardado o desde el historial:
// dice qué falta y lleva a hacerlo, sin los controles apagados de lo que todavía no se puede usar.
export function TodaviaNo({ slug, torneoId, titulo, children }: Props) {
  const { data } = useNavegacionDelTorneo(slug, torneoId);
  const paso = data ? pasoQueFalta(data) : null;
  return (
    <main className="flex flex-col items-start gap-5 px-4 pt-[26px] pb-7 md:px-7">
      <div className="flex flex-col gap-[7px]">
        <h1 className="text-[28px] font-display font-semibold tracking-[-0.02em]">{titulo}</h1>
        <p className="max-w-[62ch] text-[15px] text-pizarra-500">{children}</p>
      </div>
      {paso && (
        <BotonLink to={paso.ruta} variante="organizador" grande className="font-semibold">
          {paso.texto}
        </BotonLink>
      )}
    </main>
  );
}
