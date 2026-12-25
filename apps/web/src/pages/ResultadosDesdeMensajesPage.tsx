import { MAXIMO_TEXTO_MENSAJES, type LecturaDeMensajes, type ResultadoLeido as Leido } from '@setpoint/shared';
import { useState, type FormEvent, type ReactNode } from 'react';
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom';
import { MensajeError } from '../components/Aviso';
import { Boton } from '../components/Boton';
import { Esqueleto } from '../components/Esqueleto';
import { Numero } from '../components/Numero';
import { Tarjeta } from '../components/Tarjeta';
import { leerSesion, type Sesion } from '../features/auth/sesion';
import { useSesionInvalida } from '../features/auth/useSesionInvalida';
import { PasosParaCopiar } from '../features/mensajes/PasosParaCopiar';
import { ResultadoLeido } from '../features/mensajes/ResultadoLeido';
import { useDecidirResultado, useLectura, useLeerMensajes } from '../features/mensajes/useMensajes';
import { textoDelError } from '../features/resultados/resultado';
import { EncabezadoDelTorneo } from '../features/torneos/EncabezadoDelTorneo';
import { ErrorApi } from '../lib/api';

// F19 — Resultados desde los mensajes del grupo (06-ia.md §2, decisión 119). La organización pega
// los mensajes; lo que pasa todos los controles se carga solo, y lo dudoso espera acá, cada uno con
// su motivo. La lectura va en la URL: si se recarga, sigue donde estaba.
export function ResultadosDesdeMensajesPage() {
  const sesion = leerSesion();
  const { id } = useParams();
  if (!sesion) return <Navigate to="/ingresar" replace />;
  return <ResultadosDesdeMensajes sesion={sesion} torneoId={Number(id)} />;
}

function errorDeLectura(error: Error | null) {
  if (!error) return undefined;
  switch (error instanceof ErrorApi ? error.codigo : null) {
    case 'DATOS_INVALIDOS':
      return Object.values((error as ErrorApi).campos)[0] ?? 'Revisá el texto.';
    case 'TORNEO_SIN_PARTIDOS':
      return 'Este torneo todavía no tiene partidos: se arman al confirmar el sorteo de zonas.';
    case 'LIMITE_DE_PEDIDOS_IA':
      return 'Leíste muchos chats en poco tiempo. Esperá un rato y probá de nuevo.';
    case 'TOPE_DE_GASTO_IA':
      return 'Hoy llegaron al tope de uso de la IA. Se renueva solo en unas horas; mientras tanto podés cargar los resultados de a uno.';
    case 'TOPE_TOTAL_DE_GASTO_IA':
      return 'Setpoint llegó a su tope de uso de la IA por hoy. Se renueva solo en unas horas; mientras tanto podés cargar los resultados de a uno.';
    case 'SIN_CONEXION':
      return 'No hay conexión. Probá de nuevo.';
    default:
      return 'No pudimos leer los mensajes. Probá de nuevo en unos minutos.';
  }
}

function Marco({ sesion, torneoId, children }: { sesion: Sesion; torneoId: number; children: ReactNode }) {
  return (
    <div className="min-h-screen bg-papel text-noche md:pl-16">
      <EncabezadoDelTorneo sesion={sesion} torneoId={torneoId} actual="resultados" />
      <div className="flex justify-center px-4 pt-6 pb-10 sm:pt-[34px] md:px-7">
        <div className="flex w-full max-w-[1240px] flex-col gap-5">
          <Link to={`/torneos/${torneoId}/resultados`} className="self-start text-sm font-medium text-pizarra-500 hover:text-noche hover:underline">
            ← Cargar de a un resultado
          </Link>
          {children}
        </div>
      </div>
    </div>
  );
}

function ResultadosDesdeMensajes({ sesion, torneoId }: { sesion: Sesion; torneoId: number }) {
  const slug = sesion.organizacion.slug;
  const [parametros, setParametros] = useSearchParams();
  const idLectura = Number(parametros.get('lectura')) || null;
  const leer = useLeerMensajes(slug, torneoId);
  const lectura = useLectura(slug, torneoId, idLectura);
  useSesionInvalida(leer.error ?? lectura.error);

  function empezarDeNuevo() {
    leer.reset();
    setParametros({});
  }

  let contenido: ReactNode;
  if (idLectura === null) {
    contenido = (
      <PegarMensajes
        enviando={leer.isPending}
        error={errorDeLectura(leer.error)}
        alLeer={(texto) => leer.mutate(texto, { onSuccess: (nueva) => setParametros({ lectura: String(nueva.id) }) })}
      />
    );
  } else if (lectura.data) {
    contenido = <Lectura slug={slug} lectura={lectura.data} alPegarMas={empezarDeNuevo} />;
  } else if (lectura.error) {
    contenido = (
      <div className="flex flex-col items-start gap-3">
        <p className="text-[15px] text-pizarra-500">No pudimos cargar esta lectura.</p>
        <Boton onClick={empezarDeNuevo}>Pegar mensajes</Boton>
      </div>
    );
  } else {
    contenido = <Esqueleto forma="pagina" />;
  }

  return (
    <Marco sesion={sesion} torneoId={torneoId}>
      {contenido}
    </Marco>
  );
}

