import { buscarPorNombre, estaBuscando, type BajaDelTorneo, type DatosInscripcionManual, type InscripcionDelTorneo, type JugadorPadron } from '@setpoint/shared';
import { MensajeError } from '../../components/Aviso';
import { useEffect, useRef, useState } from 'react';
import { Boton } from '../../components/Boton';
import { Campo } from '../../components/Campo';
import { Chip } from '../../components/Chip';
import { Numero } from '../../components/Numero';
import { soyTitular } from '../auth/sesion';
import { usePadron } from '../padron/usePadron';
import { textoDelError } from './errores';
import { useInscribirAMano } from './useInscripciones';
import { NombreJugador } from '../../components/NombreJugador';

type Medio = DatosInscripcionManual['medio'];

const MEDIOS: { clave: Medio; nombre: string }[] = [
  { clave: 'efectivo', nombre: 'Efectivo' },
  { clave: 'transferencia', nombre: 'Transferencia' },
  { clave: 'otro', nombre: 'Otro' },
];

// El filtro de un torneo suelto: todo el padrón, o los que no tienen categoría.
const TODAS = 'Todas';
const SIN_CATEGORIA = 'Sin categoría';

type Props = {
  slug: string;
  torneoId: number;
  categoria: string;
  suelto: boolean;
  precio: number;
  libres: number;
  inscripciones: InscripcionDelTorneo[];
  bajas: BajaDelTorneo[];
  alCerrar: () => void;
};

