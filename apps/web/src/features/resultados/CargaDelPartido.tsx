import type { PartidoConResultado } from '@setpoint/shared';
import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { MensajeError } from '../../components/Aviso';
import { Boton } from '../../components/Boton';
import { Chip } from '../../components/Chip';
import { Esqueleto } from '../../components/Esqueleto';
import { useSesionInvalida } from '../auth/useSesionInvalida';
import type { Sesion } from '../auth/sesion';
import { AlGuardar, TextoConNumeros } from './AlGuardar';
import { GrillaDeSets } from './GrillaDeSets';
import {
  cambiaUnGanadorQueYaJugo,
  cargaDelPartido,
  leerCarga,
  nombresDelPartido,
  primeroSinResultado,
  resumenDelResultado,
  rotuloDelPartido,
  tieneResultado,
  textoDelError,
  type Carga,
  type SetEscrito,
  type TipoDeResultado,
} from './resultado';
import { useGuardarResultado, usePartido, usePartidos, useSimulacion } from './useResultado';

// El id que el panel usa como nombre (aria-labelledby).
export const ID_TITULO_CARGA = 'titulo-carga';

type Props = {
  sesion: Sesion;
  torneoId: number;
  partidoId: number;
  alCerrar: () => void;
  // Avisa si hay un guardado en curso: mientras tanto el panel no se cierra (decisión 172).
  alGuardando: (guardando: boolean) => void;
};

// El encabezado del panel: el título, un rótulo y el botón para cerrar.
function Encabezado({ titulo, rotulo, alCerrar, deshabilitado = false }: { titulo: ReactNode; rotulo?: string; alCerrar: () => void; deshabilitado?: boolean }) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-linea px-5 py-4">
      <div className="flex min-w-0 flex-col gap-1">
        <h2 id={ID_TITULO_CARGA} className="text-xl font-display font-semibold tracking-[-0.02em]">
          {titulo}
        </h2>
        {rotulo && <p className="text-[13px] text-pizarra-500">{rotulo}</p>}
      </div>
      <button
        type="button"
        aria-label="Cerrar"
        disabled={deshabilitado}
        onClick={alCerrar}
        className="-mt-1 -mr-2 flex size-10 shrink-0 items-center justify-center rounded-control text-pizarra-700 not-disabled:hover:bg-linea-suave focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-noche disabled:opacity-40"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      </button>
    </div>
  );
}

// Carga el partido y, con él, el formulario. Cada partido monta de nuevo (key desde afuera).
export function CargaDelPartido({ sesion, torneoId, partidoId, alCerrar, alGuardando }: Props) {
  const slug = sesion.organizacion.slug;
  const partido = usePartido(slug, torneoId, partidoId);
  const sesionInvalida = useSesionInvalida(partido.error);
  const navegar = useNavigate();

  if (partido.data) return <Formulario sesion={sesion} partido={partido.data} alCerrar={alCerrar} alGuardando={alGuardando} />;

  const noExiste = partido.error?.message === 'PARTIDO_NO_ENCONTRADO' || partido.error?.message === 'TORNEO_NO_ENCONTRADO';
  return (
    <>
      <Encabezado titulo="Cargar resultado" alCerrar={alCerrar} />
      <div className="flex flex-col items-start gap-3 px-5 py-5">
        {noExiste ? (
          <>
            <p className="text-[15px] text-pizarra-500">No encontramos ese partido.</p>
            <Boton onClick={() => navegar('/inicio')}>Volver al inicio</Boton>
          </>
        ) : partido.error && !sesionInvalida ? (
          <>
            <p className="text-[15px] text-pizarra-500">No pudimos cargar el partido.</p>
            <Boton onClick={() => void partido.refetch()}>Probar de nuevo</Boton>
          </>
        ) : (
          <Esqueleto forma="bloque" />
        )}
      </div>
    </>
  );
}

function ElegirGanador({
  pregunta,
  partido,
  elegido,
  alElegir,
}: {
  pregunta: string;
  partido: PartidoConResultado;
  elegido: number | null;
  alElegir: (jugadorId: number) => void;
}) {
  const nombres = nombresDelPartido(partido);
  const jugadores = [partido.jugadorA!, partido.jugadorB!];
  return (
    <div className="flex flex-col gap-2.5">
      <p id="pregunta-ganador" className="text-[15px] font-semibold">
        {pregunta}
      </p>
      <div role="group" aria-labelledby="pregunta-ganador" className="flex flex-wrap gap-2">
        {jugadores.map(({ jugadorId }, i) => (
          <Chip key={jugadorId} activo={elegido === jugadorId} onClick={() => alElegir(jugadorId)}>
            {nombres[i]}
          </Chip>
        ))}
      </div>
    </div>
  );
}

