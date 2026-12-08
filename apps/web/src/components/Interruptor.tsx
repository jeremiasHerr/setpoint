import type { ButtonHTMLAttributes } from 'react';

type Props = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onChange'> & {
  encendido: boolean;
  alCambiar: (encendido: boolean) => void;
};

// Prendido, lona (lima) con la bolita noche; apagado, pizarra con la bolita blanca (design.md §6).
// Los dos estados se distinguen de un vistazo por la bolita, que contrasta en los dos (decisión 173).
export function Interruptor({ encendido, alCambiar, className = '', ...props }: Props) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={encendido}
      onClick={() => alCambiar(!encendido)}
      className={`flex h-6 w-10 shrink-0 items-center rounded-full p-[3px] transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
        encendido ? 'justify-end bg-lona' : 'justify-start bg-pizarra-400'
      } ${className}`}
      {...props}
    >
      <span className={`size-[18px] rounded-full ${encendido ? 'bg-noche' : 'bg-papel'}`} />
    </button>
  );
}
