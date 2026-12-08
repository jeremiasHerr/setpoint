import { useState } from 'react';
import {
  entranPorElPuestoSiguiente,
  hacenFaltaMejoresDelPuestoSiguiente,
  JUGADORES_POR_GRUPO_MAXIMO,
  JUGADORES_POR_GRUPO_MINIMO,
  MINIMO_POR_ZONA,
  puestoSiguiente,
} from '@setpoint/shared';
import { Campo } from '../../components/Campo';
import { IconoInfo } from '../../components/IconoInfo';
import { Interruptor } from '../../components/Interruptor';
import { Numero } from '../../components/Numero';
import { Tarjeta } from '../../components/Tarjeta';
import { MensajeError } from '../../components/Aviso';
import { aEntero } from './texto';
import type { ErroresConvocatoria } from './useConvocatoria';

// Los mismos topes que convocatoriaSchema.
const MAXIMO_GRUPOS = 32;

type Props = {
  cantidadGrupos: number;
  jugadoresPorGrupo: number;
  clasificanPorGrupo: number;
  tieneComplementaria: boolean;
  completarCampeonato: boolean;
  // Cómo llama el circuito a su cuadro consuelo.
  nombreConsuelo: string;
  // Con la inscripción cerrada, las zonas ya se usaron: se muestran en una línea. Con los cuadros
  // armados, tampoco cambian los interruptores (decisión 215).
  zonasFijas?: boolean;
  cuadrosFijos?: boolean;
  errores: ErroresConvocatoria;
  alCambiarGrupos: (cantidadGrupos: number) => void;
  alCambiarJugadoresPorGrupo: (jugadoresPorGrupo: number) => void;
  alCambiarClasificados: (clasificanPorGrupo: number) => void;
  alCambiarComplementaria: (tieneComplementaria: boolean) => void;
  alCambiarCompletar: (completarCampeonato: boolean) => void;
};

