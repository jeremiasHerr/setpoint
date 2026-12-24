import { rutaDelTorneo } from '@setpoint/shared';
import { useEffect, useState } from 'react';
import { Boton, type Variante } from '../../components/Boton';
import { IconoLink, IconoTilde } from '../../components/Iconos';
import { leerSesion } from '../auth/sesion';

// Copia un link público de la organización para compartir en el grupo: el del torneo (F12), el
// del ranking (F09) o el del torneo en vivo (F10). El del torneo lleva su nombre (decisión 140);
// los demás pasan la ruta que va después de /c/:slug, y delCircuito es su página, /:slug (decisión 226). Sin className, tiene el tamaño chico de las
// tarjetas del inicio. Con soloIcono es el dibujo, sin el texto, que queda de nombre (decisión 219): donde
// se sabe de qué link se habla.
type Props = {
  variante?: Variante;
  texto?: string;
  soloIcono?: boolean;
  className?: string;
} & (
  | { ruta: string; torneo?: never; delCircuito?: never }
  | { torneo: { id: number; slugPublico: string | null }; ruta?: never; delCircuito?: never }
  | { delCircuito: true; ruta?: never; torneo?: never }
);

export function BotonCopiarLink({
  ruta,
  torneo,
  delCircuito,
  variante,
  texto = 'Copiar link',
  soloIcono = false,
  className = soloIcono ? '' : 'h-[38px] self-start px-3.5 text-sm',
}: Props) {
  const [copiado, setCopiado] = useState(false);

  useEffect(() => {
    if (!copiado) return;
    const espera = setTimeout(() => setCopiado(false), 2000);
    return () => clearTimeout(espera);
  }, [copiado]);

  async function copiar() {
    const slug = leerSesion()?.organizacion.slug;
    if (!slug) return;
    const camino = delCircuito ? `/${slug}` : torneo ? rutaDelTorneo(slug, torneo) : `/c/${slug}${ruta}`;
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${camino}`);
      setCopiado(true);
    } catch {
      // Sin permiso para el portapapeles no hay nada que hacer desde acá.
    }
  }

  const Icono = copiado ? IconoTilde : IconoLink;

  if (soloIcono) {
    return (
      <Boton onClick={copiar} variante={variante} className={className} soloIcono={copiado ? 'Copiado' : texto} nombreALaVista={copiado} aria-label={texto}>
        <Icono />
        <span aria-live="polite" className="sr-only">
          {copiado ? 'Copiado' : ''}
        </span>
      </Boton>
    );
  }

  return (
    <Boton onClick={copiar} variante={variante} className={className}>
      <Icono className="size-[18px]" />
      <span aria-live="polite">{copiado ? 'Copiado' : texto}</span>
    </Boton>
  );
}
