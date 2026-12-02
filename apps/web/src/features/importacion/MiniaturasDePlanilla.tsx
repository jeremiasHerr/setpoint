// Dibujos de las dos planillas que acepta la importación, para que la organización reconozca la
// suya a la vista (decisión 185). Son fijos: no leen nada y no se parecen exactamente a ninguna.
// Los colores salen de los tokens, con clases de SVG.

const NOMBRES_RANKING = [40, 32, 46, 28, 38, 34];
const CASILLEROS = [
  [1, 1, 1, 1, 1],
  [1, 0, 1, 1, 1],
  [1, 1, 1, 0, 1],
  [0, 1, 1, 1, 0],
  [1, 1, 0, 1, 1],
  [1, 0, 1, 1, 0],
];
const NOMBRES_ZONAS = [
  [20, 16, 22, 18],
  [18, 22, 15, 20],
  [22, 17, 19, 16],
  [16, 21, 18, 22],
];
const COLUMNAS = [74, 90, 106, 122, 138, 154];
const CELDA = 9;

// La hoja con un renglón por jugador, un casillero por torneo y el total a la derecha.
export function MiniaturaRanking() {
  return (
    <svg viewBox="0 0 184 112" aria-hidden="true" className="block h-auto w-full">
      <rect x="0.5" y="0.5" width="183" height="111" rx="6" className="fill-papel stroke-linea" />
      <rect x="1" y="1" width="182" height="17" rx="5" className="fill-niebla" />
      <rect x="154" y="18.5" width="29" height="92.5" className="fill-lona-fondo" />
      <rect x="154" y="1" width="29" height="17" className="fill-lona-fondo" />
      <path d="M1 18.5h182" className="stroke-linea" />
      {COLUMNAS.map((x) => (
        <path key={x} d={`M${x} 1v110`} className="stroke-linea-suave" />
      ))}
      <rect x="8" y="8" width="26" height="3.5" rx="1.75" className="fill-pizarra-400" />
      {[0, 1, 2, 3, 4].map((c) => (
        <rect key={c} x={78 + c * 16} y="8" width="8" height="3.5" rx="1.75" className="fill-pizarra-400" />
      ))}
      <rect x="162" y="8" width="13" height="3.5" rx="1.75" className="fill-noche" />
      {NOMBRES_RANKING.map((ancho, r) => {
        const y = 18.5 + r * 15.4;
        const cy = y + 6.2;
        return (
          <g key={r}>
            {r > 0 && <path d={`M1 ${y}h182`} className="stroke-linea-suave" />}
            <rect x="8" y={cy} width={ancho} height="3.5" rx="1.75" className="fill-pizarra-400" />
            {CASILLEROS[r].map(
              (hay, c) =>
                hay === 1 && (
                  <rect key={c} x={79 + c * 16} y={cy} width="6" height="3.5" rx="1.75" className="fill-pizarra-400" />
                ),
            )}
            <rect x="163" y={cy} width="11" height="3.5" rx="1.75" className="fill-noche" />
          </g>
        );
      })}
    </svg>
  );
}

// Cuatro cruces de zona: los nombres a la izquierda y la diagonal, donde nadie juega con sí mismo.
export function MiniaturaZonas() {
  const cruces = [9, 60].flatMap((y0) => [20, 100].map((x0) => ({ x0, y0 })));
  return (
    <svg viewBox="0 0 184 112" aria-hidden="true" className="block h-auto w-full">
      <rect x="0.5" y="0.5" width="183" height="111" rx="6" className="fill-papel stroke-linea" />
      {cruces.map(({ x0, y0 }, z) => {
        const mx = x0 + 26;
        const my = y0 + 8;
        return (
          <g key={z}>
            <rect x={x0} y={y0} width="20" height="3.5" rx="1.75" className="fill-pizarra-400" />
            <rect x={mx} y={my} width={CELDA * 4} height={CELDA * 4} className="fill-none stroke-linea" />
            {[1, 2, 3].map((i) => (
              <path
                key={i}
                d={`M${mx + i * CELDA} ${my}v${CELDA * 4}M${mx} ${my + i * CELDA}h${CELDA * 4}`}
                className="stroke-linea"
              />
            ))}
            {NOMBRES_ZONAS[z].map((ancho, i) => (
              <g key={i}>
                <rect x={mx + i * CELDA} y={my + i * CELDA} width={CELDA} height={CELDA} className="fill-noche" />
                <rect x={x0} y={my + i * CELDA + 2.75} width={ancho} height="3.5" rx="1.75" className="fill-pizarra-400" />
              </g>
            ))}
          </g>
        );
      })}
    </svg>
  );
}
