import type { ReactNode } from 'react';

// Cómo copiar los mensajes en WhatsApp, en cuatro pasos con ícono, y qué hace Setpoint con ellos
// (decisión 194). Va adentro de la tarjeta noche de Resultados desde los mensajes.

const trazo = {
  width: 24,
  height: 24,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
};

const PASOS: { texto: string; icono: ReactNode }[] = [
  {
    texto: 'Mantené apretado un mensaje',
    icono: (
      <svg {...trazo}>
        <path d="M9 11V5.5a1.5 1.5 0 0 1 3 0V11" />
        <path d="M12 10.5V9a1.5 1.5 0 0 1 3 0v2" />
        <path d="M15 10.5a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-1a6 6 0 0 1-4.7-2.3L4 15.5a1.5 1.5 0 0 1 2.3-1.9L9 16" />
      </svg>
    ),
  },
  {
    texto: 'Elegí los demás',
    icono: (
      <svg {...trazo}>
        <path d="M3 7l3 3 5-6" />
        <path d="M3 17l3 3 5-6" />
        <path d="M14 7h7M14 17h7" />
      </svg>
    ),
  },
  {
    texto: 'Tocá Copiar',
    icono: (
      <svg {...trazo}>
        <rect x="9" y="9" width="12" height="12" rx="2" />
        <path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1" />
      </svg>
    ),
  },
  {
    texto: 'Pegalos abajo',
    icono: (
      <svg {...trazo}>
        <rect x="5" y="4" width="14" height="17" rx="2" />
        <path d="M9 4V3h6v1" />
        <path d="M12 9v7M9 13l3 3 3-3" />
      </svg>
    ),
  },
];

export function PasosParaCopiar() {
  return (
    <div className="flex flex-col gap-6">
      <ol aria-label="Cómo copiar los mensajes en WhatsApp" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {PASOS.map(({ texto, icono }, i) => (
          <li key={texto} className="flex flex-col gap-3 rounded-[14px] border border-borde-noche bg-noche-2 px-4 py-[18px]">
            <span className="flex size-11 items-center justify-center rounded-[12px] bg-lona text-noche-900">{icono}</span>
            <span className="flex flex-col gap-0.5">
              <span className="font-mono text-xs text-pizarra-400 tabular-nums">{i + 1}</span>
              <span className="text-base font-semibold text-white">{texto}</span>
            </span>
          </li>
        ))}
      </ol>
      <ul className="flex flex-wrap gap-x-7 gap-y-2.5 border-t border-borde-noche pt-[18px] text-[15px] text-white">
        <li className="flex items-center gap-2.5">
          <span className="flex size-6 items-center justify-center rounded-full bg-lona text-noche-900">
            <svg {...trazo} width={14} height={14} strokeWidth={3}>
              <path d="M5 12l5 5 9-10" />
            </svg>
          </span>
          Los que coinciden con un partido se cargan solos
        </li>
        <li className="flex items-center gap-2.5">
          <span aria-hidden="true" className="flex size-6 items-center justify-center rounded-full border-[1.5px] border-pizarra-400 text-[13px] font-semibold">
            ?
          </span>
          Los dudosos los decidís vos
        </li>
      </ul>
    </div>
  );
}
