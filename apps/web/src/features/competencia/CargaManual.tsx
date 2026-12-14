import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type Announcements,
  type KeyboardCoordinateGetter,
  type UniqueIdentifier,
} from '@dnd-kit/core';
import type { JugadorDelSorteo, Lugares } from '@setpoint/shared';
import { useState, type ReactNode } from 'react';
import { Boton } from '../../components/Boton';
import { Numero } from '../../components/Numero';
import type { ZonaACargar } from './zonas';
import { NombreJugador } from '../../components/NombreJugador';

// Modo manual: la organización arrastra a cada jugador a un puesto de una zona (decisiones 020 y
// 214). Lo que ubica queda fijo, y «Sortear el resto» reparte al azar a los demás. Lo que se
// arrastra son jugadores; lo que los recibe, cada puesto y la lista de los que no tienen zona.

const SIN_ZONA = 'sin-zona';

type Destino = { grupo: string; puesto: number };

type Props = {
  jugadores: JugadorDelSorteo[];
  zonas: ZonaACargar[];
  lugares: Lugares;
  // La siembra que sale de los puestos (decisión 214).
  siembra: Map<number, number>;
  // null: vuelve a la lista de los que no tienen zona.
  alMover: (jugadorId: number, destino: Destino | null) => void;
  alSortearElResto: () => void;
};

const idDelPuesto = ({ grupo, puesto }: Destino) => `${grupo}:${puesto}`;

function destinoDelId(id: UniqueIdentifier): Destino | null {
  if (id === SIN_ZONA) return null;
  const [grupo, puesto] = String(id).split(':');
  return { grupo, puesto: Number(puesto) };
}

// Con el teclado, cada flecha lleva al jugador al puesto más cercano en esa dirección, en vez de
// moverlo de a unos píxeles.
const saltarDeZona: KeyboardCoordinateGetter = (evento, { context }) => {
  const direcciones: Record<string, [number, number]> = {
    ArrowRight: [1, 0],
    ArrowLeft: [-1, 0],
    ArrowDown: [0, 1],
    ArrowUp: [0, -1],
  };
  const direccion = direcciones[evento.code];
  const { collisionRect, droppableRects, droppableContainers } = context;
  if (!direccion || !collisionRect) return undefined;
  evento.preventDefault();

  const desde = { x: collisionRect.left + collisionRect.width / 2, y: collisionRect.top + collisionRect.height / 2 };
  let destino: { x: number; y: number } | null = null;
  let menor = Infinity;
  for (const contenedor of droppableContainers.getEnabled()) {
    const rect = droppableRects.get(contenedor.id);
    if (!rect) continue;
    // El lugar en el que ya está no cuenta, aunque su centro quede hacia ese lado.
    const adentro = desde.x >= rect.left && desde.x <= rect.right && desde.y >= rect.top && desde.y <= rect.bottom;
    if (adentro) continue;
    const centro = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    const dx = centro.x - desde.x;
    const dy = centro.y - desde.y;
    // Solo cuentan los lugares que quedan hacia ese lado; entre ellos, el más cercano.
    if (dx * direccion[0] + dy * direccion[1] <= 1) continue;
    const distancia = Math.hypot(dx, dy);
    if (distancia < menor) {
      menor = distancia;
      destino = centro;
    }
  }
  if (!destino) return undefined;
  return { x: destino.x - collisionRect.width / 2, y: destino.y - collisionRect.height / 2 };
};