function PegarMensajes({ enviando, error, alLeer }: { enviando: boolean; error?: string; alLeer: (texto: string) => void }) {
  const [texto, setTexto] = useState('');
  const largo = texto.trim().length;

  function enviar(evento: FormEvent) {
    evento.preventDefault();
    if (largo > 0 && largo <= MAXIMO_TEXTO_MENSAJES) alLeer(texto);
  }

  // Dos tarjetas noche, como la de la ficha (decisión 194): los pasos con íconos y el formulario, con
  // el campo de texto en blanco para que se lea lo que se pega.
  return (
    <div className="flex flex-col gap-5">
      <section aria-labelledby="titulo-mensajes" className="flex flex-col gap-6 rounded-superficie bg-noche px-5 py-6 text-white sm:px-8 sm:py-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <h1 id="titulo-mensajes" className="font-display text-[24px] leading-[1.15] font-semibold tracking-[-0.02em] sm:text-[30px]">
            Cargá los resultados desde los mensajes del grupo
          </h1>
          <span className="inline-flex items-center gap-2 rounded-full border border-borde-noche bg-noche-2 px-3 py-1.5 text-[13px] font-semibold">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="text-lona">
              <path d="M12 3l1.8 4.6L18 9.4l-4.2 1.8L12 16l-1.8-4.8L6 9.4l4.2-1.8z" />
              <path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z" />
            </svg>
            Lo lee la IA
          </span>
        </div>
        <PasosParaCopiar />
      </section>

    <div className="overflow-hidden rounded-superficie bg-noche text-white">
      <form onSubmit={enviar}>
        <div className="flex flex-col gap-2 px-5 pt-6 pb-5 sm:px-8">
          <label htmlFor="mensajes" className="text-[13px] font-semibold text-pizarra-400">
            Mensajes del grupo
          </label>
          <textarea
            id="mensajes"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            rows={12}
            placeholder={'[20/11/26, 18:03] Diego Antileo: Perdí con Sanhueza 46 36\n[20/11/26, 18:40] Lucas Bravo: Le gané a Paz 6-4 3-6 10-8'}
            aria-invalid={largo > MAXIMO_TEXTO_MENSAJES || undefined}
            className="min-h-[220px] resize-y rounded-control border border-borde-campo bg-papel px-3.5 py-3 text-sm leading-relaxed text-noche outline-none placeholder:text-pizarra-450 focus:border-2 focus:border-lona focus:px-[13px] focus:py-[11px] aria-invalid:border-2 aria-invalid:border-white"
          />
          <p className="flex items-center gap-2 text-[13px] text-pizarra-400">
            {largo > MAXIMO_TEXTO_MENSAJES ? (
              'Es demasiado texto: pegá los mensajes de unos días.'
            ) : (
              <>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="5" y="11" width="14" height="10" rx="2" />
                  <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                </svg>
                Los lee un modelo de IA. No se publican.
              </>
            )}
          </p>
        </div>
        <div className="flex flex-col items-stretch gap-3 border-t border-borde-noche px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <div className="min-w-0 sm:flex-1">
            {error ? (
              <MensajeError sobreNoche>{error}</MensajeError>
            ) : enviando ? (
              <p className="text-sm text-pizarra-400">Leyendo los mensajes: tarda unos segundos.</p>
            ) : (
              <p className="flex items-center gap-2 text-sm text-pizarra-400">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
                  <path d="M3 3v5h5" />
                </svg>
                Todo se puede corregir después
              </p>
            )}
          </div>
          {/* Sobre noche, el principal va dado vuelta (decisión 115). */}
          <Boton type="submit" variante="claro" className="font-semibold" disabled={enviando || largo === 0 || largo > MAXIMO_TEXTO_MENSAJES}>
            {enviando ? 'Leyendo…' : 'Leer los mensajes'}
          </Boton>
        </div>
      </form>
    </div>
    </div>
  );
}

