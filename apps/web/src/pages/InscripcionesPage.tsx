import {
  coincideConLaBusqueda,
  estaBuscando,
  MINIMO_POR_ZONA,
  type InscripcionesDelTorneo,
} from '@setpoint/shared';
import { useState, type ReactNode } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { Boton } from '../components/Boton';
import { BotonBajarExcel } from '../components/BotonBajarExcel';
import { Chip } from '../components/Chip';
import { Confirmacion } from '../components/Confirmacion';
import { Numero } from '../components/Numero';
import { leerSesion, type Sesion } from '../features/auth/sesion';
import { useSesionInvalida } from '../features/auth/useSesionInvalida';
import { BarraDeLugares } from '../features/inscripciones/BarraDeLugares';
import { Conciliacion } from '../features/inscripciones/Conciliacion';
import { Devoluciones } from '../features/inscripciones/Devoluciones';
import { InscribirAMano } from '../features/inscripciones/InscribirAMano';
import { ResumenListaDeEspera } from '../features/inscripciones/ResumenListaDeEspera';
import { TablaBajas } from '../features/inscripciones/TablaBajas';
import { TablaInscriptos } from '../features/inscripciones/TablaInscriptos';
import { TablaListaDeEspera } from '../features/inscripciones/TablaListaDeEspera';
import { TablaSolicitudes } from '../features/inscripciones/TablaSolicitudes';
import { useCerrarInscripcion, useInscripciones } from '../features/inscripciones/useInscripciones';
import { diaConSemana, hoy } from '../features/torneos/texto';
import { EncabezadoDelTorneo } from '../features/torneos/EncabezadoDelTorneo';
import { ErrorApi } from '../lib/api';
import { Esqueleto } from '../components/Esqueleto';

// Inscripciones de una categoría (F13): quiénes ocupan el cupo, la lista de espera, las bajas y la
// conciliación; cerrar la inscripción, dar de baja, inscribir a mano y recordar el pago.
// docs/pantallas/organizador/inscripciones.html
export function InscripcionesPage() {
  const sesion = leerSesion();
  const { id } = useParams();
  if (!sesion) return <Navigate to="/ingresar" replace />;
  return <CargarInscripciones sesion={sesion} id={Number(id)} />;
}

function CargarInscripciones({ sesion, id }: { sesion: Sesion; id: number }) {
  const inscripciones = useInscripciones(sesion.organizacion.slug, id);
  const sesionInvalida = useSesionInvalida(inscripciones.error);
  const navegar = useNavigate();

  if (inscripciones.data) return <Inscripciones sesion={sesion} datos={inscripciones.data} />;

  const noExiste = inscripciones.error?.message === 'TORNEO_NO_ENCONTRADO';

  return (
    <div className="min-h-screen bg-papel text-noche md:pl-16">
      <EncabezadoDelTorneo sesion={sesion} torneoId={id} actual="inscripciones" />
      <div className="flex flex-col items-start gap-3 px-4 md:px-7 pt-[26px]">
        {noExiste ? (
          <>
            <p className="text-[15px] text-pizarra-500">No encontramos ese torneo.</p>
            <Boton onClick={() => navegar('/inicio')}>Volver al inicio</Boton>
          </>
        ) : inscripciones.error && !sesionInvalida ? (
          <>
            <p className="text-[15px] text-pizarra-500">No pudimos cargar las inscripciones.</p>
            <Boton onClick={() => void inscripciones.refetch()}>Probar de nuevo</Boton>
          </>
        ) : (
          <Esqueleto forma="pagina" />
        )}
      </div>
    </div>
  );
}

// "cierra el viernes 26"
function textoDelCierre({ estado, cierreInscripcion }: InscripcionesDelTorneo) {
  if (estado === 'borrador') return 'todavía no se publicó';
  if (estado !== 'publicado') return 'inscripción cerrada';
  if (cierreInscripcion === null) return 'sin fecha de cierre';
  if (cierreInscripcion === hoy()) return 'cierra hoy';
  return cierreInscripcion > hoy()
    ? `cierra el ${diaConSemana(cierreInscripcion)}`
    : `la fecha de cierre era el ${diaConSemana(cierreInscripcion)}`;
}