export function CargaManual({ jugadores, zonas, lugares, siembra, alMover, alSortearElResto }: Props) {
  const [arrastrado, setArrastrado] = useState<JugadorDelSorteo | null>(null);
  const sensores = useSensors(
    // Unos píxeles de margen para que un clic no empiece a arrastrar.
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: saltarDeZona }),
  );

  const sinZona = jugadores.filter((j) => !(j.jugadorId in lugares));
  // Solo se marcan los fijos si hay sorteados al lado: si no, son todos.
  const haySorteados = Object.values(lugares).some((l) => l.sorteado);
  const porSortear = sinZona.length > 0 || haySorteados;
  const jugadorDe = (id: UniqueIdentifier) => jugadores.find((j) => j.jugadorId === id);
  const nombreDe = (id: UniqueIdentifier) => jugadorDe(id)?.apellido ?? 'El jugador';
  const numeroDe = (j: JugadorDelSorteo) => siembra.get(j.jugadorId) ?? null;
  const destinoDe = (id: UniqueIdentifier) => {
    const destino = destinoDelId(id);
    return destino ? `el puesto ${destino.puesto + 1} de la zona ${destino.grupo}` : 'los que no tienen zona';
  };

  // Lo que escucha quien usa lector de pantalla.
  const anuncios: Announcements = {
    onDragStart: ({ active }) => `Levantaste a ${nombreDe(active.id)}.`,
    onDragOver: ({ active, over }) =>
      over ? `${nombreDe(active.id)} está sobre ${destinoDe(over.id)}.` : `${nombreDe(active.id)} no está sobre ninguna zona.`,
    onDragEnd: ({ active, over }) =>
      over ? `${nombreDe(active.id)} quedó en ${destinoDe(over.id)}.` : `${nombreDe(active.id)} volvió a su lugar.`,
    onDragCancel: ({ active }) => `Se canceló. ${nombreDe(active.id)} volvió a su lugar.`,
  };

  return (
    <DndContext
      sensors={sensores}
      accessibility={{
        announcements: anuncios,
        screenReaderInstructions: {
          draggable:
            'Para mover a un jugador, apretá espacio. Con las flechas lo llevás de un puesto a otro; con espacio lo dejás y con escape cancelás. Si el puesto tiene a alguien, cambian de lugar.',
        },
      }}
      onDragStart={({ active }) => setArrastrado(jugadorDe(active.id) ?? null)}
      onDragCancel={() => setArrastrado(null)}
      onDragEnd={({ active, over }) => {
        setArrastrado(null);
        if (over) alMover(Number(active.id), destinoDelId(over.id));
      }}
    >
      <div className="flex flex-col gap-4">
        <Lugar id={SIN_ZONA} className="flex flex-col gap-2.5 rounded-tarjeta border border-linea px-[15px] py-[13px]">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-baseline gap-2.5">
              <h3 className="text-[15px] font-semibold">Sin zona</h3>
              <span className="text-xs text-pizarra-500">
                {sinZona.length === 0 ? (
                  'ya están todos ubicados'
                ) : (
                  <>
                    faltan <Numero>{sinZona.length}</Numero>
                  </>
                )}
              </span>
            </div>
            <Boton onClick={alSortearElResto} disabled={!porSortear}>
              {haySorteados ? 'Volver a sortear el resto' : 'Sortear el resto'}
            </Boton>
          </div>
          {sinZona.length === 0 ? (
            <p className="text-sm text-pizarra-500">Arrastrá un jugador hasta acá para sacarlo de su zona.</p>
          ) : (
            <>
              <p className="text-sm text-pizarra-500">
                Arrastrá a un puesto a los que querés ubicar vos: quedan fijos. Al resto lo reparte el sorteo.
              </p>
              <ul className="flex flex-wrap gap-2">
                {sinZona.map((jugador) => (
                  <li key={jugador.jugadorId}>
                    <Ficha jugador={jugador} numero={numeroDe(jugador)} suelta />
                  </li>
                ))}
              </ul>
            </>
          )}
        </Lugar>

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {zonas.map((zona) => (
            <div key={zona.grupo} className="flex flex-col gap-1.5 rounded-tarjeta border border-linea bg-papel px-[15px] py-[13px]">
              <div className="flex items-baseline justify-between gap-2.5 border-b border-linea-suave pb-[7px]">
                <h3 className="text-[15px] font-semibold">Zona {zona.grupo}</h3>
                <span className="text-xs text-pizarra-500">
                  <Numero>{zona.integrantes.length}</Numero> de <Numero>{zona.puestos.length}</Numero>
                </span>
              </div>
              <ul className="flex flex-col">
                {zona.puestos.map((jugador, puesto) => (
                  <li key={puesto}>
                    <Lugar id={idDelPuesto({ grupo: zona.grupo, puesto })} className="rounded-[6px]">
                      {jugador ? (
                        <Ficha
                          jugador={jugador}
                          numero={numeroDe(jugador)}
                          fijo={haySorteados && !lugares[jugador.jugadorId]?.sorteado}
                        />
                      ) : (
                        <span className="flex h-[34px] items-center text-sm text-pizarra-450">libre</span>
                      )}
                    </Lugar>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      <DragOverlay dropAnimation={null}>
        {arrastrado && <Contenido jugador={arrastrado} numero={numeroDe(arrastrado)} levantado />}
      </DragOverlay>
    </DndContext>
  );
}

// Un puesto de una zona, o la lista de los que no tienen zona, que recibe jugadores. Mientras se
// arrastra encima, un contorno noche.
function Lugar({ id, className, children }: { id: string; className: string; children: ReactNode }) {
  const { setNodeRef, isOver, active } = useDroppable({ id });
  const encima = isOver && active !== null;

  return (
    <div ref={setNodeRef} className={`bg-papel ${encima ? 'outline-2 -outline-offset-1 outline-noche' : ''} ${className}`}>
      {children}
    </div>
  );
}

// Un jugador que se puede arrastrar. Suelta: en la lista de los que no tienen zona, como chip.
function Ficha({
  jugador,
  numero,
  suelta = false,
  fijo = false,
}: {
  jugador: JugadorDelSorteo;
  numero: number | null;
  suelta?: boolean;
  fijo?: boolean;
}) {
  const { setNodeRef, attributes, listeners, isDragging } = useDraggable({ id: jugador.jugadorId });

  return (
    <button
      ref={setNodeRef}
      type="button"
      {...attributes}
      {...listeners}
      aria-label={`${jugador.nombre} ${jugador.apellido}${fijo ? ', fijo' : ''}`}
      className={`w-full cursor-grab touch-none text-left focus-visible:outline-2 focus-visible:outline-noche ${isDragging ? 'opacity-40' : ''} ${
        suelta ? 'rounded-control border border-linea px-3 hover:bg-niebla' : 'rounded-[6px]'
      }`}
    >
      <Contenido jugador={jugador} numero={numero} fijo={fijo} />
    </button>
  );
}

function Contenido({
  jugador,
  numero,
  fijo = false,
  levantado = false,
}: {
  jugador: JugadorDelSorteo;
  numero: number | null;
  fijo?: boolean;
  levantado?: boolean;
}) {
  return (
    <span
      className={`flex h-[34px] min-w-0 items-center gap-2.5 ${
        levantado ? 'cursor-grabbing rounded-control border-2 border-noche bg-papel px-3' : ''
      }`}
    >
      <Numero className="w-5 shrink-0 text-xs text-pizarra-450">{numero === null ? '—' : String(numero).padStart(2, '0')}</Numero>
      <NombreJugador jugador={jugador} className={`text-sm ${fijo ? 'font-semibold' : ''}`} />
      {fijo && <span className="ml-auto shrink-0 text-xs text-pizarra-450">fijo</span>}
    </span>
  );
}
