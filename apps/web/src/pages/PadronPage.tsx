import type { DatosCrearJugador, EstadoDelHistorial, ImportacionDelHistorial, JugadorPadron } from '@setpoint/shared';
import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { MensajeError } from '../components/Aviso';
import { Boton } from '../components/Boton';
import { Confirmacion } from '../components/Confirmacion';
import { EncabezadoOrganizador } from '../components/EncabezadoOrganizador';
import { IconoMas } from '../components/IconoMas';
import { leerSesion, type Sesion } from '../features/auth/sesion';
import { useCerrarSesion } from '../features/auth/useCerrarSesion';
import { useSesionInvalida } from '../features/auth/useSesionInvalida';
import { useCircuito } from '../features/circuito/useCircuito';
import { inicialesDeLaCuenta, navegacionOrganizador } from '../features/organizador/encabezado';
import { cuandoSeImporto, ESTADO_DEL_HISTORIAL, loQueCreo } from '../features/importacion/historial';
import { useBorrarImportacion, useHistorialDeImportaciones, useLimpiarImportaciones } from '../features/importacion/useImportacion';
import { PanelJugador, type ErroresJugador } from '../features/padron/PanelJugador';
import { PuntosDelJugador } from '../features/padron/PuntosDelJugador';
import { TablaPadron } from '../features/padron/TablaPadron';
import { useCrearJugador, useDesvincularCuenta, useEditarJugador, usePadron, useReenviarInvitacion, useVisitaPadron } from '../features/padron/usePadron';
import { ErrorApi } from '../lib/api';
import { Esqueleto } from '../components/Esqueleto';
import { ConCifras } from '../components/Numero';

function erroresDe(error: Error | null): ErroresJugador {
  if (!error) return {};
  if (!(error instanceof ErrorApi)) return { general: 'Algo salió mal. Probá de nuevo.' };

  switch (error.codigo) {
    case 'DATOS_INVALIDOS':
      return error.campos._ ? { general: error.campos._ } : { campos: error.campos };
    case 'CATEGORIA_NO_ENCONTRADA':
      return { campos: { categoria: 'Esa categoría ya no existe en tu circuito. Recargá la página.' } };
    case 'JUGADOR_NO_ENCONTRADO':
      return { general: 'Ese jugador ya no está en el padrón. Recargá la página.' };
    case 'EMAIL_EN_OTRO_JUGADOR':
      return { campos: { email: 'Otro jugador del padrón ya tiene este email.' } };
    case 'SIN_CONEXION':
      return { general: 'No pudimos conectarnos. Revisá tu conexión y probá de nuevo.' };
    default:
      return { general: 'No pudimos guardar los cambios. Probá de nuevo en unos minutos.' };
  }
}

export function PadronPage() {
  const sesion = leerSesion();
  if (!sesion) return <Navigate to="/ingresar" replace />;
  return <Padron sesion={sesion} />;
}