// "Con aprobación · cierra el viernes 26". El nombre del torneo ya está en la franja de arriba.
function bajada(datos: InscripcionesDelTorneo) {
  const texto = [datos.modoInscripcion === 'con_aprobacion' && 'con aprobación', textoDelCierre(datos)].filter(Boolean).join(' · ');
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

// Lo que pasa al cerrar, dicho antes de que pase. Una vez cerrada, quiénes entran al sorteo.
function QuePasaAlCerrar({ datos, pagados, reservando }: { datos: InscripcionesDelTorneo; pagados: number; reservando: number }) {
  const reservas =
    reservando === 1 ? (
      'La reserva sin pagar'
    ) : (
      <>
        Las <Numero>{reservando}</Numero> reservas sin pagar
      </>
    );

  if (datos.estado === 'borrador') {
    return <p className="text-sm text-pizarra-500">La inscripción se abre cuando publiques el torneo.</p>;
  }

  if (datos.estado === 'publicado' && !datos.alcanzanParaLasZonas) {
    return (
      <p className="text-sm text-pizarra-700">
        Para armar <Numero>{datos.cantidadGrupos}</Numero> {datos.cantidadGrupos === 1 ? 'zona' : 'zonas'} hacen falta al menos{' '}
        <Numero>{datos.cantidadGrupos * MINIMO_POR_ZONA}</Numero> inscriptos que hayan pagado, y hay <Numero>{pagados}</Numero>.
        {datos.cantidadGrupos > 1 ? (
          <>
            {' '}
            Para poder cerrar, esperá a que paguen más o{' '}
            <Link to={`/torneos/${datos.convocatoriaId}`} state={{ desde: datos.torneoId }} className="underline">
              bajá la cantidad de zonas del torneo
            </Link>
            .
          </>
        ) : (
          ' Para poder cerrar, esperá a que paguen más.'
        )}
      </p>
    );
  }

  if (datos.estado === 'publicado') {
    return (
      <p className="text-sm text-pizarra-500">
        Al cerrar, nadie más se puede inscribir y la categoría queda lista para sortear.
        {reservando > 0 && <> {reservas} {reservando === 1 ? 'no entra' : 'no entran'} al sorteo.</>}
      </p>
    );
  }

  if (datos.sorteoConfirmado) return <p className="text-sm text-pizarra-500">Las zonas ya se sortearon.</p>;

  if (datos.estado === 'inscripciones_cerradas') {
    return (
      <p className="text-sm text-pizarra-500">
        Entran al sorteo los <Numero>{pagados}</Numero> que pagaron.
        {reservando > 0 && <> {reservas} {reservando === 1 ? 'queda' : 'quedan'} afuera.</>}
      </p>
    );
  }

  return null;
}

// Lo que dice la confirmación de "Cerrar inscripciones" (decisión 096).
function alCerrarLaInscripcion(datos: InscripcionesDelTorneo, pagados: number, reservando: number): ReactNode[] {
  const solicitudes = datos.solicitudes.length;
  return [
    pagados === 1 ? (
      'Entra al sorteo el único que pagó.'
    ) : (
      <>
        Entran al sorteo los <Numero>{pagados}</Numero> que pagaron.
      </>
    ),
    reservando > 0 &&
      (reservando === 1 ? (
        'La reserva sin pagar no entra al sorteo.'
      ) : (
        <>
          Las <Numero>{reservando}</Numero> reservas sin pagar no entran al sorteo.
        </>
      )),
    solicitudes > 0 &&
      (solicitudes === 1 ? (
        'La solicitud sin aprobar o sin pagar se cierra.'
      ) : (
        <>
          Las <Numero>{solicitudes}</Numero> solicitudes sin aprobar o sin pagar se cierran.
        </>
      )),
    'Nadie más se puede inscribir desde el link.',
    'El torneo ya no se puede editar.',
  ].filter(Boolean);
}

function textoDeError(error: Error): ReactNode {
  const codigo = error instanceof ErrorApi ? error.codigo : '';
  switch (codigo) {
    case 'INSCRIPTOS_INSUFICIENTES':
      return 'Los que pagaron no alcanzan para las zonas del torneo.';
    case 'INSCRIPCION_NO_ABIERTA':
      return 'La inscripción ya estaba cerrada.';
    case 'SIN_CONEXION':
      return 'No hay conexión. Probá de nuevo.';
    default:
      return 'No se pudo cerrar. Probá de nuevo.';
  }
}

type Pestana = 'confirmados' | 'reservando' | 'espera' | 'bajas' | 'solicitudes';

// Si su nombre se parece a lo que se busca (decisiones 146 y 168). Con menos de 3 letras, todos.
const coincide = (termino: string) => (fila: { nombre: string; apellido: string }) => coincideConLaBusqueda(fila, termino);

function Inscripciones({ sesion, datos }: { sesion: Sesion; datos: InscripcionesDelTorneo }) {
  const slug = sesion.organizacion.slug;
  const cerrar = useCerrarInscripcion(slug, datos.torneoId);
  useSesionInvalida(cerrar.error);
  const navegar = useNavigate();

  // Con aprobación, las solicitudes van en su propia pestaña; abre en ella si hay alguna para resolver.
  const conAprobacion = datos.modoInscripcion === 'con_aprobacion';
  const [pestana, setPestana] = useState<Pestana>(() =>
    datos.solicitudes.some((s) => s.estado === 'solicitada') ? 'solicitudes' : 'confirmados',
  );
  const [busqueda, setBusqueda] = useState('');
  const [aMano, setAMano] = useState(false);
  const [cerrando, setCerrando] = useState(false);

  const confirmados = datos.inscripciones.filter((i) => i.estado === 'pagada');
  const reservas = datos.inscripciones.filter((i) => i.estado === 'reservando');
  const pagados = confirmados.length;
  const reservando = reservas.length;
  const irAlSorteo = () => navegar(`/torneos/${datos.torneoId}/sorteo`);
  const termino = busqueda.trim();
  const primeroEnEspera = datos.listaDeEspera[0] ?? null;
  const hayAlguien = datos.inscripciones.length + datos.listaDeEspera.length + datos.bajas.length > 0;
  // Sin lugares no se inscribe a mano: la organización no se pasa del cupo (decisión 079).
  const sinLugares = datos.libres === 0;

  return (
    <div className="flex min-h-screen flex-col bg-papel text-noche md:pl-16">
      <EncabezadoDelTorneo sesion={sesion} torneoId={datos.torneoId} actual="inscripciones" />

      <div className="flex flex-wrap items-end justify-between gap-6 px-4 md:px-7 pt-[26px] pb-5">
        <div className="flex flex-col gap-[7px]">
          <h1 className="text-[28px] font-display font-semibold tracking-[-0.02em]">Inscripciones</h1>
          <p className="text-[15px] text-pizarra-500">{bajada(datos)}</p>
        </div>

        <div className="flex w-full flex-col gap-1.5 sm:w-auto sm:items-end">
          <div className="flex w-full flex-col-reverse gap-2 sm:w-auto sm:flex-row sm:flex-wrap sm:gap-[9px]">
            {hayAlguien && (
              <BotonBajarExcel
                ruta={`/api/organizaciones/${slug}/torneos/${datos.torneoId}/inscripciones/excel`}
                nombre={`Inscriptos ${datos.nombre.replace(' · ', ' ')}`}
                className="w-full sm:w-auto"
              />
            )}
            {datos.sePuedeModificar && (
              <Boton onClick={() => setAMano(true)} disabled={sinLugares || aMano} className="w-full text-sm sm:w-auto">
                Inscribir a mano
              </Boton>
            )}
            {datos.estado === 'publicado' && (
              <Boton
                variante="organizador"
                className="w-full font-semibold sm:w-auto"
                disabled={!datos.alcanzanParaLasZonas}
                aria-haspopup="dialog"
                onClick={() => setCerrando(true)}
              >
                Cerrar inscripciones
              </Boton>
            )}
            {datos.estado === 'inscripciones_cerradas' && !datos.sorteoConfirmado && (
              <Boton variante="organizador" className="w-full font-semibold sm:w-auto" onClick={irAlSorteo}>
                Sortear zonas
              </Boton>
            )}
            {datos.sorteoConfirmado && (
              <Boton onClick={irAlSorteo} className="w-full sm:w-auto">
                Ver zonas
              </Boton>
            )}
          </div>
          {datos.sePuedeModificar && sinLugares && (
            <p className="text-[13px] text-pizarra-500">No quedan lugares para inscribir a mano.</p>
          )}
        </div>
      </div>

      <main className="flex flex-col gap-[22px] px-4 md:px-7 pb-7">
        <section className="flex flex-col gap-3">
          <BarraDeLugares
            cupo={datos.cupo}
            pagados={pagados}
            reservando={reservando}
            solicitudes={conAprobacion ? datos.solicitudes.length : undefined}
            enEspera={datos.tieneListaEspera ? datos.listaDeEspera.length : undefined}
          />
          <QuePasaAlCerrar datos={datos} pagados={pagados} reservando={reservando} />
        </section>

        {/* La columna de la derecha va al costado desde 1280, como en la referencia: en una notebook de
            1024 la tabla necesita el ancho para los nombres. */}
        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
          <section className="flex min-w-0 flex-col gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <div role="group" aria-label="Qué inscripciones ver" className="flex flex-wrap items-center gap-1.5">
                <Chip activo={pestana === 'confirmados'} onClick={() => setPestana('confirmados')} className="gap-1.5">
                  Confirmados <Numero>{pagados}</Numero>
                </Chip>
                <Chip activo={pestana === 'reservando'} onClick={() => setPestana('reservando')} className="gap-1.5">
                  Reservando <Numero>{reservando}</Numero>
                </Chip>
                {conAprobacion && (
                  <Chip activo={pestana === 'solicitudes'} onClick={() => setPestana('solicitudes')} className="gap-1.5">
                    Solicitudes <Numero>{datos.solicitudes.length}</Numero>
                  </Chip>
                )}
                {datos.tieneListaEspera && (
                  <Chip activo={pestana === 'espera'} onClick={() => setPestana('espera')} className="gap-1.5">
                    Lista de espera <Numero>{datos.listaDeEspera.length}</Numero>
                  </Chip>
                )}
                <Chip activo={pestana === 'bajas'} onClick={() => setPestana('bajas')} className="gap-1.5">
                  Bajas <Numero>{datos.bajas.length}</Numero>
                </Chip>
              </div>
              <label className="flex h-[34px] w-full items-center gap-2 rounded-control border border-linea bg-papel px-[13px] text-sm text-pizarra-500 focus-within:border-noche sm:ml-auto sm:w-auto">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden>
                  <circle cx="11" cy="11" r="6.5" />
                  <path d="M16 16l4.5 4.5" />
                </svg>
                <input
                  type="search"
                  aria-label="Buscar por nombre o apellido"
                  placeholder="Nombre o apellido"
                  autoComplete="off"
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                  className="min-w-0 flex-1 bg-transparent text-noche outline-none placeholder:text-pizarra-500 sm:w-40 sm:flex-none"
                />
              </label>
            </div>

            {pestana === 'confirmados' && (
              <TablaInscriptos
                slug={slug}
                torneoId={datos.torneoId}
                inscripciones={confirmados.filter(coincide(termino))}
                sePuedeDarDeBaja={datos.sePuedeModificar}
                primeroEnEspera={primeroEnEspera}
                horasReserva={datos.horasReservaListaEspera}
                vacio={estaBuscando(termino) ? 'Nadie con ese nombre.' : 'Todavía no pagó nadie.'}
                pie={
                  datos.sePuedeModificar
                    ? 'Se puede dar de baja hasta que se confirma el sorteo de zonas. Después, quien no juega pierde sus partidos por W.O. desde el tablero.'
                    : undefined
                }
              />
            )}
            {pestana === 'reservando' && (
              <TablaInscriptos
                slug={slug}
                torneoId={datos.torneoId}
                inscripciones={reservas.filter(coincide(termino))}
                sePuedeDarDeBaja={false}
                primeroEnEspera={primeroEnEspera}
                horasReserva={datos.horasReservaListaEspera}
                vacio={estaBuscando(termino) ? 'Nadie con ese nombre.' : 'Nadie está pagando ahora.'}
                pie={'"Recordarle" le manda otra vez el link para pagar. Si la reserva vence, el lugar pasa al primero de la lista de espera.'}
              />
            )}
            {pestana === 'solicitudes' && (
              <TablaSolicitudes
                slug={slug}
                torneoId={datos.torneoId}
                solicitudes={datos.solicitudes.filter(coincide(termino))}
                abierta={datos.estado === 'publicado'}
              />
            )}
            {pestana === 'espera' && (
              <TablaListaDeEspera
                listaDeEspera={datos.listaDeEspera.filter(coincide(termino))}
                horasReserva={datos.horasReservaListaEspera}
              />
            )}
            {pestana === 'bajas' && (
              <TablaBajas slug={slug} torneoId={datos.torneoId} bajas={datos.bajas.filter(coincide(termino))} />
            )}
          </section>

          <aside className="flex flex-col gap-4">
            {aMano && !sinLugares && (
              <InscribirAMano
                slug={slug}
                torneoId={datos.torneoId}
                categoria={datos.categoria}
                suelto={datos.suelto}
                precio={datos.precio}
                libres={datos.libres}
                inscripciones={datos.inscripciones}
                bajas={datos.bajas}
                alCerrar={() => setAMano(false)}
              />
            )}
            {datos.tieneListaEspera && !(aMano && !sinLugares) && (
              <ResumenListaDeEspera listaDeEspera={datos.listaDeEspera} horasReserva={datos.horasReservaListaEspera} />
            )}
            <Devoluciones slug={slug} torneoId={datos.torneoId} bajas={datos.bajas} />
            <Conciliacion conciliacion={datos.conciliacion} />
          </aside>
        </div>
      </main>

      <Confirmacion
        abierta={cerrando}
        titulo={`Cerrar la inscripción de ${datos.categoria}`}
        consecuencias={alCerrarLaInscripcion(datos, pagados, reservando)}
        accion="Cerrar inscripciones"
        accionEnCurso="Cerrando…"
        enCurso={cerrar.isPending}
        error={cerrar.error && textoDeError(cerrar.error)}
        alCancelar={() => {
          cerrar.reset();
          setCerrando(false);
        }}
        alConfirmar={() => cerrar.mutate(undefined, { onSuccess: () => setCerrando(false) })}
      />
    </div>
  );
}
