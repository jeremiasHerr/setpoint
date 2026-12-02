import { buscarPorNombre, type JugadorPadron, type SimulacionUnion } from '@setpoint/shared';
import { useState } from 'react';
import { Campo } from '../../components/Campo';
import { Confirmacion } from '../../components/Confirmacion';
import { ConCifras, Numero } from '../../components/Numero';
import { ErrorApi } from '../../lib/api';
import { useSimulacionUnion, useUnirJugadores } from './usePadron';

type Props = {
  // El que queda: el jugador desde cuyo menú se abrió.
  jugador: JugadorPadron;
  jugadores: JugadorPadron[];
  slug: string;
  alCerrar: () => void;
};

const POR_PANTALLA = 40;

const nombreCompleto = (j: { nombre: string; apellido: string }) => `${j.nombre} ${j.apellido}`;
const cuantos = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

// Lo que pasa al que queda, con los números reales de la simulación. Una sola frase, sin lo que está en cero.
function loQuePasa(s: SimulacionUnion) {
  const partes: string[] = [];
  if (s.partidos > 0) partes.push(cuantos(s.partidos, 'partido', 'partidos'));
  if (s.inscripciones.length > 0) {
    partes.push(`${cuantos(s.inscripciones.length, 'inscripción', 'inscripciones')} (${s.inscripciones.join(', ')})`);
  }
  if (s.movimientos > 0) partes.push(cuantos(s.movimientos, 'movimiento de puntos', 'movimientos de puntos'));
  if (s.resultadosPropuestos > 0) {
    partes.push(cuantos(s.resultadosPropuestos, 'resultado cargado desde la app', 'resultados cargados desde la app'));
  }
  if (partes.length === 0) return `${nombreCompleto(s.otro)} no tiene partidos, inscripciones ni puntos para pasar.`;
  const lista = partes.length === 1 ? partes[0] : `${partes.slice(0, -1).join(', ')} y ${partes[partes.length - 1]}`;
  return `Pasan a ${nombreCompleto(s.queda)} ${lista} de ${nombreCompleto(s.otro)}.`;
}