function Padron({ sesion }: { sesion: Sesion }) {
  const { slug } = sesion.organizacion;
  const circuito = useCircuito(slug);
  const padron = usePadron(slug);
  // Si no se pudo guardar la visita, el padrón anda igual, sin el filtro "Nuevas".
  const visita = useVisitaPadron(slug);
  // Si no se pudo pedir, la sección no aparece: el padrón anda igual.
  const importaciones = useHistorialDeImportaciones(slug);
  const crear = useCrearJugador(slug);
  const editar = useEditarJugador(slug);
  const desvincular = useDesvincularCuenta(slug);
  const reenviar = useReenviarInvitacion(slug);
  const cerrarSesion = useCerrarSesion();
  const navegar = useNavigate();

  const [editando, setEditando] = useState<JugadorPadron | null>(null);
  // Cambia después de cada alta para vaciar el formulario.
  const [altas, setAltas] = useState(0);
  // Cada clic en «Editar jugador» o «Agregar jugador» lleva el foco a Nombre, ya con el panel
  // rearmado. En pantallas angostas el panel está debajo de la tabla, y el foco hace bajar la
  // página hasta él. Guardar no lo pide: no mueve la pantalla.
  const [pedidosDeFoco, setPedidosDeFoco] = useState(0);
  useEffect(() => {
    if (pedidosDeFoco > 0) document.getElementById('jugador-nombre')?.focus();
  }, [pedidosDeFoco]);

  const sesionInvalida = useSesionInvalida(
    circuito.error ?? padron.error ?? crear.error ?? editar.error ?? desvincular.error,
  );
  const mutacion = editando ? editar : crear;

  function elegir(jugador: JugadorPadron | null) {
    crear.reset();
    editar.reset();
    desvincular.reset();
    reenviar.reset();
    setEditando(jugador);
  }

  function editarJugador(jugador: JugadorPadron) {
    elegir(jugador);
    setPedidosDeFoco((n) => n + 1);
  }

  function agregarJugador() {
    elegir(null);
    setPedidosDeFoco((n) => n + 1);
  }

  function guardar(datos: DatosCrearJugador) {
    desvincular.reset();
    if (editando) {
      editar.mutate({ id: editando.id, datos }, { onSuccess: () => setEditando(null) });
    } else {
      crear.mutate(datos, { onSuccess: () => setAltas((n) => n + 1) });
    }
  }

  function cambiarActivo(activo: boolean) {
    if (!editando) return;
    // El panel sigue abierto con el jugador actualizado, para poder deshacerlo.
    desvincular.reset();
    editar.mutate({ id: editando.id, datos: { activo } }, { onSuccess: (fila) => setEditando(fila) });
  }

  function desvincularCuenta() {
    if (!editando) return;
    editar.reset();
    // Como con la baja, el panel sigue abierto con el jugador actualizado.
    desvincular.mutate(editando.id, { onSuccess: (fila) => setEditando(fila) });
  }

  function reenviarInvitacion() {
    if (editando) reenviar.mutate(editando.id);
  }

  const cargando = !circuito.data || !padron.data;
  const error = circuito.error ?? padron.error;

  return (
    <div className="min-h-screen bg-papel text-noche">
      <EncabezadoOrganizador
        organizacion={circuito.data?.nombre ?? sesion.organizacion.nombre}
        titulo={['Jugadores']}
        navegacion={navegacionOrganizador}
        activo="Jugadores"
        iniciales={inicialesDeLaCuenta(sesion.usuario)}
        alSalir={cerrarSesion}
      />

      <div className="flex flex-wrap items-end justify-between gap-6 px-4 md:px-7 pt-[26px] pb-[18px]">
        <div className="flex flex-col gap-[7px]">
          <h1 className="text-[28px] font-display font-semibold tracking-[-0.02em]">Jugadores</h1>
          <p className="text-[15px] text-pizarra-500">
            Los jugadores de tu circuito. De acá salen las inscripciones, el ranking y el historial.
          </p>
        </div>
        {!cargando && (
          // Desde lg, los dos botones miden juntos lo mismo que el panel de abajo (340 px, la columna de
          // la grilla): uno al lado del otro, del mismo ancho, alineados con sus bordes.
          <div className="flex w-full flex-col-reverse gap-2 sm:w-auto sm:flex-row sm:items-center sm:gap-2.5 lg:grid lg:w-[340px] lg:grid-cols-2 lg:gap-2">
            <Boton className="w-full whitespace-nowrap sm:w-auto lg:w-full lg:px-3" onClick={() => navegar('/padron/importar')}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="size-[15px]" aria-hidden="true">
                <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" />
                <path d="M7 10l5 5 5-5" />
                <path d="M12 15V3" />
              </svg>
              Importar planilla
            </Boton>
            <Boton variante="organizador" className="w-full whitespace-nowrap sm:w-auto lg:w-full lg:px-3" onClick={agregarJugador}>
              <IconoMas className="size-[15px] stroke-[2.2]" />
              Agregar jugador
            </Boton>
          </div>
        )}
      </div>

      {cargando ? (
        <div className="flex flex-col items-start gap-3 px-4 md:px-7">
          {error && !sesionInvalida ? (
            <>
              <p className="text-[15px] text-pizarra-500">No pudimos cargar el padrón.</p>
              <Boton
                onClick={() => {
                  void circuito.refetch();
                  void padron.refetch();
                }}
              >
                Probar de nuevo
              </Boton>
            </>
          ) : (
            <Esqueleto forma="pagina" />
          )}
        </div>
      ) : (
        <>
        <main className="grid items-start gap-[22px] px-4 md:px-7 pb-7 lg:grid-cols-[minmax(0,1fr)_340px]">
          <TablaPadron
            jugadores={padron.data}
            categorias={circuito.data.categorias}
            conRanking={circuito.data.usaRanking}
            seleccionadoId={editando?.id ?? null}
            anterior={visita.data?.anterior}
            slug={slug}
            organizacion={circuito.data.nombre}
            alEditar={editarJugador}
          />

          {/* Fijo al bajar, como en Nuevo torneo: el jugador que se edita puede estar al final de la
              tabla. Si el panel no entra en la pantalla, baja por su cuenta. */}
          <aside className="flex flex-col gap-4 lg:sticky lg:top-[76px] lg:max-h-[calc(100dvh-92px)] lg:overflow-y-auto">
            <PanelJugador
              key={editando ? `jugador-${editando.id}` : `alta-${altas}`}
              categorias={circuito.data.categorias}
              conRanking={circuito.data.usaRanking}
              jugador={editando ?? undefined}
              enviando={mutacion.isPending || desvincular.isPending}
              errores={erroresDe(mutacion.error ?? desvincular.error)}
              alGuardar={guardar}
              alCambiarActivo={cambiarActivo}
              alDesvincular={desvincularCuenta}
              alCancelar={() => elegir(null)}
              alReenviarInvitacion={reenviarInvitacion}
              reenvio={{
                enCurso: reenviar.isPending,
                hecho: reenviar.isSuccess,
                error: reenviar.error ? 'No pudimos mandarla. Probá de nuevo en unos minutos.' : undefined,
              }}
              puntos={
                // Sin ranking, de baja o sin categoría no tiene casilleros (decisión 212).
                editando && circuito.data.usaRanking && editando.activo && editando.categoria ? (
                  <PuntosDelJugador slug={slug} jugador={editando} />
                ) : undefined
              }
            />

            <div className="flex flex-col gap-[9px] rounded-tarjeta border border-linea bg-papel p-[18px]">
              <h2 className="text-sm font-semibold">¿Son muchos?</h2>
              <p className="text-sm leading-normal text-pizarra-500">
                Subí la planilla que ya usás y se cargan todos de una vez, con sus puntos históricos.
              </p>
            </div>
          </aside>
        </main>
        {importaciones.data && importaciones.data.length > 0 && <Importaciones slug={slug} importaciones={importaciones.data} />}
        </>
      )}
    </div>
  );
}

