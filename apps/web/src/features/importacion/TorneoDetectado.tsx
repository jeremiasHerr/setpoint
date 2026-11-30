import type { TorneoDetectado as DatosDelTorneo, ZonaDetectada as DatosDeZona } from '@setpoint/shared';
import { useState } from 'react';
import { Boton } from '../../components/Boton';
import { Interruptor } from '../../components/Interruptor';
import { ConCifras } from '../../components/Numero';
import { Selector } from '../../components/Selector';
import { Tarjeta } from '../../components/Tarjeta';
import { PanelComoQueda } from '../torneos/PanelComoQueda';
import { ConfigDelTorneo } from './ConfigDelTorneo';
import {
  faltaDelTorneo,
  formatoDelTorneo,
  inicioDeLasZonas,
  sePuedeCrearTorneo,
  type CircuitoDelTorneo,
  type EleccionDeTorneo,
} from './decisiones';
import { OpcionDeJugador } from './OpcionDeJugador';
import { ZonaDetectada } from './ZonaDetectada';

// Una planilla de zonas de un torneo en curso, leída y auditada: se muestra con lo que se va a crear
// (los valores, editables, y los jugadores a confirmar) y, al confirmar la importación, se crea.

const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

// "a, b y c", sin las partes vacías: un conteo en 0 no se nombra.
function enumerar(partes: (string | null)[]) {
  const llenas = partes.filter((p): p is string => p !== null);
  return llenas.length <= 1 ? llenas.join('') : `${llenas.slice(0, -1).join(', ')} y ${llenas.at(-1)}`;
}

function tamanoDeZonas(torneo: DatosDelTorneo) {
  const tamanos = [...new Set(torneo.zonas.map((z) => z.jugadores.length))].sort();
  return tamanos.length === 0 ? '' : ` de ${tamanos.join(' y ')}`;
}

function quePasaConLasZonas({ zonasSeguras, zonasARevisar }: DatosDelTorneo) {
  return [
    zonasSeguras > 0 && plural(zonasSeguras, 'zona entra sola', 'zonas entran solas'),
    zonasARevisar > 0 && `${zonasARevisar} para revisar`,
  ]
    .filter((p) => p !== false)
    .join(' · ');
}

function Problemas({ problemas }: { problemas: string[] }) {
  if (problemas.length === 0) return null;
  return (
    <ul className="flex flex-col gap-1">
      {problemas.map((p) => (
        <li key={p} className="text-[13px] font-medium text-noche">
          <ConCifras>{p}</ConCifras>
        </li>
      ))}
    </ul>
  );
}

// Lleva el foco a un campo, o al primer botón o campo que tenga adentro: así sirve para un campo suelto y
// para un grupo de opciones. Sin movimiento si quien mira pidió menos animación.
function irAlCampo(id: string, bloque: ScrollLogicalPosition = 'center') {
  const el = document.getElementById(id);
  if (!el) return;
  const sinMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  el.scrollIntoView({ behavior: sinMovimiento ? 'auto' : 'smooth', block: bloque });
  const foco = el.matches('button, input, select, textarea') ? el : el.querySelector<HTMLElement>('button, input, select, textarea');
  foco?.focus({ preventScroll: true });
}

// Los primeros candidatos se ven como tarjetas; el resto, en un selector.
const TARJETAS = 3;

type Props = {
  torneo: DatosDelTorneo;
  eleccion: EleccionDeTorneo;
  // Cómo llama el circuito a su cuadro consuelo.
  nombreConsuelo: string;
  circuito: CircuitoDelTorneo;
  alCambiar: (cambio: Partial<EleccionDeTorneo>) => void;
};

