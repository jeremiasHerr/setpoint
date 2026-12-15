import { superficies, type Cancha, type Club, type Superficie } from '@setpoint/shared';
import { Boton } from '../../components/Boton';
import { Campo } from '../../components/Campo';
import { IconoCerrar } from '../../components/Iconos';
import { IconoTacho } from '../../components/IconoTacho';

type Props = {
  // Posición en la lista: los ids de los campos salen de acá, porque un club nuevo todavía no tiene id.
  indice: number;
  club: Club;
  alCambiar: (club: Club) => void;
  alQuitar: () => void;
};

const estiloControl =
  'h-10 min-w-0 rounded-control border border-borde-campo bg-papel px-3 text-sm text-noche outline-none focus:border-2 focus:border-noche focus:px-[11px]';

// "Cancha 1", "Cancha 2"...: el primer número que no esté usado en este club.
function nombreDeCanchaNueva(canchas: Cancha[]) {
  const usados = new Set(canchas.map((c) => c.nombre.toLowerCase()));
  let numero = canchas.length + 1;
  while (usados.has(`cancha ${numero}`)) numero += 1;
  return `Cancha ${numero}`;
}

export function TarjetaClub({ indice, club, alCambiar, alQuitar }: Props) {
  function cambiarCancha(posicion: number, cambios: Partial<Cancha>) {
    alCambiar({ ...club, canchas: club.canchas.map((c, i) => (i === posicion ? { ...c, ...cambios } : c)) });
  }

  function agregarCancha() {
    // Entra con nombre y superficie para que el circuito se pueda guardar sin completar nada más.
    const superficie = club.canchas.at(-1)?.superficie ?? 'polvo_ladrillo';
    alCambiar({ ...club, canchas: [...club.canchas, { nombre: nombreDeCanchaNueva(club.canchas), superficie }] });
  }

  return (
    <li className="flex flex-col gap-3.5 rounded-xl border border-linea p-4">
      {/* En el celular, el tacho va al lado del nombre del club, y la dirección abajo. */}
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
        <Campo
          id={`club-${indice}-nombre`}
          rotulo="Club"
          maxLength={80}
          value={club.nombre}
          onChange={(e) => alCambiar({ ...club, nombre: e.target.value })}
        />
        <Campo
          id={`club-${indice}-direccion`}
          className="max-sm:order-last max-sm:col-span-2"
          rotulo="Dirección — opcional"
          maxLength={120}
          value={club.direccion}
          onChange={(e) => alCambiar({ ...club, direccion: e.target.value })}
        />
        {/* El tacho y no la X: se lleva también sus canchas (decisión 219). */}
        <Boton variante="suave" soloIcono="Quitar club" aria-label={club.nombre ? `Quitar ${club.nombre}` : 'Quitar club'} onClick={alQuitar} className="mb-0.5">
          <IconoTacho className="size-5" />
        </Boton>
      </div>

      <div className="flex flex-col gap-2">
        <h3 className="text-[13px] font-semibold text-pizarra-500">Canchas</h3>
        {club.canchas.length > 0 && (
          <ul className="flex flex-col gap-2">
            {club.canchas.map((cancha, i) => (
              <li key={i} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 sm:grid-cols-[minmax(0,1fr)_200px_auto]">
                <input
                  aria-label={`Nombre de la cancha ${i + 1}`}
                  maxLength={40}
                  value={cancha.nombre}
                  onChange={(e) => cambiarCancha(i, { nombre: e.target.value })}
                  className={estiloControl}
                />
                <select
                  aria-label={`Superficie de ${cancha.nombre}`}
                  value={cancha.superficie}
                  onChange={(e) => cambiarCancha(i, { superficie: e.target.value as Superficie })}
                  className={`${estiloControl} max-sm:order-last max-sm:col-span-2`}
                >
                  {superficies.map(({ clave, etiqueta }) => (
                    <option key={clave} value={clave}>
                      {etiqueta}
                    </option>
                  ))}
                </select>
                <Boton
                  variante="suave"
                  soloIcono="Quitar cancha"
                  aria-label={cancha.nombre ? `Quitar ${cancha.nombre}` : 'Quitar cancha'}
                  onClick={() => alCambiar({ ...club, canchas: club.canchas.filter((_, otra) => otra !== i) })}
                >
                  <IconoCerrar className="size-[18px]" />
                </Boton>
              </li>
            ))}
          </ul>
        )}
        <Boton className="self-start" onClick={agregarCancha}>
          Agregar cancha
        </Boton>
      </div>
    </li>
  );
}
