import type { ClaveCuadro, CuadroEliminatorio } from '@setpoint/shared';
import { useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Boton, BotonLink } from '../../components/Boton';
import { Chip } from '../../components/Chip';
import { ConCifras, Numero } from '../../components/Numero';
import { nombreDelCuadro } from '../cuadros/cuadro';
import { CuadroCompleto } from '../cuadros/CuadroCompleto';
import { CuadroPorRonda } from '../cuadros/CuadroPorRonda';
import { seccionesDeLaLista, type FilaDeLaLista, type Situacion } from './resultado';
import { CargaFlotante } from './CargaFlotante';
import { useCuadros, usePartidos } from './useResultado';
import { Esqueleto } from '../../components/Esqueleto';
import { NombresDelPartido } from '../../components/NombreJugador';

type Props = {
  slug: string;
  torneoId: number;
  // El partido abierto, si hay uno.
  actual?: number;
  // La carga del partido abierto, que se muestra al lado de su tarjeta (decisión 172).
  carga?: ReactNode;
  alCerrar: () => void;
  // Mientras se guarda, ni el panel ni las pestañas lo cierran.
  bloqueado: boolean;
};

// Una pestaña por zona y una por cuadro.
type Pestana = { clave: string; titulo: string; faltan: number; zona?: FilaDeLaLista[]; cuadro?: CuadroEliminatorio };

// El rojo es solo para lo vencido (design.md §3). Lo apagado va en pizarra-500: el 400 sobre papel no llega a 4,5:1.
const colorDelEstado: Record<Situacion, string> = {
  sin_jugadores: 'text-pizarra-500',
  falta: 'text-pizarra-700',
  vencido: 'text-rojo-texto',
  con_resultado: 'text-pizarra-500',
};