const resultados = (n: number) => (n === 1 ? '1 resultado' : `${n} resultados`);

// "Cargamos 7 resultados. Revisá estos 2": una oración por línea.
function titulo(lectura: LecturaDeMensajes): [string, string?] {
  const solos = lectura.resultados.filter((r) => r.estado === 'cargado' && !r.cargadoAMano).length;
  const aRevisar = lectura.resultados.filter((r) => r.estado === 'a_revisar').length;
  if (lectura.resultados.length === 0) return ['No encontramos resultados en estos mensajes'];
  const revisa = aRevisar === 1 ? 'Revisá este' : `Revisá estos ${aRevisar}`;
  if (aRevisar === 0) return [solos > 0 ? `Cargamos ${resultados(solos)}` : 'No quedó nada por revisar'];
  return solos > 0 ? [`Cargamos ${resultados(solos)}.`, revisa] : [`${revisa} ${aRevisar === 1 ? 'resultado' : 'resultados'}`];
}

function Lectura({ slug, lectura, alPegarMas }: { slug: string; lectura: LecturaDeMensajes; alPegarMas: () => void }) {
  const decidir = useDecidirResultado(slug, lectura.torneoId, lectura.id);
  const [enCurso, setEnCurso] = useState<number | null>(null);

  if (lectura.estado === 'ERROR') {
    return (
      <Tarjeta className="flex max-w-[560px] flex-col gap-4 p-[22px]">
        <div className="flex flex-col gap-1.5">
          <h1 className="text-[17px] font-semibold">No pudimos leer estos mensajes</h1>
          <p className="text-[15px] leading-normal text-pizarra-500">No se cargó ningún resultado. Probá de nuevo, o cargalos de a uno.</p>
        </div>
        <Boton variante="organizador" className="self-start" onClick={alPegarMas}>
          Pegar los mensajes de nuevo
        </Boton>
      </Tarjeta>
    );
  }

  const aRevisar = lectura.resultados.filter((r) => r.estado === 'a_revisar');
  const resto = lectura.resultados.filter((r) => r.estado !== 'a_revisar');
  const conResultado = new Set(lectura.resultados.map((r) => r.mensaje)).size;
  const conversacion = lectura.mensajes - conResultado;

  const fila = (leido: Leido) => (
    <ResultadoLeido
      key={leido.n}
      torneoId={lectura.torneoId}
      consuelo={lectura.nombreCuadroConsuelo}
      leido={leido}
      decidiendo={decidir.isPending}
      error={enCurso === leido.n && decidir.error ? textoDelError(decidir.error) : undefined}
      alDecidir={(accion) => {
        setEnCurso(leido.n);
        decidir.mutate({ n: leido.n, accion });
      }}
    />
  );

  return (
    <>
      <div className="flex flex-col gap-2">
        <h1 className="text-[28px] font-display font-semibold tracking-[-0.02em] text-balance">
          {titulo(lectura).map((oracion) => (
            <span key={oracion} className="block">
              {oracion}
            </span>
          ))}
        </h1>
        <p className="text-sm text-pizarra-500">
          <Numero>{lectura.mensajes}</Numero> {lectura.mensajes === 1 ? 'mensaje leído' : 'mensajes leídos'}
          {conversacion > 0 && (
            <>
              {' '}
              · <Numero>{conversacion}</Numero> no {conversacion === 1 ? 'era un resultado' : 'eran resultados'}
            </>
          )}
        </p>
      </div>

      {aRevisar.length > 0 && (
        <section className="flex flex-col gap-2.5">
          <h2 className="text-[17px] font-semibold">
            No pudimos cargarlos solos · <Numero>{aRevisar.length}</Numero>
          </h2>
          <Tarjeta>
            <ul>{aRevisar.map(fila)}</ul>
          </Tarjeta>
        </section>
      )}

      {resto.length > 0 && (
        <section className="flex flex-col gap-2.5">
          <h2 className="text-[17px] font-semibold">
            {aRevisar.length > 0 ? 'Lo demás' : 'Lo que leímos'} · <Numero>{resto.length}</Numero>
          </h2>
          <Tarjeta>
            <ul>{resto.map(fila)}</ul>
          </Tarjeta>
        </section>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <Boton onClick={alPegarMas}>Pegar más mensajes</Boton>
        <p className="text-sm text-pizarra-500">Si algo se cargó mal, corregilo desde Cargar resultado.</p>
      </div>
    </>
  );
}
