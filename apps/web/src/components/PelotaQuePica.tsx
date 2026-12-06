import { useId } from 'react';

// La pelota que pica en las esperas largas (decisión 199): la lectura de una planilla con IA y la
// confirmación del pago. Es solo el dibujo; quien la usa dice qué está esperando.
type Props = {
  // Dónde va: sobre papel, niebla o blanco (claro) o sobre una superficie noche. La pelota es lima en
  // los dos; lo que cambia es el piso, la sombra y la onda, y sobre claro la pelota lleva un borde
  // noche, porque el lima sobre blanco casi no se ve (1,2:1).
  sobre?: 'claro' | 'noche';
  // El tamaño y el aire, en clases de Tailwind.
  className?: string;
};

const COLORES = {
  claro: { piso: 'stroke-noche/30', onda: 'stroke-noche', sombra: 'fill-noche/35', pelota: 'fill-pelota stroke-noche', costura: 'stroke-noche-900' },
  noche: { piso: 'stroke-borde-noche', onda: 'stroke-pelota', sombra: 'fill-noche-900', pelota: 'fill-pelota', costura: 'stroke-noche-900' },
} as const;

export function PelotaQuePica({ sobre = 'claro', className = '' }: Props) {
  const recorte = useId();
  const c = COLORES[sobre];

  return (
    <svg aria-hidden viewBox="0 0 120 120" fill="none" className={`overflow-visible ${className}`}>
      <defs>
        <clipPath id={recorte}>
          <circle cx="60" cy="84" r="18" />
        </clipPath>
      </defs>
      <line x1="26" y1="102" x2="94" y2="102" strokeWidth="2.2" strokeLinecap="round" className={c.piso} />
      <ellipse cx="60" cy="102" rx="14" ry="2.8" strokeWidth="1.6" className={`carga-onda ${c.onda}`} />
      <ellipse cx="60" cy="102" rx="17" ry="3.2" className={`carga-sombra ${c.sombra}`} />
      <g className="carga-pelota">
        <g className="carga-aplasta">
          <circle cx="60" cy="84" r="18" strokeWidth={sobre === 'claro' ? 1.6 : 0} className={c.pelota} />
          <g clipPath={`url(#${recorte})`}>
            <g className="carga-gira">
              <path d="M 43 68 C 52 75 52 93 43 100" strokeWidth="2.3" strokeLinecap="round" className={c.costura} />
              <path d="M 77 68 C 68 75 68 93 77 100" strokeWidth="2.3" strokeLinecap="round" className={c.costura} />
            </g>
          </g>
        </g>
      </g>
    </svg>
  );
}
