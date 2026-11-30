import type { ReactNode } from 'react';

// Una opción de las que se eligen de a una al revisar quién es un jugador: en la revisión del ranking y en la
// del torneo importado (decisión 170). Es una tarjeta con un círculo que se tilda.
type Props = { elegida: boolean; onClick: () => void; titulo: string; detalle: ReactNode };

export function OpcionDeJugador({ elegida, onClick, titulo, detalle }: Props) {
  return (
    <button
      type="button"
      aria-pressed={elegida}
      onClick={onClick}
      className={`flex min-w-[220px] flex-1 items-center justify-between gap-3 rounded-xl bg-papel px-[15px] py-[13px] text-left ${
        elegida ? 'border-2 border-noche' : 'border border-linea hover:bg-niebla'
      }`}
    >
      <span className="flex flex-col gap-[3px]">
        <span className={`text-[15px] ${elegida ? 'font-semibold' : 'font-medium'}`}>{titulo}</span>
        <span className="text-[13px] text-pizarra-500">{detalle}</span>
      </span>
      {elegida ? (
        <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-noche">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="size-3 text-lona" aria-hidden="true">
            <path d="M5 12.5l4.5 4.5L19 7.5" />
          </svg>
        </span>
      ) : (
        <span className="size-5 shrink-0 rounded-full border border-borde-campo" aria-hidden="true" />
      )}
    </button>
  );
}
