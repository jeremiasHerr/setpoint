import { useState } from 'react';
import {
  entranPorElPuestoSiguiente,
  hacenFaltaMejoresDelPuestoSiguiente,
  JUGADORES_POR_GRUPO,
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
const MAXIMO_CLASIFICADOS = JUGADORES_POR_GRUPO - 1;

type Props = {
  cantidadGrupos: number;
  clasificanPorGrupo: number;
  tieneComplementaria: boolean;
  completarCampeonato: boolean;
  // Cómo llama el circuito a su cuadro consuelo.
  nombreConsuelo: string;
  errores: ErroresConvocatoria;
  alCambiarGrupos: (cantidadGrupos: number) => void;
  alCambiarClasificados: (clasificanPorGrupo: number) => void;
  alCambiarComplementaria: (tieneComplementaria: boolean) => void;
  alCambiarCompletar: (completarCampeonato: boolean) => void;
};

export function SeccionFormato({
  cantidadGrupos,
  clasificanPorGrupo,
  tieneComplementaria,
  completarCampeonato,
  nombreConsuelo,
  errores,
  alCambiarGrupos,
  alCambiarClasificados,
  alCambiarComplementaria,
  alCambiarCompletar,
}: Props) {
  const [conAyuda, setConAyuda] = useState(false);
  // Solo se ofrece cuando los clasificados no llenan el cuadro y hay un puesto siguiente (decisión 164).
  const hayQueCompletar = hacenFaltaMejoresDelPuestoSiguiente(cantidadGrupos, clasificanPorGrupo);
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
            ayuda={`Cuántas zonas se arman. En cada una juegan ${JUGADORES_POR_GRUPO}, todos contra todos, y de ahí salen los que pasan a los cuadros.`}
          />
          <MensajeError id="torneo-grupos-error">{errores.cantidadGrupos}</MensajeError>
        </div>
        {/* Fijo: los grupos son siempre de 4, todos contra todos (02-dominio §3.1). */}
        <div className="flex flex-col gap-2">
          <span className="text-[13px] font-semibold text-pizarra-500">Jugadores por grupo</span>
          <div className="flex h-12 items-center justify-between gap-2.5 rounded-control border border-linea bg-niebla px-3.5">
            <Numero className="text-[15px]">{JUGADORES_POR_GRUPO}</Numero>
            <span className="text-[13px] text-pizarra-500">todos contra todos</span>
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <Campo
            id="torneo-clasificados"
            rotulo="Clasifican a Campeonato"
            numerico
            inputMode="numeric"
            sufijo="por zona"
            value={clasificanPorGrupo || ''}
            onChange={(e) => alCambiarClasificados(aEntero(e.target.value, MAXIMO_CLASIFICADOS))}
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
        Si no se llena el cupo, algunas zonas quedan de <Numero>3</Numero>. Para sortear, cada zona necesita al menos{' '}
        <Numero>3</Numero> inscriptos pagos: con <Numero>{cantidadGrupos || 0}</Numero>{' '}
        {cantidadGrupos === 1 ? 'zona' : 'zonas'}, hacen falta <Numero>{(cantidadGrupos || 0) * 3}</Numero>.
      </p>

      {hayQueCompletar && (
        <div className="flex flex-col gap-2 pt-1">
          <div className="flex items-center justify-between gap-4">
            <div className="flex flex-col gap-[3px]">
              <div className="flex items-center gap-1.5">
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
            <Interruptor encendido={completarCampeonato} alCambiar={alCambiarCompletar} aria-labelledby="completar-titulo" />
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
        <Interruptor encendido={tieneComplementaria} alCambiar={alCambiarComplementaria} aria-labelledby="complementaria-titulo" />
      </div>
    </Tarjeta>
  );
}
