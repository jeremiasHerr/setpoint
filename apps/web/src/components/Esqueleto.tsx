import { useEffect, useId, useState } from 'react';

// Lo que se ve mientras una pantalla espera a la API: una pelota que pica (decisión 197, que
// reemplaza las barras de la 093). Aparece recién a los 200 ms: si la respuesta llega antes, no se
// ve nada, y al recargar ya no parpadea un «Cargando…».
const ESPERA_MS = 200;

type Props = {
  // pagina: una pantalla entera del organizador. lista: las páginas públicas y del jugador.
  // bloque: algo que carga adentro de una pantalla que ya se ve, más chica y con menos aire.
  forma?: 'pagina' | 'lista' | 'bloque';
  // Dónde va: sobre papel, niebla o blanco (claro) o sobre una superficie noche. La pelota es lima en
  // los dos; lo que cambia es el piso, la sombra y la onda, y sobre claro la pelota lleva un borde
  // noche, porque el lima sobre blanco casi no se ve (1,2:1).
  sobre?: 'claro' | 'noche';
};

const TAMANO = {
  pagina: 'size-20 my-16',
  lista: 'size-20 my-12',
  bloque: 'size-12 my-3',
} as const;

const COLORES = {
  claro: { piso: 'stroke-noche/30', onda: 'stroke-noche', sombra: 'fill-noche/35', pelota: 'fill-pelota stroke-noche', costura: 'stroke-noche-900' },
  noche: { piso: 'stroke-borde-noche', onda: 'stroke-pelota', sombra: 'fill-noche-900', pelota: 'fill-pelota', costura: 'stroke-noche-900' },
} as const;

export function Esqueleto({ forma = 'pagina', sobre = 'claro' }: Props) {
  const [visible, setVisible] = useState(false);
  const recorte = useId();
  const c = COLORES[sobre];

  useEffect(() => {
    const espera = setTimeout(() => setVisible(true), ESPERA_MS);
    return () => clearTimeout(espera);
  }, []);

  // Mientras espera ya ocupa su lugar, invisible: al aparecer no empuja nada.
  return (
    <div role="status" className={`flex w-full self-stretch justify-center ${visible ? '' : 'invisible'}`}>
      <span className="sr-only">Cargando…</span>
      <svg aria-hidden viewBox="0 0 120 120" fill="none" className={`overflow-visible ${TAMANO[forma]}`}>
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
    </div>
  );
}