// Inscribir a mano a quien pagó por fuera del sistema (estado 5 de inscripciones.html, 05-pagos §8).
// Busca en el padrón de la categoría, o en todo si el torneo es suelto (decisión 089), y al tocar el campo
// muestra la lista entera, con un filtro por categoría en el suelto (decisión 204). Si estaba
// reservando, se confirma su reserva; si no, ocupa un lugar libre, y sin lugares no se abre: la
// organización no se pasa del cupo (decisión 079).
export function InscribirAMano({ slug, torneoId, categoria, suelto, precio, libres, inscripciones, bajas, alCerrar }: Props) {
  const padron = usePadron(slug);
  const inscribir = useInscribirAMano(slug, torneoId);
  const [busqueda, setBusqueda] = useState('');
  // La lista de jugadores debajo del campo (decisión 204): se abre al tocarlo y se cierra al elegir, con
  // Escape o tocando en cualquier otro lado.
  const [abierta, setAbierta] = useState(false);
  const [filtro, setFiltro] = useState(TODAS);
  const [resaltado, setResaltado] = useState(0);
  const contenedor = useRef<HTMLDivElement>(null);
  const lista = useRef<HTMLUListElement>(null);
  const [elegido, setElegido] = useState<JugadorPadron | null>(null);
  const [medio, setMedio] = useState<Medio>('efectivo');
  const [monto, setMonto] = useState(String(precio));

  const pagados = new Set(inscripciones.filter((i) => i.estado === 'pagada').map((i) => i.jugadorId));
  const reservando = new Set(inscripciones.filter((i) => i.estado === 'reservando').map((i) => i.jugadorId));
  const dadosDeBaja = new Set(bajas.map((b) => b.jugadorId));
  // Por qué no se puede elegir a alguien que aparece en la búsqueda.
  const noSePuede = (j: JugadorPadron) => (pagados.has(j.id) ? 'ya inscripto' : dadosDeBaja.has(j.id) ? 'se dio de baja' : null);

  // El padrón de la categoría, o todo si el torneo es suelto, por apellido. En el suelto, las categorías
  // del filtro son las que tiene el padrón.
  const delTorneo = (padron.data ?? [])
    .filter((j) => j.activo && (suelto || j.categoria === categoria))
    .sort((a, b) => a.apellido.localeCompare(b.apellido, 'es') || a.nombre.localeCompare(b.nombre, 'es'));
  const categorias = [...new Set(delTorneo.map((j) => j.categoria).filter((c): c is string => c !== null))].sort((a, b) =>
    a.localeCompare(b, 'es'),
  );
  const filtros = [TODAS, ...categorias, ...(delTorneo.some((j) => j.categoria === null) ? [SIN_CATEGORIA] : [])];
  const filtrados =
    !suelto || filtro === TODAS
      ? delTorneo
      : delTorneo.filter((j) => (filtro === SIN_CATEGORIA ? j.categoria === null : j.categoria === filtro));
  // Escribiendo, la búsqueda de siempre: desde la tercera letra, con errores de tipeo y los escritos tal
  // cual primero (decisión 168). Sin escribir, la lista entera.
  const termino = busqueda.trim();
  const buscando = estaBuscando(termino);
  const candidatos = buscando ? buscarPorNombre(filtrados, termino) : filtrados;
  const visible = abierta && !elegido && padron.data !== undefined;
  const elegibles = candidatos.filter((j) => noSePuede(j) === null);

  // Tocar en cualquier lado fuera del campo y de la lista la cierra.
  useEffect(() => {
    if (!abierta) return;
    function alTocar(evento: PointerEvent) {
      if (!contenedor.current?.contains(evento.target as Node)) setAbierta(false);
    }
    document.addEventListener('pointerdown', alTocar);
    return () => document.removeEventListener('pointerdown', alTocar);
  }, [abierta]);

  // Con las flechas, el resaltado queda a la vista dentro de la lista.
  useEffect(() => {
    lista.current?.querySelector('[data-resaltado="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [resaltado]);

  function abrir() {
    if (elegido) return;
    setAbierta(true);
  }

  function elegir(jugador: JugadorPadron) {
    setElegido(jugador);
    setAbierta(false);
  }

  function alApretarTecla(evento: React.KeyboardEvent<HTMLInputElement>) {
    if (evento.key === 'ArrowDown' || evento.key === 'ArrowUp') {
      evento.preventDefault();
      if (!abierta) return abrir();
      const paso = evento.key === 'ArrowDown' ? 1 : -1;
      setResaltado((r) => Math.min(Math.max(r + paso, 0), Math.max(elegibles.length - 1, 0)));
    } else if (evento.key === 'Enter' && visible && elegibles[resaltado]) {
      evento.preventDefault();
      elegir(elegibles[resaltado]);
    }
  }

  const montoElegido = Number(monto.replace(/\D/g, ''));

  return (
    <section className="flex flex-col gap-4 rounded-tarjeta border-[1.5px] border-noche bg-papel p-[18px]">
      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between gap-2.5">
          <h2 className="text-base font-semibold">Inscribir a mano</h2>
          <button type="button" onClick={alCerrar} className="text-sm text-pizarra-500 hover:text-noche">
            Cancelar
          </button>
        </div>
        <p className="text-sm leading-[1.45] text-pizarra-500">Para quien te pagó en efectivo o por transferencia.</p>
      </div>

      {/* Escape la cierra también con el foco en un filtro, y lo devuelve al campo. */}
      <div
        ref={contenedor}
        className="relative"
        onKeyDown={(evento) => {
          if (evento.key !== 'Escape' || !abierta) return;
          evento.preventDefault();
          setAbierta(false);
          document.getElementById('inscribir-a-mano-jugador')?.focus();
        }}
      >
        <Campo
          id="inscribir-a-mano-jugador"
          autoFocus
          rotulo={suelto ? 'Jugador del padrón' : `Jugador del padrón de ${categoria}`}
          type="search"
          autoComplete="off"
          role="combobox"
          aria-expanded={visible}
          aria-controls="inscribir-a-mano-lista"
          aria-autocomplete="list"
          aria-activedescendant={visible && elegibles[resaltado] ? `inscribir-a-mano-${elegibles[resaltado].id}` : undefined}
          placeholder="Nombre o apellido"
          value={elegido ? `${elegido.nombre} ${elegido.apellido}` : busqueda}
          onClick={abrir}
          onKeyDown={alApretarTecla}
          onChange={(e) => {
            setElegido(null);
            setBusqueda(e.target.value);
            setResaltado(0);
            setAbierta(true);
          }}
        />
        {visible && (
          // Encima del resto del panel, sin sombra: el borde noche la separa (design.md, bordes y no sombras).
          <div className="absolute inset-x-0 top-full z-20 mt-1 overflow-hidden rounded-control border-[1.5px] border-noche bg-papel">
            {suelto && filtros.length > 2 && (
              <div role="group" aria-label="Categoría" className="flex flex-wrap gap-1.5 border-b border-linea-suave p-2.5">
                {filtros.map((f) => (
                  <Chip
                    key={f}
                    activo={filtro === f}
                    className="h-8"
                    onClick={() => {
                      setFiltro(f);
                      setResaltado(0);
                    }}
                  >
                    {f}
                  </Chip>
                ))}
              </div>
            )}
            {candidatos.length > 0 ? (
              // Cinco filas de 44 px a la vista; las demás, con scroll dentro de la lista.
              <ul ref={lista} id="inscribir-a-mano-lista" role="listbox" aria-label="Jugadores" className="max-h-56 overflow-y-auto overscroll-contain">
                {candidatos.map((jugador) => {
                  const motivo = noSePuede(jugador);
                  const resaltada = motivo === null && elegibles[resaltado]?.id === jugador.id;
                  return (
                    <li
                      key={jugador.id}
                      id={`inscribir-a-mano-${jugador.id}`}
                      role="option"
                      aria-selected={resaltada}
                      aria-disabled={motivo !== null}
                      data-resaltado={resaltada}
                      className="border-b border-linea-suave last:border-b-0"
                    >
                      <button
                        type="button"
                        tabIndex={-1}
                        disabled={motivo !== null}
                        onClick={() => elegir(jugador)}
                        className={`flex h-11 w-full items-center justify-between gap-2.5 px-3 text-left text-sm hover:bg-lona-fondo disabled:hover:bg-transparent ${resaltada ? 'bg-lona-fondo' : ''}`}
                      >
                        <NombreJugador jugador={jugador} className={motivo ? 'text-pizarra-450' : 'font-medium'} />
                        <span className="text-[13px] whitespace-nowrap text-pizarra-450">
                          {motivo ?? (suelto ? (jugador.categoria ?? SIN_CATEGORIA) : '')}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="p-3 text-[13px] text-pizarra-500">
                {buscando
                  ? suelto
                    ? 'Nadie en el padrón se llama así.'
                    : `Nadie en el padrón de ${categoria} se llama así.`
                  : suelto && filtro !== TODAS
                    ? 'No hay jugadores en esta categoría.'
                    : 'El padrón está vacío.'}
                {!soyTitular() && ' Los jugadores los carga quien administra el circuito.'}
              </p>
            )}
          </div>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <span className="text-[13px] font-semibold text-pizarra-500">Cómo te pagó</span>
        <div role="group" aria-label="Cómo te pagó" className="flex flex-wrap gap-1.5">
          {MEDIOS.map(({ clave, nombre }) => (
            <Chip key={clave} activo={medio === clave} onClick={() => setMedio(clave)}>
              {nombre}
            </Chip>
          ))}
        </div>
      </div>

      <Campo
        id="inscribir-a-mano-monto"
        rotulo="Monto"
        numerico
        inputMode="numeric"
        value={monto}
        onChange={(e) => setMonto(e.target.value)}
        sufijo="pesos"
      />

      <p className="text-[13px] leading-[1.45] text-pizarra-500">
        {elegido && reservando.has(elegido.id) ? (
          'Está reservando: se confirma su reserva y no ocupa otro lugar.'
        ) : (
          <>
            Queda pagado y ocupa {libres === 1 ? 'el único lugar libre' : <>uno de los <Numero className="text-noche">{libres}</Numero> lugares libres</>}.
            No le llega comprobante: el pago lo recibiste vos.
          </>
        )}
      </p>

      {inscribir.error && <MensajeError>{textoDelError(inscribir.error)}</MensajeError>}

      <Boton
        variante="organizador"
        className="font-semibold"
        disabled={!elegido || inscribir.isPending}
        onClick={() =>
          elegido && inscribir.mutate({ jugadorId: elegido.id, medio, monto: montoElegido }, { onSuccess: alCerrar })
        }
      >
        {inscribir.isPending ? 'Inscribiendo…' : elegido ? `Inscribir a ${elegido.nombre} ${elegido.apellido}` : 'Elegí al jugador'}
      </Boton>
    </section>
  );
}
