import type { ResultadoDeshacer } from '@setpoint/shared';
import { useState } from 'react';
import { Boton } from '../../components/Boton';
import { Confirmacion } from '../../components/Confirmacion';
import { Esqueleto } from '../../components/Esqueleto';
import { ConCifras } from '../../components/Numero';
import { ErrorApi } from '../../lib/api';
import { useDeshacerImportacion, useSimulacionDeDeshacer } from './useImportacion';

type Props = {
  slug: string;
  id: number;
  grande?: boolean;
  alDeshacer: (resultado: ResultadoDeshacer) => void;
};

function errorDeDeshacer(error: Error | null) {
  if (!error) return undefined;
  switch (error instanceof ErrorApi ? error.codigo : null) {
    case 'IMPORTACION_NO_APLICADA':
      return 'Esta importación ya se deshizo. Recargá la página.';
    case 'SIN_CONEXION':
      return 'No pudimos conectarnos. Revisá tu conexión y probá de nuevo.';
    default:
      return 'No pudimos deshacer la importación. Probá de nuevo en unos minutos.';
  }
}

const nombreDelTorneo = (t: { nombre: string; categoria: string }) => `${t.nombre} · ${t.categoria}`;
const cuantos = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

// Lo que pasaría al deshacer, dicho con los números reales y sin lo que vale 0 (decisión 171):
// "Se borran: Verano 2026 · Segunda, 31 jugadores y 26 casilleros." y "Queda: Verano 2026 · Tercera,
// porque ya se cerraron las zonas."
function consecuenciasDe(simulacion: ResultadoDeshacer) {
  const seBorra = [
    ...simulacion.torneosBorrados.map(nombreDelTorneo),
    simulacion.jugadoresBorrados > 0 && cuantos(simulacion.jugadoresBorrados, 'jugador', 'jugadores'),
    simulacion.movimientosBorrados > 0 && cuantos(simulacion.movimientosBorrados, 'casillero', 'casilleros'),
  ].filter((parte) => parte !== false);
  const lista = seBorra.length > 1 ? `${seBorra.slice(0, -1).join(', ')} y ${seBorra.at(-1)}` : seBorra.join('');
  const queda = [
    ...simulacion.torneosQueQuedan.map((t) => `${nombreDelTorneo(t)}, porque ${t.motivo}`),
    ...(simulacion.jugadoresQueQuedan > 0
      ? [`${cuantos(simulacion.jugadoresQueQuedan, 'jugador', 'jugadores')} en el padrón, porque ya ${simulacion.jugadoresQueQuedan === 1 ? 'tiene' : 'tienen'} actividad`]
      : []),
  ];
  // Los que la importación pasó de categoría (decisión 213).
  const vuelven =
    simulacion.jugadoresQueVuelven > 0
      ? [`${simulacion.jugadoresQueVuelven === 1 ? 'Un jugador vuelve' : `${simulacion.jugadoresQueVuelven} jugadores vuelven`} a la categoría que tenía${simulacion.jugadoresQueVuelven === 1 ? '' : 'n'}, con sus puntos.`]
      : [];
  return [
    seBorra.length > 0 ? `Se borran: ${lista}.` : 'No se borra nada.',
    ...queda.map((linea) => `Queda: ${linea}.`),
    ...vuelven,
    'Las categorías y los torneos del calendario que creó quedan en tu circuito.',
  ];
}

// Como lo seguro se importa sin que nadie lo mire, la importación entera se puede deshacer
// (decisión 118). Borra datos, así que se confirma con el modal de lo que no se deshace (decisión 096).
export function DeshacerImportacion({ slug, id, grande = false, alDeshacer }: Props) {
  const [abierta, setAbierta] = useState(false);
  const deshacer = useDeshacerImportacion(slug, id);
  // Lo que va a pasar se pide al abrir el aviso. Si no se puede pedir, se dice en general y se deja deshacer.
  const simulacion = useSimulacionDeDeshacer(slug, id, abierta);

  return (
    <>
      <Boton grande={grande} onClick={() => setAbierta(true)}>
        Deshacer la importación
      </Boton>
      <Confirmacion
        abierta={abierta}
        titulo="¿Deshacer la importación?"
        consecuencias={
          simulacion.data
            ? consecuenciasDe(simulacion.data).map((linea, i) => <ConCifras key={i}>{linea}</ConCifras>)
            : simulacion.isError
              ? [
                  'Se borran todos los puntos que cargó esta importación.',
                  'Se borran del padrón los jugadores que dio de alta, salvo los que ya se inscribieron, jugaron o tienen cuenta.',
                  'Se borran los torneos que creó, con sus inscripciones y partidos, si nadie los tocó después. Si ya tienen resultados cargados, fechas, pagos o las zonas cerradas, quedan.',
                  'Las categorías y los torneos del calendario que creó quedan en tu circuito.',
                ]
              : []
        }
        falta={simulacion.isPending}
        accion="Deshacer la importación"
        accionEnCurso="Deshaciendo…"
        enCurso={deshacer.isPending}
        error={errorDeDeshacer(deshacer.error)}
        alCancelar={() => {
          deshacer.reset();
          setAbierta(false);
        }}
        alConfirmar={() =>
          deshacer.mutate(undefined, {
            onSuccess: (resultado) => {
              setAbierta(false);
              alDeshacer(resultado);
            },
          })
        }
      >
        {simulacion.isPending && <Esqueleto forma="bloque" />}
      </Confirmacion>
    </>
  );
}