// El contenido del modal de «Unir con otro jugador» (decisión 187): se busca al repetido, se elige con
// qué nombre queda, y el modal de lo que no se deshace (decisión 096) dice lo que va a pasar.
export function UnirJugadores({ jugador, jugadores, slug, alCerrar }: Props) {
  const [busqueda, setBusqueda] = useState(jugador.apellido);
  const [otroId, setOtroId] = useState<number | null>(null);
  const [nombreDe, setNombreDe] = useState<'este' | 'otro'>('este');
  const simulacion = useSimulacionUnion(slug, jugador.id, otroId);
  const unir = useUnirJugadores(slug, jugador.id);

  const otro = jugadores.find((j) => j.id === otroId) ?? null;
  const candidatos = buscarPorNombre(
    jugadores.filter((j) => j.id !== jugador.id),
    busqueda,
  );
  const datos = simulacion.data;
  const impedimentos = datos?.impedimentos ?? [];

  const consecuencias = !datos
    ? []
    : [
        <ConCifras key="pasa">{loQuePasa(datos)}</ConCifras>,
        ...(datos.pasaLaCuenta ? [`La cuenta vinculada de ${nombreCompleto(datos.otro)} pasa a ${nombreCompleto(datos.queda)}.`] : []),
        `${nombreCompleto(datos.otro)} se borra del padrón. No se puede deshacer.`,
      ];

  const errorDeLaUnion = unir.error instanceof ErrorApi ? (unir.error.campos.impedimento ?? 'No pudimos unirlos. Probá de nuevo.') : null;
  const error =
    impedimentos.length > 0 ? (
      <span className="flex flex-col gap-1">
        {impedimentos.map((texto) => (
          <span key={texto}>{texto}</span>
        ))}
      </span>
    ) : simulacion.isError ? (
      'No pudimos ver qué pasaría. Probá de nuevo.'
    ) : (
      errorDeLaUnion
    );

  return (
    <Confirmacion
      abierta
      titulo={`Unir un repetido con ${nombreCompleto(jugador)}`}
      accion={otro ? `Unir y borrar a ${nombreCompleto(otro)}` : 'Unir los dos jugadores'}
      accionEnCurso="Uniendo…"
      enCurso={unir.isPending}
      falta={otroId === null || !datos || impedimentos.length > 0}
      consecuencias={consecuencias}
      error={error}
      alCancelar={alCerrar}
      alConfirmar={() => otroId !== null && unir.mutate({ otroId, nombreDe }, { onSuccess: alCerrar })}
    >
      <p className="text-[15px] leading-normal text-pizarra-700">
        {nombreCompleto(jugador)} es el que queda{jugador.categoria ? `, en ${jugador.categoria}` : ''}. Buscá al repetido: sus
        partidos, inscripciones y puntos pasan a este jugador.
      </p>

      <Campo
        id="buscar-repetido"
        rotulo="Buscar al repetido"
        type="search"
        value={busqueda}
        onChange={(e) => setBusqueda(e.target.value)}
        placeholder="Nombre o apellido"
        autoComplete="off"
      />

      <fieldset className="flex flex-col gap-1">
        <legend className="sr-only">Con quién se une</legend>
        <div className="flex max-h-[216px] flex-col overflow-y-auto rounded-control border border-linea">
          {candidatos.length === 0 && <p className="px-3.5 py-4 text-sm text-pizarra-500">Ningún jugador coincide con la búsqueda.</p>}
          {candidatos.slice(0, POR_PANTALLA).map((c) => (
            <label
              key={c.id}
              className={`flex cursor-pointer items-start gap-3 border-b border-linea-suave px-3.5 py-2.5 last:border-b-0 hover:bg-niebla has-[:focus-visible]:outline-2 has-[:focus-visible]:-outline-offset-2 has-[:focus-visible]:outline-noche ${
                c.id === otroId ? 'bg-niebla' : ''
              }`}
            >
              <input
                type="radio"
                name="repetido"
                value={c.id}
                checked={c.id === otroId}
                onChange={() => {
                  setOtroId(c.id);
                  unir.reset();
                }}
                className="mt-[3px] size-4 shrink-0 accent-noche"
              />
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="text-sm font-medium">{nombreCompleto(c)}</span>
                <span className="text-xs text-pizarra-500">
                  {c.categoria ?? 'Sin categoría'} · <Numero>{c.puntos}</Numero> puntos · <Numero>{c.partidos}</Numero>{' '}
                  {c.partidos === 1 ? 'partido' : 'partidos'}
                  {c.activo ? '' : ' · de baja'}
                </span>
              </span>
            </label>
          ))}
        </div>
        {candidatos.length > POR_PANTALLA && (
          <p className="text-xs text-pizarra-500">Se ven los primeros {POR_PANTALLA}: escribí más del nombre para acotar.</p>
        )}
      </fieldset>

      {otro && nombreCompleto(otro) !== nombreCompleto(jugador) && (
        <fieldset className="flex flex-col gap-1.5">
          <legend className="mb-1 text-[13px] font-semibold text-pizarra-500">Queda con el nombre</legend>
          {(
            [
              ['este', jugador],
              ['otro', otro],
            ] as const
          ).map(([valor, quien]) => (
            <label
              key={valor}
              className="flex min-h-[32px] cursor-pointer items-center gap-3 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-noche"
            >
              <input
                type="radio"
                name="nombre-que-queda"
                checked={nombreDe === valor}
                onChange={() => setNombreDe(valor)}
                className="size-4 shrink-0 accent-noche"
              />
              <span className="text-sm font-medium">{nombreCompleto(quien)}</span>
            </label>
          ))}
        </fieldset>
      )}
    </Confirmacion>
  );
}