export function SeccionFormato({
  cantidadGrupos,
  jugadoresPorGrupo,
  clasificanPorGrupo,
  tieneComplementaria,
  completarCampeonato,
  nombreConsuelo,
  zonasFijas = false,
  cuadrosFijos = false,
  errores,
  alCambiarGrupos,
  alCambiarJugadoresPorGrupo,
  alCambiarClasificados,
  alCambiarComplementaria,
  alCambiarCompletar,
}: Props) {
  const [conAyuda, setConAyuda] = useState(false);
  // Solo se ofrece cuando los clasificados no llenan el cuadro y hay un puesto siguiente (decisión 164).
  const hayQueCompletar = hacenFaltaMejoresDelPuestoSiguiente(cantidadGrupos, clasificanPorGrupo, jugadoresPorGrupo);
  // Quien clasifica tiene que dejar al menos a uno en la zona: el tope baja con el tamaño.
  const maximoClasificados = Math.max(1, jugadoresPorGrupo - 1);
  const { plural: puesto, singular: puestoEnSingular } = puestoSiguiente(clasificanPorGrupo);
  const clasificados = cantidadGrupos * clasificanPorGrupo;
  const entran = entranPorElPuestoSiguiente(clasificados, cantidadGrupos);
  const quedaDe = clasificados + entran;
  const faltan = 2 ** Math.ceil(Math.log2(quedaDe || 1)) - quedaDe;

  return (
    <Tarjeta className="flex flex-col gap-4 p-5">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-[17px] font-semibold">Formato</h2>
        <span className="text-[13px] text-pizarra-500">de acá sale la cuenta de partidos</span>
      </div>

      {zonasFijas ? (
        <p className="text-sm text-pizarra-500">
          <Numero>{cantidadGrupos}</Numero> {cantidadGrupos === 1 ? 'zona' : 'zonas'} de <Numero>{jugadoresPorGrupo}</Numero>, y
          pasan <Numero>{clasificanPorGrupo}</Numero> por zona a Campeonato.{' '}
          {cuadrosFijos
            ? 'Los cuadros ya están armados: no cambia nada más.'
            : 'Hasta que cierres las zonas podés cambiar cómo se arman los cuadros.'}
        </p>
      ) : (
      <>
      <div className="grid gap-3.5 sm:grid-cols-3">
        <div className="flex flex-col gap-2">
          <Campo
            id="torneo-grupos"
            rotulo="Grupos"
            numerico
            inputMode="numeric"
            sufijo="zonas"
            value={cantidadGrupos || ''}
            onChange={(e) => alCambiarGrupos(aEntero(e.target.value, MAXIMO_GRUPOS))}
            aria-invalid={errores.cantidadGrupos ? true : undefined}
            aria-describedby={errores.cantidadGrupos ? 'torneo-grupos-error' : undefined}
            ayuda={`Cuántas zonas se arman. En cada una juegan ${jugadoresPorGrupo}, todos contra todos, y de ahí salen los que pasan a los cuadros.`}
          />
          <MensajeError id="torneo-grupos-error">{errores.cantidadGrupos}</MensajeError>
        </div>
        <div className="flex flex-col gap-2">
          <Campo
            id="torneo-jugadores-por-grupo"
            rotulo="Jugadores por grupo"
            numerico
            inputMode="numeric"
            sufijo="todos contra todos"
            value={jugadoresPorGrupo || ''}
            onChange={(e) => alCambiarJugadoresPorGrupo(aEntero(e.target.value, JUGADORES_POR_GRUPO_MAXIMO))}
            aria-invalid={errores.jugadoresPorGrupo ? true : undefined}
            aria-describedby={errores.jugadoresPorGrupo ? 'torneo-jugadores-por-grupo-error' : undefined}
            ayuda={`Cuántos juegan en cada zona, de ${JUGADORES_POR_GRUPO_MINIMO} a ${JUGADORES_POR_GRUPO_MAXIMO}. Con más, cada uno juega más partidos de zona y el cupo máximo crece.`}
          />
          <MensajeError id="torneo-jugadores-por-grupo-error">{errores.jugadoresPorGrupo}</MensajeError>
        </div>
        <div className="flex flex-col gap-2">
          <Campo
            id="torneo-clasificados"
            rotulo="Clasifican a Campeonato"
            numerico
            inputMode="numeric"
            sufijo="por zona"
            value={clasificanPorGrupo || ''}
            onChange={(e) => alCambiarClasificados(aEntero(e.target.value, maximoClasificados))}
            aria-invalid={errores.clasificanPorGrupo ? true : undefined}
            aria-describedby={errores.clasificanPorGrupo ? 'torneo-clasificados-error' : undefined}
            ayuda={
              tieneComplementaria
                ? `Cuántos de cada zona pasan a Campeonato, desde arriba de la tabla. Los demás siguen en ${nombreConsuelo}.`
                : 'Cuántos de cada zona pasan a Campeonato, desde arriba de la tabla. Los demás terminan el torneo en la zona.'
            }
          />
          <MensajeError id="torneo-clasificados-error">{errores.clasificanPorGrupo}</MensajeError>
        </div>
      </div>

      {/* Ayuda en contexto (decisión 134): lo que después frena el cierre, dicho donde se elige. */}
      <p className="text-[13px] text-pizarra-500">
        {jugadoresPorGrupo > MINIMO_POR_ZONA ? (
          <>
            Si no se llena el cupo, algunas zonas quedan de menos, hasta de <Numero>{MINIMO_POR_ZONA}</Numero>.{' '}
          </>
        ) : (
          <>
            Con zonas de <Numero>{MINIMO_POR_ZONA}</Numero> el cupo tiene que llenarse: no se sortea con menos.{' '}
          </>
        )}
        Para sortear, cada zona necesita al menos <Numero>{MINIMO_POR_ZONA}</Numero> inscriptos pagos: con{' '}
        <Numero>{cantidadGrupos || 0}</Numero> {cantidadGrupos === 1 ? 'zona' : 'zonas'}, hacen falta{' '}
        <Numero>{(cantidadGrupos || 0) * MINIMO_POR_ZONA}</Numero>.
      </p>
      </>
      )}

      {hayQueCompletar && (
        <div className="flex flex-col gap-2 pt-1">
          <div className="flex items-center justify-between gap-4">
            <div className="flex flex-col gap-[3px]">
              <div className="flex items-center gap-2.5">
                <h3 id="completar-titulo" className="text-[15px] font-medium">
                  Completar el Campeonato con los mejores {puesto}
                </h3>
                {/* El dibujo es de 15 y se toca en 44, como en Campo (decisión 150). */}
                <button
                  type="button"
                  aria-expanded={conAyuda}
                  aria-controls="completar-ayuda"
                  aria-label="Qué es completar el Campeonato"
                  title="Qué es completar el Campeonato"
                  onClick={() => setConAyuda(!conAyuda)}
                  className="-m-3.5 flex size-11 shrink-0 items-center justify-center rounded-full text-pizarra-500 hover:text-noche focus-visible:outline-2 focus-visible:outline-offset-[-11px] focus-visible:outline-noche aria-expanded:text-noche"
                >
                  <IconoInfo className="size-[15px]" />
                </button>
              </div>
              {completarCampeonato && (
                <p className="text-sm text-pizarra-500">
                  {entran === 1 ? (
                    <>Entra el mejor {puestoEnSingular}</>
                  ) : (
                    <>
                      Entran los <Numero>{entran}</Numero> {entran === cantidadGrupos ? '' : 'mejores '}
                      {puesto}
                    </>
                  )}{' '}
                  y el Campeonato queda de <Numero>{quedaDe}</Numero>
                  {faltan > 0 && (
                    <>
                      , con <Numero>{faltan}</Numero> {faltan === 1 ? 'bye' : 'byes'}
                    </>
                  )}
                </p>
              )}
            </div>
            <Interruptor
              encendido={completarCampeonato}
              alCambiar={alCambiarCompletar}
              disabled={cuadrosFijos}
              aria-labelledby="completar-titulo"
            />
          </div>
          {conAyuda && (
            <p id="completar-ayuda" className="text-[13px] leading-[1.45] text-pizarra-500">
              Si los clasificados no llenan el cuadro, en lugar de dejar byes entran los mejores {puesto} de todas las zonas, comparados
              entre sí. Los {puesto} que no entran siguen en {tieneComplementaria ? nombreConsuelo : 'la zona'}.
            </p>
          )}
        </div>
      )}

      <div className="flex items-center justify-between gap-4 pt-1">
        <div className="flex flex-col gap-[3px]">
          <h3 id="complementaria-titulo" className="text-[15px] font-medium">
            {nombreConsuelo}
          </h3>
          <p className="text-sm text-pizarra-500">Los que no clasifican siguen jugando en un segundo cuadro. Nadie queda afuera.</p>
        </div>
        <Interruptor
          encendido={tieneComplementaria}
          alCambiar={alCambiarComplementaria}
          disabled={cuadrosFijos}
          aria-labelledby="complementaria-titulo"
        />
      </div>
    </Tarjeta>
  );
}
