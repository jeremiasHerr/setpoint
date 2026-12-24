import type { Club, DatosConvocatoria } from '@setpoint/shared';
import { Selector } from '../../components/Selector';
import { Tarjeta } from '../../components/Tarjeta';
import { soyTitular } from '../auth/sesion';

type Sedes = Pick<DatosConvocatoria, 'sedeGrupos' | 'sedeEliminatorias' | 'clubSede'>;
type ModoSede = DatosConvocatoria['sedeGrupos'];

type Props = Sedes & {
  clubes: Club[];
  // Guarda lo pendiente antes de salir de la pantalla.
  alIrAlCircuito: () => void;
  alCambiar: <K extends keyof Sedes>(campo: K, valor: DatosConvocatoria[K]) => void;
};

function Opciones() {
  return (
    <>
      <option value="libre">Lo eligen los jugadores</option>
      <option value="designada">La designa la organización</option>
    </>
  );
}

// Un torneo tiene un solo club designado, que vale para las fases que decide la organización.
function rotuloDelClub({ sedeGrupos, sedeEliminatorias }: Pick<Sedes, 'sedeGrupos' | 'sedeEliminatorias'>) {
  if (sedeGrupos === 'libre') return 'Club de las eliminatorias';
  return sedeEliminatorias === 'libre' ? 'Club de la fase de grupos' : 'Club de todo el torneo';
}

export function SeccionSedes({ sedeGrupos, sedeEliminatorias, clubSede, clubes, alCambiar, alIrAlCircuito }: Props) {
  const hayDesignada = sedeGrupos === 'designada' || sedeEliminatorias === 'designada';
  return (
    <Tarjeta className="flex flex-col gap-4 p-5">
      <h2 className="text-[17px] font-semibold">Dónde se juega</h2>

      <div className="grid gap-3.5 sm:grid-cols-2">
        <Selector
          id="torneo-sede-grupos"
          rotulo="Fase de grupos"
          value={sedeGrupos}
          onChange={(e) => alCambiar('sedeGrupos', e.target.value as ModoSede)}
        >
          <Opciones />
        </Selector>
        <Selector
          id="torneo-sede-eliminatorias"
          rotulo="Eliminatorias"
          value={sedeEliminatorias}
          onChange={(e) => alCambiar('sedeEliminatorias', e.target.value as ModoSede)}
        >
          <Opciones />
        </Selector>
      </div>

      {hayDesignada &&
        (clubes.length > 0 ? (
          <div className="flex flex-col gap-2">
            <Selector
              id="torneo-club-sede"
              rotulo={rotuloDelClub({ sedeGrupos, sedeEliminatorias })}
              value={clubSede ?? ''}
              vacio={clubSede === null}
              onChange={(e) => alCambiar('clubSede', e.target.value || null)}
            >
              <option value="">Sin elegir todavía</option>
              {clubes.map((c) => (
                <option key={c.id ?? c.nombre} value={c.nombre}>
                  {c.nombre}
                </option>
              ))}
            </Selector>
            <p className="text-sm text-pizarra-500">
              {clubSede === null
                ? 'Mientras no lo elijas, esos partidos figuran sin sede.'
                : 'Los jugadores lo ven en sus partidos. Si lo cambiás, los que ya se jugaron quedan donde estaban.'}
            </p>
          </div>
        ) : (
          <p className="text-sm text-pizarra-500">
            {soyTitular() ? (
              <>
                Para elegir el club, primero cargalo en{' '}
                <button
                  type="button"
                  onClick={alIrAlCircuito}
                  className="font-medium text-noche underline underline-offset-4 hover:text-pizarra-700"
                >
                  Tu circuito
                </button>
                .
              </>
            ) : (
              'Los clubes los carga quien administra el circuito.'
            )}{' '}
            Mientras tanto, esos partidos figuran sin sede.
          </p>
        ))}
    </Tarjeta>
  );
}