function Formulario({
  sesion,
  partido,
  alCerrar,
  alGuardando,
}: {
  sesion: Sesion;
  partido: PartidoConResultado;
  alCerrar: () => void;
  alGuardando: (guardando: boolean) => void;
}) {
  const slug = sesion.organizacion.slug;
  const { torneoId } = partido;
  const navegar = useNavigate();
  const guardar = useGuardarResultado(slug, torneoId, partido.id);
  const partidos = usePartidos(slug, torneoId);
  useSesionInvalida(guardar.error);

  // El panel no se cierra mientras se guarda.
  useEffect(() => {
    alGuardando(guardar.isPending);
    return () => alGuardando(false);
  }, [guardar.isPending, alGuardando]);

  // "Resolver" en el tablero abre un partido vencido con el W.O. elegido (decisión 062), y "Doble
  // W.O.", con el doble W.O. (decisión 135). Si ya tiene resultado, se muestra el que tiene.
  const [parametros] = useSearchParams();
  const [carga, setCarga] = useState<Carga>(() => {
    const cargada = cargaDelPartido(partido);
    const pedido = parametros.get('tipo');
    if (tieneResultado(partido)) return cargada;
    if (pedido === 'walkover') return { ...cargada, tipo: 'walkover' };
    if (pedido === 'doble_walkover' && partido.fase === 'grupos') return { ...cargada, tipo: 'doble_walkover' };
    return cargada;
  });

  // Un partido de cuadro sin sus dos jugadores, o cancelado, no lleva resultado todavía.
  const sinCarga =
    partido.jugadorA === null || partido.jugadorB === null
      ? 'Este partido todavía no tiene a sus dos jugadores: espera a los ganadores de la ronda anterior.'
      : partido.estado === 'cancelada'
        ? 'Este partido se canceló: no lleva resultado.'
        : null;

  const nombres = nombresDelPartido(partido);
  const lectura = leerCarga(carga, partido);
  // La vista previa de una zona la calcula la API; la de un cuadro, la web (decisión 032).
  const simulacion = useSimulacion(slug, torneoId, partido.id, partido.fase === 'grupos' && !sinCarga ? lectura.datos : null);
  // Con las zonas cerradas, una corrección que cambia los cuadros no se guarda (decisión 028).
  const cambiaLosCuadros = simulacion.data?.cambiaLosCuadros === true && !simulacion.desactualizada;
  const siguienteYaJugado = lectura.datos !== null && cambiaUnGanadorQueYaJugo(lectura.datos, partido, partidos.data?.partidos ?? []);
  const corrigiendo = tieneResultado(partido);
  // Se compara lo que se mandaría: si es lo mismo que ya está guardado, no hay nada que corregir.
  const cambio = JSON.stringify(lectura.datos) !== JSON.stringify(leerCarga(cargaDelPartido(partido), partido).datos);
  const resumen = lectura.datos && resumenDelResultado(lectura.datos, partido);
  const recienGuardado = guardar.isSuccess && !cambio;
  const siguiente = primeroSinResultado(partidos.data?.partidos.filter((p) => p.id !== partido.id) ?? []);
  // El último resultado de los cuadros define a los campeones: lo que sigue es cerrar el torneo (decisión 058).
  const paraCerrar = !siguiente && partido.fase === 'eliminatoria';
  const sePuedeGuardar =
    lectura.datos !== null && !(corrigiendo && !cambio) && !cambiaLosCuadros && !siguienteYaJugado && !guardar.isPending;

  // Enter guarda; con el resultado ya guardado, pasa al partido siguiente (o al cierre). Con algo
  // que no se puede guardar, el botón está deshabilitado y Enter no hace nada.
  function enviar(evento: FormEvent) {
    evento.preventDefault();
    if (recienGuardado && siguiente) return navegar(`/torneos/${torneoId}/resultados/${siguiente.id}`);
    if (recienGuardado && paraCerrar) return navegar(`/torneos/${torneoId}/cierre`);
    if (sePuedeGuardar && lectura.datos) guardar.mutate(lectura.datos);
  }

  function cambiar(nueva: Partial<Carga>) {
    guardar.reset();
    setCarga((anterior) => ({ ...anterior, ...nueva }));
  }

  function cambiarSet(columna: number, campo: keyof SetEscrito, valor: string) {
    cambiar({ sets: carga.sets.map((set, i) => (i === columna ? { ...set, [campo]: valor } : set)) });
  }

  // Tocar el tipo elegido vuelve a un partido jugado.
  function alternarTipo(tipo: TipoDeResultado) {
    cambiar({ tipo: carga.tipo === tipo ? 'jugado' : tipo });
  }

  return (
    <form onSubmit={enviar}>
      <Encabezado
        titulo={
          <>
            {nombres[0]} · {nombres[1]}
          </>
        }
        rotulo={rotuloDelPartido(partido)}
        alCerrar={alCerrar}
        deshabilitado={guardar.isPending}
      />

      {sinCarga ? (
        <p className="px-5 py-5 text-[15px] text-pizarra-500">{sinCarga}</p>
      ) : (
        <>
          <div className="flex flex-col gap-4 px-5 pt-5 pb-5">
            {/* En un W.O. o un abandono los casilleros quedan bloqueados: no se cargan sets y
                cuenta 6-0 6-0 a favor de quien se elige (decisiones 016 y 059). */}
            <GrillaDeSets
              sistema={partido.sistema}
              jugadores={[partido.jugadorA!, partido.jugadorB!]}
              nombres={nombres}
              sets={carga.sets}
              problemas={lectura.problemas}
              ganador={lectura.ganador}
              alCambiar={cambiarSet}
              bloqueada={carga.tipo !== 'jugado'}
            />

            {(carga.tipo === 'walkover' || carga.tipo === 'abandono') && (
              <ElegirGanador
                pregunta={carga.tipo === 'walkover' ? '¿Quién ganó?' : '¿Quién siguió jugando?'}
                partido={partido}
                elegido={carga.ganadorId}
                alElegir={(ganadorId) => cambiar({ ganadorId })}
              />
            )}

            {resumen && (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl bg-lona-fondo px-4 py-3">
                <span className="size-2 shrink-0 rounded-full bg-lona-texto" />
                <p className="min-w-0 flex-1 basis-32 text-[15px] font-semibold">
                  <TextoConNumeros frase={resumen.titulo} />
                </p>
                {resumen.detalle && <p className="text-[13px] text-pizarra-500">{resumen.detalle}</p>}
              </div>
            )}

            <div role="group" aria-label="Otro tipo de resultado" className="flex flex-wrap gap-[9px]">
              <Chip activo={carga.tipo === 'walkover'} onClick={() => alternarTipo('walkover')}>
                Fue walkover
              </Chip>
              <Chip activo={carga.tipo === 'abandono'} onClick={() => alternarTipo('abandono')}>
                Hubo abandono
              </Chip>
              {/* En un cuadro alguien tiene que avanzar: el doble W.O. es solo de las zonas (decisión 135). */}
              {partido.fase === 'grupos' && (
                <Chip activo={carga.tipo === 'doble_walkover'} onClick={() => alternarTipo('doble_walkover')}>
                  No se presentó ninguno
                </Chip>
              )}
            </div>
          </div>

          <AlGuardar partido={partido} datos={lectura.datos} simulacion={simulacion} siguienteYaJugado={siguienteYaJugado} />

          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 border-t border-linea px-5 py-4">
            {guardar.error ? (
              <MensajeError className="min-w-0 flex-1 basis-40">{textoDelError(guardar.error)}</MensajeError>
            ) : recienGuardado ? (
              <p className="min-w-0 flex-1 basis-32 text-[15px] font-semibold">
                {siguiente
                  ? 'Resultado guardado.'
                  : paraCerrar
                    ? 'Resultado guardado. Los campeones están definidos.'
                    : 'Resultado guardado. No falta cargar ningún otro.'}
              </p>
            ) : (
              // Si una corrección cambiara los cuadros, lo dice Al guardar: acá alcanza con que se puede.
              <p className="min-w-0 flex-1 basis-32 text-sm text-pizarra-500">Podés corregirlo después.</p>
            )}
            <div className="ml-auto flex flex-wrap justify-end gap-2.5">
              <Boton onClick={alCerrar} disabled={guardar.isPending}>
                {recienGuardado ? 'Cerrar' : 'Cancelar'}
              </Boton>
              {/* Uno solo a la vez, y es el que dispara Enter. */}
              {recienGuardado && siguiente ? (
                <Boton type="submit" variante="organizador" className="font-semibold">
                  Cargar el siguiente partido
                </Boton>
              ) : recienGuardado && paraCerrar ? (
                <Boton type="submit" variante="organizador" className="font-semibold">
                  Cerrar el torneo
                </Boton>
              ) : (
                <Boton type="submit" variante="organizador" className="font-semibold" disabled={!sePuedeGuardar}>
                  {guardar.isPending ? 'Guardando…' : corrigiendo ? 'Guardar corrección' : 'Guardar resultado'}
                </Boton>
              )}
            </div>
          </div>
        </>
      )}
    </form>
  );
}
