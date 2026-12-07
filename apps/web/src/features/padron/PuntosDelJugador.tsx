import type { CasilleroDelJugador, JugadorPadron } from '@setpoint/shared';
import { useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { MensajeError } from '../../components/Aviso';
import { Boton } from '../../components/Boton';
import { Esqueleto } from '../../components/Esqueleto';
import { ConCifras, Numero } from '../../components/Numero';
import { ErrorApi } from '../../lib/api';
import { anioCorto } from '../importacion/final';
import { useCorregirCasillero, usePuntosDelJugador } from './usePadron';

type Props = {
  slug: string;
  jugador: JugadorPadron;
};

function deDonde(c: CasilleroDelJugador) {
  switch (c.origen) {
    case 'planilla':
      return 'De la planilla';
    case 'a_mano':
      return c.antes === null ? 'Corregido a mano. Estaba vacío' : `Corregido a mano. Antes, ${c.antes}`;
    case 'torneo':
      return `De ${c.torneo}. Se corrige desde su resultado`;
    case 'vacio':
      return c.corregible ? 'Vacío' : `No jugó ${c.torneo}`;
  }
}

function mensajeDe(error: Error | null) {
  if (!error) return null;
  if (error instanceof ErrorApi) {
    if (error.campos.puntos) return error.campos.puntos;
    if (error.codigo === 'CASILLERO_DE_TORNEO') return 'Ya es de un torneo jugado en Setpoint: se corrige desde su resultado.';
  }
  return 'No pudimos guardar los puntos. Probá de nuevo.';
}

// Los casilleros del jugador en el panel de Jugadores, para corregir lo que vino mal de la planilla
// (decisión 212). Se corrige de a uno; los de un torneo jugado en Setpoint, desde su resultado.
// Vive dentro del formulario del panel: Enter guarda el casillero y no el jugador.
export function PuntosDelJugador({ slug, jugador }: Props) {
  const puntos = usePuntosDelJugador(slug, jugador.id);
  const corregir = useCorregirCasillero(slug, jugador.id);
  const [editando, setEditando] = useState<number | null>(null);
  const [valor, setValor] = useState('');
  const [faltaValor, setFaltaValor] = useState(false);
  const focoAlVolver = useRef<number | null>(null);

  function abrir(c: CasilleroDelJugador) {
    corregir.reset();
    setFaltaValor(false);
    setValor(c.puntos === null ? '' : String(c.puntos));
    setEditando(c.etapaId);
  }

  // Al cerrar, el foco vuelve al botón del casillero, como estaba antes de abrirlo. El botón no está
  // mientras se edita: lo enfoca su ref cuando vuelve a aparecer.
  function cerrar(etapaId: number) {
    focoAlVolver.current = etapaId;
    setEditando(null);
  }

  function guardar(etapaId: number) {
    if (valor.trim() === '') {
      setFaltaValor(true);
      return;
    }
    corregir.mutate({ etapaId, puntos: Number(valor) }, { onSuccess: () => cerrar(etapaId) });
  }

  function alTeclear(evento: KeyboardEvent<HTMLInputElement>, etapaId: number) {
    if (evento.key === 'Enter') {
      evento.preventDefault();
      guardar(etapaId);
    } else if (evento.key === 'Escape') {
      evento.preventDefault();
      cerrar(etapaId);
    }
  }

  function alEscribir(evento: FormEvent<HTMLInputElement>) {
    setFaltaValor(false);
    setValor(evento.currentTarget.value.replace(/\D/g, '').slice(0, 4));
  }

  if (puntos.isPending) return <Esqueleto forma="bloque" />;
  if (puntos.isError) return <MensajeError>No pudimos traer sus puntos. Probá de nuevo en un rato.</MensajeError>;

  const { categoria, total, casilleros } = puntos.data;
  const error = faltaValor ? 'Escribí los puntos. Para dejarlo vacío, poné 0.' : mensajeDe(corregir.error);

  return (
    <section aria-labelledby="puntos-del-jugador" className="flex flex-col gap-3 border-t border-linea pt-4">
      <div className="flex items-baseline justify-between gap-3">
        <h3 id="puntos-del-jugador" className="text-[15px] font-semibold">
          Puntos en {categoria}
        </h3>
        <Numero className="text-[15px] font-semibold">{total}</Numero>
      </div>
      <p className="text-[13px] leading-[1.45] text-pizarra-450">
        Un casillero corregido vale hasta que ese torneo del calendario se juegue en Setpoint.
      </p>

      {casilleros.length === 0 ? (
        <p className="text-[13px] leading-[1.45] text-pizarra-500">El circuito todavía no tiene torneos del calendario.</p>
      ) : (
        <ul className="flex flex-col">
          {casilleros.map((c) => {
            const abierto = editando === c.etapaId;
            const nombre = `${c.etapa} ${anioCorto(c.anio)}`;
            return (
              <li key={c.etapaId} className="flex flex-col gap-0.5 border-t border-linea-suave py-2 first:border-t-0 first:pt-0">
                <div className={`flex items-center justify-between gap-3 ${abierto ? 'min-h-10' : ''}`}>
                  <span className="text-[15px] font-medium">
                    {c.etapa} <Numero className="text-pizarra-450">{anioCorto(c.anio)}</Numero>
                  </span>
                  {abierto ? (
                    <input
                      type="text"
                      inputMode="numeric"
                      autoFocus
                      aria-label={`Puntos de ${nombre}`}
                      aria-invalid={error ? true : undefined}
                      aria-describedby={error ? 'casillero-error' : undefined}
                      value={valor}
                      onChange={alEscribir}
                      onKeyDown={(e) => alTeclear(e, c.etapaId)}
                      disabled={corregir.isPending}
                      className="h-10 w-20 rounded-control border-2 border-noche bg-papel px-3 text-right font-mono text-[15px] text-noche tabular-nums outline-none"
                    />
                  ) : (
                    <Numero className={`text-[15px] ${c.puntos === null ? 'text-pizarra-450' : 'text-noche'}`}>{c.puntos ?? '—'}</Numero>
                  )}
                </div>

                <div className="flex items-baseline justify-between gap-3">
                  <ConCifras className="text-[13px] leading-[1.45] text-pizarra-450">{deDonde(c)}</ConCifras>
                  {c.corregible && !abierto && (
                    <button
                      ref={(boton) => {
                        if (boton && focoAlVolver.current === c.etapaId) {
                          focoAlVolver.current = null;
                          boton.focus();
                        }
                      }}
                      type="button"
                      onClick={() => abrir(c)}
                      aria-label={`${c.puntos === null ? 'Cargar' : 'Corregir'} los puntos de ${nombre}`}
                      className="shrink-0 rounded-[4px] text-[13px] font-medium text-noche underline underline-offset-[3px] hover:text-pizarra-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-noche"
                    >
                      {c.puntos === null ? 'Cargar' : 'Corregir'}
                    </button>
                  )}
                </div>

                {abierto && (
                  <div className="flex flex-col gap-2 pt-1">
                    <MensajeError id="casillero-error">{error}</MensajeError>
                    <div className="flex items-center gap-4">
                      <Boton variante="principal" className="h-9" disabled={corregir.isPending} onClick={() => guardar(c.etapaId)}>
                        {corregir.isPending ? 'Guardando…' : 'Guardar los puntos'}
                      </Boton>
                      <button
                        type="button"
                        onClick={() => cerrar(c.etapaId)}
                        disabled={corregir.isPending}
                        className="rounded-[4px] text-sm font-medium text-noche hover:text-pizarra-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-noche"
                      >
                        Cancelar
                      </button>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
