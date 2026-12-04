import { useState } from 'react';
import { Numero } from '../../components/Numero';
import { CabeceraDeLaLinea, FilaDeTorneo } from './FilaDeTorneo';
import { PieDeBorradores } from './PieDeBorradores';
import type { TorneosDeInicio } from './tiposDeInicio';

// Cuántos terminados se ven antes de desplegar el resto.
const TERMINADOS_VISIBLES = 4;

// La línea de etapas (decisión 193): una fila por torneo publicado, con las cinco estaciones por
// las que pasa, y al pie los borradores. Reemplaza a las cuatro columnas de la decisión 094: el
// lugar de cada torneo se ve en su fila, y no se salta de una columna a otra al avanzar.
export function LineaDeEtapas({ torneos }: { torneos: TorneosDeInicio }) {
  const [todosLosTerminados, setTodosLosTerminados] = useState(false);
  const terminados = torneos.filas.filter((f) => f.etapa === 'terminado');
  const ocultos = todosLosTerminados ? 0 : Math.max(0, terminados.length - TERMINADOS_VISIBLES);
  const filas = ocultos > 0 ? torneos.filas.slice(0, torneos.filas.length - ocultos) : torneos.filas;

  return (
    <section aria-label="Torneos" className="border-b border-linea lg:overflow-hidden lg:rounded-tarjeta lg:border">
      <CabeceraDeLaLinea />
      {filas.map((fila) => (
        <FilaDeTorneo key={fila.id} fila={fila} nombreCuadroConsuelo={torneos.nombreCuadroConsuelo} />
      ))}
      {ocultos > 0 && (
        <div className="border-t border-linea py-1.5 lg:px-6">
          <button type="button" onClick={() => setTodosLosTerminados(true)} className="min-h-11 text-[15px] font-medium underline underline-offset-4 hover:text-pizarra-500">
            Ver los <Numero>{ocultos}</Numero> anteriores
          </button>
        </div>
      )}
      <PieDeBorradores borradores={torneos.borradores} />
    </section>
  );
}
