import { useMutation } from '@tanstack/react-query';
import { useSesionInvalida } from '../features/auth/useSesionInvalida';
import { bajarArchivo } from '../lib/api';
import { Boton } from './Boton';
import { IconoBajar } from './Iconos';

type Props = {
  // La ruta de la API que devuelve el .xlsx.
  ruta: string;
  // Cómo se llama el archivo, sin la extensión.
  nombre: string;
  className?: string;
};

// Baja en un .xlsx lo que muestra la pantalla (decisión 225). El error va en el mismo botón: se arregla
// tocándolo de nuevo.
export function BotonBajarExcel({ ruta, nombre, className }: Props) {
  const bajar = useMutation({ mutationFn: () => bajarArchivo(ruta, `${nombre}.xlsx`) });
  useSesionInvalida(bajar.error);

  return (
    <Boton onClick={() => bajar.mutate()} disabled={bajar.isPending} className={className}>
      <IconoBajar className="size-[18px]" />
      <span aria-live="polite">{bajar.isPending ? 'Bajando…' : bajar.isError ? 'No se pudo. Probar de nuevo' : 'Bajar en Excel'}</span>
    </Boton>
  );
}