export function TorneoDetectado({ torneo, eleccion, nombreConsuelo, circuito, alCambiar }: Props) {
  const idDelTorneo = `torneo-${torneo.hojaId}`;
  // En la compu, las zonas para revisar empiezan abiertas; en el celular, todas plegadas.
  const [abiertas, setAbiertas] = useState<Set<number>>(() => {
    const enLaCompu = window.matchMedia('(min-width: 768px)').matches;
    return new Set(enLaCompu ? torneo.zonas.flatMap((z, i) => (z.estado === 'para_revisar' ? [i] : [])) : []);
  });
  const [soloMarcado, setSoloMarcado] = useState(false);
  // Los jugadores que marcó «Son todos nuevos», para poder volver a elegirlos.
  const [enBloque, setEnBloque] = useState<string[]>([]);

  const titulo = [torneo.edicion ?? (torneo.titulo || torneo.archivoNombre), torneo.categoria].filter(Boolean).join(' · ');
  const numeroDe = (zona: DatosDeZona) => torneo.zonas.indexOf(zona) + 1;
  const paraRevisar = torneo.zonas.filter((z) => z.estado === 'para_revisar');
  const solas = torneo.zonas.filter((z) => z.estado === 'segura');
  const seCrea = eleccion.crear && sePuedeCrearTorneo(torneo, eleccion);
  const { vinculados, nuevos, aRevisar } = torneo.jugadoresDelTorneo;
  const falta = seCrea ? faltaDelTorneo(torneo, eleccion) : [];
  const sinElegir = aRevisar.filter((j) => eleccion.jugadores[j.clave] === undefined);
  const marcados = enBloque.filter((clave) => eleccion.jugadores[clave] === 'nuevo');

  function alternar(zona: number) {
    setAbiertas((antes) => {
      const ahora = new Set(antes);
      if (!ahora.delete(zona)) ahora.add(zona);
      return ahora;
    });
  }

  // La pastilla lleva a la zona y la abre.
  function irALaZona(zona: number) {
    setAbiertas((antes) => new Set(antes).add(zona));
    requestAnimationFrame(() => irAlCampo(`${idDelTorneo}-zona-${zona}`, 'start'));
  }

  function elegir(clave: string, valor: 'nuevo' | number | undefined) {
    const resto = { ...eleccion.jugadores };
    delete resto[clave];
    alCambiar({ jugadores: valor === undefined ? resto : { ...resto, [clave]: valor } });
  }

  function sonTodosNuevos() {
    alCambiar({ jugadores: { ...eleccion.jugadores, ...Object.fromEntries(sinElegir.map((j) => [j.clave, 'nuevo' as const])) } });
    setEnBloque((antes) => [...antes, ...sinElegir.map((j) => j.clave)]);
  }

  function volverAElegir() {
    const resto = { ...eleccion.jugadores };
    for (const clave of marcados) delete resto[clave];
    alCambiar({ jugadores: resto });
    setEnBloque([]);
  }

  if (torneo.error) {
    return (
      <Tarjeta className="flex flex-col gap-2.5 p-[18px]">
        <h3 className="text-[17px] font-semibold">
          <ConCifras>{titulo}</ConCifras>
        </h3>
        <p className="text-sm text-pizarra-500">{torneo.archivoNombre}</p>
        <p className="text-[15px] font-medium">No pudimos leer este torneo: {torneo.error}</p>
        <Problemas problemas={torneo.problemas} />
      </Tarjeta>
    );
  }

  const formato = formatoDelTorneo(torneo, eleccion);
  const zonasEnOrden = [...paraRevisar, ...solas];

  return (
    <Tarjeta className="flex flex-col gap-4 p-[18px]">
      <div className="flex flex-col gap-1">
        <h3 className="text-[17px] font-semibold">
          <ConCifras>{titulo}</ConCifras>
        </h3>
        <p className="text-sm text-pizarra-700">
          <ConCifras>
            {`${plural(torneo.cantidadDeZonas, 'zona', 'zonas')}${tamanoDeZonas(torneo)} · ${plural(torneo.jugadores, 'jugador', 'jugadores')} · ${torneo.jugados} de ${torneo.partidos} partidos jugados`}
          </ConCifras>
        </p>
        {(torneo.etapa || torneo.categoria) && (
          <p className="text-[13px] text-pizarra-500">
            {[
              torneo.etapa && `Torneo del calendario: ${torneo.etapa}${torneo.etapaExiste ? '' : ' (no está en tu circuito)'}`,
              torneo.categoria && `Categoría: ${torneo.categoria}${torneo.categoriaExiste ? '' : ' (no está en tu circuito)'}`,
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
        )}
        {torneo.mejoresTerceros && <p className="text-[13px] text-pizarra-700">Trae la tabla de mejores terceros</p>}
        <p className="text-sm font-medium">
          <ConCifras>{quePasaConLasZonas(torneo)}</ConCifras>
        </p>
      </div>

      {/* Todo lo que falta para crearlo, no solo lo primero: cada punto lleva al campo. */}
      {falta.length > 0 && (
        <section aria-label="Antes de crearlo" className="flex flex-col gap-1 rounded-control border border-noche px-3.5 py-3">
          <h4 className="text-[15px] font-semibold">Antes de crearlo</h4>
          <ul className="flex flex-col">
            {falta.map((f) => (
              <li key={f.campo}>
                <button
                  type="button"
                  onClick={() => irAlCampo(f.campo)}
                  className="min-h-11 rounded-control py-1 text-left text-[15px] underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-noche"
                >
                  <ConCifras>{f.texto}</ConCifras>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* La configuración y, al lado en la compu y debajo en el celular, cómo quedan los cuadros. */}
      <div className={seCrea ? 'grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start' : ''}>
        <ConfigDelTorneo
          torneo={torneo}
          eleccion={eleccion}
          nombreConsuelo={nombreConsuelo}
          circuito={circuito}
          formato={formato}
          alCambiar={alCambiar}
        />
        {seCrea && (
          <PanelComoQueda
            formato={formato}
            tieneComplementaria={eleccion.tieneComplementaria}
            nombreConsuelo={nombreConsuelo}
            fechaInicio={inicioDeLasZonas(eleccion)}
            variasCategorias={false}
            puntosCampeon={circuito.usaRanking && (torneo.etapa ?? eleccion.etapa) ? circuito.puntosCampeon : null}
          />
        )}
      </div>

      {/* Sin crearlo, la tarjeta queda atenuada: se puede seguir leyendo lo que traía la planilla. */}
      <div className={`flex flex-col gap-4 ${seCrea ? '' : 'opacity-60'}`}>
        {seCrea && (
          <p className="text-sm text-pizarra-700">
            <ConCifras>
              {`${enumerar([
                vinculados > 0 ? `${plural(vinculados, 'jugador ya está', 'jugadores ya están')} en tu padrón` : null,
                nuevos > 0 ? plural(nuevos, vinculados > 0 ? 'se da de alta' : 'jugador se da de alta', vinculados > 0 ? 'se dan de alta' : 'jugadores se dan de alta') : null,
                aRevisar.length > 0 ? `${aRevisar.length} para confirmar` : null,
              ])}.`}
            </ConCifras>
          </p>
        )}

        {seCrea && aRevisar.length > 0 && (
          <section className="flex flex-col gap-3" aria-label="Jugadores para confirmar">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h4 className="text-[15px] font-semibold">Jugadores para confirmar</h4>
              <div className="flex flex-wrap gap-2">
                {aRevisar.length > 1 && sinElegir.length > 0 && <Boton onClick={sonTodosNuevos}>Son todos nuevos</Boton>}
                {marcados.length > 0 && <Boton onClick={volverAElegir}>Volver a elegir</Boton>}
              </div>
            </div>
            <ul className="flex flex-col gap-5">
              {aRevisar.map((j) => {
                const elegido = eleccion.jugadores[j.clave];
                const enTarjetas = j.candidatos.slice(0, TARJETAS);
                const otros = j.candidatos.slice(TARJETAS);
                const otroElegido = typeof elegido === 'number' && otros.some((c) => c.id === elegido) ? elegido : '';
                return (
                  <li key={j.clave}>
                    <fieldset id={`${idDelTorneo}-jugador-${j.clave}`} className="flex min-w-0 flex-col gap-2.5">
                      <legend className="mb-2.5 text-[15px] font-medium">
                        <ConCifras>{`${j.enLaPlanilla} · zona ${j.zona}`}</ConCifras>
                      </legend>
                      <p className="text-[13px] text-pizarra-500">{j.motivo}</p>
                      <div className="flex flex-wrap gap-3">
                        {enTarjetas.map((c) => (
                          <OpcionDeJugador
                            key={c.id}
                            elegida={elegido === c.id}
                            onClick={() => elegir(j.clave, c.id)}
                            titulo={`${c.nombre} ${c.apellido}`}
                            detalle={
                              <ConCifras>
                                {[c.categoria ?? 'sin categoría', c.ultimoTorneo ?? 'sin torneos pagos', c.puntos !== null ? `${c.puntos} pts` : null]
                                  .filter(Boolean)
                                  .join(' · ')}
                              </ConCifras>
                            }
                          />
                        ))}
                        <OpcionDeJugador
                          elegida={elegido === 'nuevo'}
                          onClick={() => elegir(j.clave, 'nuevo')}
                          titulo="Es un jugador nuevo"
                          detalle={`se da de alta como ${j.enLaPlanilla}`}
                        />
                      </div>
                      {otros.length > 0 && (
                        <Selector
                          id={`${idDelTorneo}-otro-${j.clave}`}
                          rotulo="O elegí otro del padrón"
                          className="max-w-[360px]"
                          value={otroElegido}
                          onChange={(e) => elegir(j.clave, Number(e.target.value) || undefined)}
                        >
                          <option value="">Elegí un jugador</option>
                          {otros.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.apellido}, {c.nombre}
                              {c.categoria ? ` · ${c.categoria}` : ''}
                            </option>
                          ))}
                        </Selector>
                      )}
                    </fieldset>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        <Problemas problemas={torneo.problemas} />

        {/* Todas las zonas de un vistazo: cada pastilla lleva a su matriz y la abre. */}
        <section className="flex flex-col gap-3" aria-label="Zonas">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h4 className="text-[15px] font-semibold">Zonas</h4>
            {paraRevisar.length > 0 && (
              <div className="flex items-center gap-2.5 md:hidden">
                <span id={`${idDelTorneo}-solo-marcado`} className="text-sm font-medium">
                  Ver solo lo marcado
                </span>
                <Interruptor encendido={soloMarcado} alCambiar={setSoloMarcado} aria-labelledby={`${idDelTorneo}-solo-marcado`} />
              </div>
            )}
          </div>
          <ul className="flex flex-wrap gap-2">
            {zonasEnOrden.map((z) => {
              const i = torneo.zonas.indexOf(z);
              const letra = z.letra ?? String(i + 1);
              const revisar = z.estado === 'para_revisar';
              return (
                <li key={i}>
                  <button
                    type="button"
                    onClick={() => irALaZona(i)}
                    className={`inline-flex h-[34px] items-center rounded-control border px-[13px] text-sm hover:bg-linea-suave focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-noche ${
                      revisar ? 'border-noche bg-niebla font-semibold' : 'border-linea bg-papel font-medium text-pizarra-700'
                    }`}
                  >
                    <ConCifras>{revisar ? `${letra} · para revisar` : `${letra} · ${z.jugados} de ${z.partidos} · entra sola`}</ConCifras>
                  </button>
                </li>
              );
            })}
          </ul>

          {zonasEnOrden.map((z) => {
            const i = torneo.zonas.indexOf(z);
            const letra = z.letra ?? String(i + 1);
            const { noSePudieron, noSeJugaron } = torneo.partidosSinResultado;
            return (
              <ZonaDetectada
                key={i}
                id={`${idDelTorneo}-zona-${i}`}
                zona={z}
                numero={numeroDe(z)}
                abierta={abiertas.has(i)}
                alAlternar={() => alternar(i)}
                sinResultado={[...noSePudieron, ...noSeJugaron].filter((p) => p.zona === letra)}
                soloMarcado={soloMarcado}
              />
            );
          })}
        </section>
      </div>
    </Tarjeta>
  );
}