// Elegir el partido a cargar (decisión 070): las zonas con sus partidos y los cuadros dibujados
// como rama, cada uno en su pestaña. Tocar un partido abre su carga al lado (decisión 172); sin
// partido elegido no se abre nada.
export function ElegirPartido({ slug, torneoId, actual, carga, alCerrar, bloqueado }: Props) {
  const partidos = usePartidos(slug, torneoId);
  const hayCuadros = partidos.data?.partidos.some((p) => p.fase === 'eliminatoria') ?? false;
  const cuadros = useCuadros(slug, torneoId, hayCuadros);
  const navegar = useNavigate();
  const [elegida, setElegida] = useState<string | null>(null);
  const [vistoActual, setVistoActual] = useState(actual);

  if (!partidos.data || (hayCuadros && !cuadros.data)) {
    const error = partidos.error ?? cuadros.error;
    return (
      <div className="flex flex-col items-start gap-3 py-2">
        {error ? (
          <>
            <p className="text-[15px] text-pizarra-500">No pudimos cargar los partidos.</p>
            <Boton onClick={() => void (partidos.error ? partidos.refetch() : cuadros.refetch())}>Probar de nuevo</Boton>
          </>
        ) : (
          <Esqueleto forma="bloque" />
        )}
      </div>
    );
  }

  const lista = partidos.data.partidos;
  const zonas: Pestana[] = seccionesDeLaLista(lista.filter((p) => p.fase === 'grupos'), partidos.data.nombreCuadroConsuelo)
    .map(({ titulo, faltan, filas }) => ({ clave: titulo, titulo, faltan, zona: filas }))
    .sort((a, b) => a.titulo.localeCompare(b.titulo));
  const faltanEn = (cuadro: ClaveCuadro) =>
    lista.filter((p) => p.cuadro === cuadro && p.jugadorA && p.jugadorB && !['jugada', 'walkover', 'abandono', 'cancelada'].includes(p.estado))
      .length;
  const deLosCuadros: Pestana[] = (cuadros.data?.cuadros ?? []).map((cuadro) => ({
    clave: cuadro.cuadro,
    titulo: nombreDelCuadro(cuadro.cuadro, cuadros.data!.nombreCuadroConsuelo),
    faltan: faltanEn(cuadro.cuadro),
    cuadro,
  }));
  const pestanas = [...zonas, ...deLosCuadros];
  if (pestanas.length === 0) {
    return <p className="py-2 text-[15px] text-pizarra-500">Todavía no hay partidos: se generan al confirmar el sorteo.</p>;
  }

  // Abre donde está el partido abierto; sin partido, en la primera con algo por cargar.
  const delActual = pestanas.find((p) => p.zona?.some((f) => f.partido.id === actual) || p.cuadro?.partidos.some((x) => x.id === actual));
  // La pestaña sigue al partido abierto: si cambia (por ejemplo, "Cargar el siguiente partido"), se
  // vuelve a la suya, aunque se haya elegido otra a mano (decisión 172).
  if (vistoActual !== actual) {
    setVistoActual(actual);
    if (delActual) setElegida(delActual.clave);
  }
  const pestana =
    pestanas.find((p) => p.clave === elegida) ?? delActual ?? deLosCuadros.find((p) => p.faltan > 0) ?? pestanas.find((p) => p.faltan > 0) ?? pestanas[0];
  const abrir = (partidoId: number) => navegar(`/torneos/${torneoId}/resultados/${partidoId}`);
  const eleccion = { elegido: actual, alElegir: ({ id }: { id: number }) => abrir(id) };
  // Cambiar a una pestaña que no tiene el partido abierto cierra la carga.
  const elegirPestana = (clave: string) => {
    if (bloqueado) return;
    setElegida(clave);
    if (actual !== undefined && delActual && delActual.clave !== clave) alCerrar();
  };
  const conCarga = carga !== undefined && actual !== undefined && (!delActual || pestana === delActual);
  // Un cuadro de una o dos rondas no estira sus tarjetas: se reparte hasta 440 por columna, que es
  // lo que mide una de un cuadro de 16 en 1920.
  const anchoDelCuadro = pestana.cuadro && pestana.cuadro.rondas * 440 + (pestana.cuadro.rondas - 1) * 34;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
        <div role="group" aria-label="Zona o cuadro" className="flex flex-wrap gap-[5px]">
          {pestanas.map(({ clave, titulo, faltan }) => {
            const activa = clave === pestana.clave;
            return (
              <Chip key={clave} activo={activa} onClick={() => elegirPestana(clave)} className="gap-[7px]">
                {titulo}
                {faltan > 0 && <Numero className={`text-xs ${activa ? 'text-white' : 'text-pizarra-500'}`}>{faltan}</Numero>}
              </Chip>
            );
          })}
        </div>
        {/* F19: varios resultados juntos, desde los mensajes del grupo (decisión 119). */}
        <BotonLink to={`/torneos/${torneoId}/resultados/mensajes`} variante="secundario">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M4 6h16M4 12h10M4 18h7" />
          </svg>
          Cargar desde los mensajes del grupo
        </BotonLink>
      </div>

      <p className="text-sm text-pizarra-500">Tocá un partido para cargar o corregir su resultado.</p>

      {/* El panel de la carga se posiciona dentro de este contenedor, como hermano de las tarjetas:
          así scrollea con la página y no queda dentro de nada que recorte (decisión 172). */}
      <div className="relative">
        {pestana.zona && <PartidosDeLaZona filas={pestana.zona} actual={actual} alElegir={abrir} />}

        {pestana.cuadro && (
          <>
            {/* En una pantalla angosta el cuadro va de a una ronda (decisión 038). */}
            <div className="xl:hidden">
              <CuadroPorRonda key={pestana.cuadro.cuadro} cuadro={pestana.cuadro} consuelo={cuadros.data!.nombreCuadroConsuelo} eleccion={eleccion} />
            </div>
            <div className="hidden xl:block" style={{ maxWidth: anchoDelCuadro }}>
              <CuadroCompleto cuadro={pestana.cuadro} consuelo={cuadros.data!.nombreCuadroConsuelo} eleccion={eleccion} repartido />
            </div>
          </>
        )}

        {conCarga && (
          <CargaFlotante partidoId={actual} alCerrar={alCerrar} bloqueado={bloqueado}>
            {carga}
          </CargaFlotante>
        )}
      </div>
    </div>
  );
}

// Los partidos de una zona como tarjetas: los que faltan primero, el abierto marcado. En una
// pantalla ancha, los seis de una zona de 4 van en una fila.
function PartidosDeLaZona({ filas, actual, alElegir }: { filas: FilaDeLaLista[]; actual?: number; alElegir: (id: number) => void }) {
  return (
    <ul className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-6">
      {filas.map(({ partido, situacion, estado, marcador }) => {
        const elegido = partido.id === actual;
        return (
          <li key={partido.id} className="min-w-0">
            <button
              type="button"
              data-partido={partido.id}
              aria-current={elegido ? 'true' : undefined}
              onClick={() => alElegir(partido.id)}
              className={`flex w-full flex-col gap-1 bg-papel px-3.5 py-2.5 text-left ${
                elegido ? 'rounded-[10px] border-2 border-noche ring-2 ring-lona-borde' : 'rounded-lg border border-linea hover:border-pizarra-500'
              }`}
            >
              <NombresDelPartido a={partido.jugadorA} b={partido.jugadorB} className={`text-sm ${elegido ? 'font-semibold' : ''}`} />
              {/* El marcador, para ver qué se va a corregir sin abrir cada partido. */}
              <span className={`flex items-baseline justify-between gap-3 text-[13px] ${colorDelEstado[situacion]}`}>
                <span className="min-w-0 truncate">{estado}</span>
                {marcador && <ConCifras className="shrink-0 font-medium text-noche">{marcador}</ConCifras>}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