// El estado de una importación, con un color por estado como en el resto de la web: lo que espera una
// decisión en amarillo, lo aplicado en azul, lo confirmado en lona; lo que ya no cuenta, sin relleno. El
// error no va en rojo (decisión 099).
const ESTILO_DEL_ESTADO: Record<EstadoDelHistorial, string> = {
  en_revision: 'border border-amarillo-borde bg-amarillo-fondo text-ambar',
  aplicada: 'bg-azul-fondo text-azul-texto',
  confirmada: 'bg-lona-fondo text-lona-texto',
  deshecha: 'border border-linea text-pizarra-500',
  descartada: 'border border-linea text-pizarra-500',
  con_error: 'border border-noche text-noche',
};

// Las últimas importaciones, para volver a una y deshacerla sin conocer la URL (decisión 171). En el
// celular cada fila pasa a bloque, con el estado y "Abrir" abajo. Las que no dejaron nada en el circuito
// se borran con la X de su fila o todas juntas con «Limpiar el historial»; las confirmadas y aplicadas
// no, porque sin la fila no se podrían deshacer (decisión 203).
const CON_EFECTO: EstadoDelHistorial[] = ['aplicada', 'confirmada'];

function Importaciones({ slug, importaciones }: { slug: string; importaciones: ImportacionDelHistorial[] }) {
  const borrar = useBorrarImportacion(slug);
  const limpiar = useLimpiarImportaciones(slug);
  // La que está en revisión se confirma antes de borrarla: se pierde lo que faltaba revisar.
  const [aBorrar, setABorrar] = useState<ImportacionDelHistorial | null>(null);
  const [limpiando, setLimpiando] = useState(false);
  const borrables = importaciones.filter((i) => !CON_EFECTO.includes(i.estado));
  const quedan = importaciones.length - borrables.length;

  function tocarX(importacion: ImportacionDelHistorial) {
    borrar.reset();
    if (importacion.estado === 'en_revision') setABorrar(importacion);
    else borrar.mutate(importacion.id);
  }

  return (
    <section aria-labelledby="importaciones" className="flex flex-col gap-3 px-4 md:px-7 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="importaciones" className="text-[17px] font-semibold">
          Importaciones
        </h2>
        {borrables.length > 0 && (
          <Boton
            onClick={() => {
              limpiar.reset();
              setLimpiando(true);
            }}
          >
            Limpiar el historial
          </Boton>
        )}
      </div>
      {borrar.isError && !aBorrar && (
        <MensajeError>No pudimos borrar la importación. Recargá la página y probá de nuevo.</MensajeError>
      )}
      <ul className="flex flex-col rounded-tarjeta border border-linea bg-papel">
        {importaciones.map((i) => {
          const creo = loQueCreo(i);
          const seBorra = !CON_EFECTO.includes(i.estado);
          return (
            <li
              key={i.id}
              className="flex flex-col gap-2 border-b border-linea-suave px-4 py-3 last:border-b-0 sm:flex-row sm:items-center sm:gap-4"
            >
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="truncate text-[15px] font-medium" title={i.archivoNombre}>
                  {i.archivoNombre}
                </span>
                <span className="text-sm text-pizarra-500">
                  <ConCifras>{cuandoSeImporto(i.creadoEn)}</ConCifras>
                  {creo && (
                    <>
                      {' · '}
                      <ConCifras>{creo}</ConCifras>
                    </>
                  )}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4 sm:justify-end">
                <span className={`inline-flex h-6 shrink-0 items-center rounded-full px-[9px] text-xs leading-none whitespace-nowrap ${ESTILO_DEL_ESTADO[i.estado]}`}>
                  {ESTADO_DEL_HISTORIAL[i.estado]}
                </span>
                <div className="flex items-center gap-1">
                  <Link
                    to={`/padron/importar?id=${i.id}`}
                    className="rounded-control px-1 text-[15px] font-medium underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-noche"
                  >
                    Abrir
                    <span className="sr-only"> la importación de {i.archivoNombre}</span>
                  </Link>
                  {seBorra ? (
                    <button
                      type="button"
                      onClick={() => tocarX(i)}
                      disabled={borrar.isPending && borrar.variables === i.id}
                      title="Borrar del historial"
                      className="grid size-8 place-items-center rounded-control text-pizarra-500 not-disabled:hover:bg-linea-suave not-disabled:hover:text-noche disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-noche"
                    >
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" className="size-[14px]" aria-hidden="true">
                        <path d="M18 6L6 18M6 6l12 12" />
                      </svg>
                      <span className="sr-only">Borrar la importación de {i.archivoNombre}</span>
                    </button>
                  ) : (
                    // El hueco de la X, para que los «Abrir» queden alineados.
                    <span className="size-8" aria-hidden="true" />
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      <Confirmacion
        abierta={aBorrar !== null}
        titulo="¿Borrar la importación en revisión?"
        consecuencias={[
          <>Se pierde lo que faltaba revisar de {aBorrar?.archivoNombre}. El padrón y el ranking no cambian.</>,
          'Para importarla, vas a tener que subir la planilla otra vez.',
        ]}
        accion="Borrar la importación"
        accionEnCurso="Borrando…"
        enCurso={borrar.isPending}
        error={borrar.isError ? 'No pudimos borrarla. Probá de nuevo.' : undefined}
        alCancelar={() => setABorrar(null)}
        alConfirmar={() => aBorrar && borrar.mutate(aBorrar.id, { onSuccess: () => setABorrar(null) })}
      />
      <Confirmacion
        abierta={limpiando}
        titulo="¿Limpiar el historial de importaciones?"
        consecuencias={[
          'Se borran todas las importaciones en revisión, descartadas, con error y deshechas, también las que no entran en esta lista.',
          quedan > 0
            ? <ConCifras>{quedan === 1 ? 'De esta lista queda 1 confirmada o aplicada, para poder deshacerla.' : `De esta lista quedan ${quedan} confirmadas o aplicadas, para poder deshacerlas.`}</ConCifras>
            : 'Las confirmadas y aplicadas quedan, para poder deshacerlas.',
          'El padrón y el ranking no cambian.',
        ]}
        accion="Limpiar el historial"
        accionEnCurso="Limpiando…"
        enCurso={limpiar.isPending}
        error={limpiar.isError ? 'No pudimos limpiar el historial. Probá de nuevo.' : undefined}
        alCancelar={() => setLimpiando(false)}
        alConfirmar={() => limpiar.mutate(undefined, { onSuccess: () => setLimpiando(false) })}
      />
    </section>
  );
}
