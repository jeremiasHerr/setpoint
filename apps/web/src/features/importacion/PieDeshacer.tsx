import type { ResultadoDeshacer } from '@setpoint/shared';
import type { ReactNode } from 'react';
import { DeshacerImportacion } from './DeshacerImportacion';

type Props = {
  slug: string;
  id: number;
  alDeshacer: (resultado: ResultadoDeshacer) => void;
  // Qué borra deshacer, con los números de esta importación.
  children: ReactNode;
};

// Deshacer, al final del final de una importación y a todo el ancho (decisiones 208 y 209): queda a mano
// sin competir con lo que sigue.
export function PieDeshacer({ slug, id, alDeshacer, children }: Props) {
  return (
    <div className="flex flex-col items-start gap-3 rounded-tarjeta border border-linea bg-niebla p-4 md:flex-row md:items-center md:justify-between md:gap-6 md:px-5">
      <div className="flex flex-col gap-0.5">
        <b className="font-semibold">¿Algo no quedó bien?</b>
        <p className="text-sm leading-normal text-pizarra-500">{children}</p>
      </div>
      <div className="shrink-0">
        <DeshacerImportacion slug={slug} id={id} alDeshacer={alDeshacer} />
      </div>
    </div>
  );
}
