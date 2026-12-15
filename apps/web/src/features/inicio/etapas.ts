// Las seis etapas por las que pasa un torneo y cómo se ve cada una (decisión 193): un color por
// etapa, el mismo en la etiqueta, en el cuadradito de la leyenda y en el anillo de la estación
// actual. Las clases van completas para que Tailwind las encuentre.
export type ClaveEtapa = 'armando' | 'inscripcion' | 'sorteo' | 'zonas' | 'cuadros' | 'terminado';

export const ETAPAS: Record<ClaveEtapa, { texto: string; indice: number; etiqueta: string; cuadrito: string; anillo: string }> = {
  armando: {
    texto: 'a medio armar',
    indice: 0,
    etiqueta: 'border-[1.5px] border-dashed border-amarillo text-noche',
    cuadrito: 'border-[1.5px] border-dashed border-amarillo',
    anillo: 'border-amarillo',
  },
  inscripcion: {
    texto: 'inscripción abierta',
    indice: 1,
    etiqueta: 'bg-lona text-noche-900',
    cuadrito: 'border border-noche bg-lona',
    anillo: 'border-lona',
  },
  sorteo: {
    texto: 'para sortear',
    indice: 2,
    etiqueta: 'bg-amarillo-claro text-noche-900',
    cuadrito: 'bg-amarillo-claro',
    anillo: 'border-amarillo-claro',
  },
  zonas: { texto: 'zonas', indice: 3, etiqueta: 'bg-azul text-white', cuadrito: 'bg-azul', anillo: 'border-azul' },
  cuadros: { texto: 'cuadros', indice: 4, etiqueta: 'bg-noche text-white', cuadrito: 'bg-noche', anillo: 'border-noche' },
  terminado: {
    texto: 'terminado',
    indice: 5,
    etiqueta: 'bg-linea-suave text-pizarra-700',
    cuadrito: 'bg-pizarra-400',
    anillo: 'border-pizarra-400',
  },
};

// Las cinco estaciones de la línea, en orden.
export const ESTACIONES: { etapa: ClaveEtapa; nombre: string }[] = [
  { etapa: 'inscripcion', nombre: 'Inscripción' },
  { etapa: 'sorteo', nombre: 'Sorteo' },
  { etapa: 'zonas', nombre: 'Zonas' },
  { etapa: 'cuadros', nombre: 'Cuadros' },
  { etapa: 'terminado', nombre: 'Cierre' },
];

// El nombre corto de la ronda, contando desde la final, para el rótulo debajo de sus marcas.
export function rondaCorta(ronda: number, rondas: number) {
  return ['final', 'semis', 'cuartos', 'octavos', '16avos'][rondas - ronda] ?? `${ronda}.ª ronda`;
}

// La ronda como título de la miniatura: "Octavos".
export function tituloDeRonda(ronda: number, rondas: number) {
  return ['Final', 'Semifinales', 'Cuartos', 'Octavos', 'Dieciseisavos'][rondas - ronda] ?? `Ronda ${ronda}`;
}
