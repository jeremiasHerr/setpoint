import { useState } from 'react';
import { Confirmacion } from '../../components/Confirmacion';
import { IconoTacho } from '../../components/IconoTacho';
import { ConCifras } from '../../components/Numero';
import { ErrorApi } from '../../lib/api';
import { leerSesion } from '../auth/sesion';
import { useBorrarTorneo } from './useTorneos';

type Props = {
  id: number;
  // "Primavera 26 · Tercera": va en la pregunta del modal.
  nombre: string;
  // Lo que se pierde al borrar, con los números reales (decisión 096). Una por línea.
  consecuencias: string[];
};

function errorDeBorrar(error: Error | null) {
  if (!error) return undefined;
  switch (error instanceof ErrorApi ? error.codigo : null) {
    case 'TORNEO_NO_BORRABLE':
      return 'Alguien pagó o ya hay partidos, así que el torneo ya no se puede borrar. Recargá la página.';
    case 'TORNEO_NO_ENCONTRADO':
      return 'Este torneo ya no existe. Recargá la página.';
    case 'SIN_CONEXION':
      return 'No pudimos conectarnos. Revisá tu conexión y probá de nuevo.';
    default:
      return 'No pudimos borrar el torneo. Probá de nuevo en unos minutos.';
  }
}

// El tachito de la esquina de la tarjeta (decisión 189). Aparece solo si el torneo se puede borrar,
// como el engranaje (decisión 101), y borra después del modal de lo que no se deshace (decisión 096).
export function BotonBorrarTorneo({ id, nombre, consecuencias }: Props) {
  const [abierta, setAbierta] = useState(false);
  const borrar = useBorrarTorneo(leerSesion()?.organizacion.slug ?? '', id);

  return (
    <>
      <button
        type="button"
        onClick={() => setAbierta(true)}
        aria-label={`Borrar ${nombre}`}
        title="Borrar el torneo"
        className="flex size-11 shrink-0 items-center justify-center rounded-control text-pizarra-500 hover:text-noche"
      >
        <IconoTacho className="size-5" />
      </button>
      <Confirmacion
        abierta={abierta}
        titulo={<ConCifras>{`¿Borrar ${nombre}?`}</ConCifras>}
        consecuencias={[...consecuencias, 'No se puede deshacer.'].map((linea, i) => (
          <ConCifras key={i}>{linea}</ConCifras>
        ))}
        accion="Borrar el torneo"
        accionEnCurso="Borrando…"
        enCurso={borrar.isPending}
        error={errorDeBorrar(borrar.error)}
        alCancelar={() => {
          borrar.reset();
          setAbierta(false);
        }}
        alConfirmar={() => borrar.mutate()}
      />
    </>
  );
}
