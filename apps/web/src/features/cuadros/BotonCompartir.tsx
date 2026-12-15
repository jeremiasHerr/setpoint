import { useEffect, useState } from 'react';
import { Boton } from '../../components/Boton';
import { IconoCompartir, IconoTilde } from '../../components/Iconos';

// Comparte el enlace de la página: en el celular abre el menú del sistema (WhatsApp, entre otros);
// donde no lo hay, copia el enlace. Es solo el ícono (decisión 219).
export function BotonCompartir({ titulo }: { titulo: string }) {
  const [copiado, setCopiado] = useState(false);

  useEffect(() => {
    if (!copiado) return;
    const espera = setTimeout(() => setCopiado(false), 2000);
    return () => clearTimeout(espera);
  }, [copiado]);

  async function compartir() {
    const url = window.location.href;
    if (navigator.share) {
      // Si la persona cierra el menú sin elegir, el navegador rechaza la promesa: no es un error.
      await navigator.share({ title: titulo, url }).catch(() => {});
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopiado(true);
    } catch {
      // Sin permiso para el portapapeles no hay nada más que hacer: el enlace sigue en la barra.
    }
  }

  return (
    <Boton onClick={compartir} soloIcono={copiado ? 'Enlace copiado' : 'Compartir'} nombreALaVista={copiado} aria-label="Compartir">
      {copiado ? <IconoTilde /> : <IconoCompartir />}
      <span aria-live="polite" className="sr-only">
        {copiado ? 'Enlace copiado' : ''}
      </span>
    </Boton>
  );
}
