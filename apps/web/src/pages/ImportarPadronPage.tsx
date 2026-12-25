import type {
  DecisionImportacion,
  FilaPropuesta,
  HojaImportada,
  Importacion,
  JugadorPadron,
  ResultadoConfirmacion,
  ResultadoDeshacer,
  TorneoDetectado as DatosDelTorneo,
} from '@setpoint/shared';
import { nombreCuadroConsuelo } from '@setpoint/shared';
import { Fragment, useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { Aviso, MensajeError } from '../components/Aviso';
import { Boton, BotonLink } from '../components/Boton';
import { Campo } from '../components/Campo';
import { EncabezadoOrganizador } from '../components/EncabezadoOrganizador';
import { Migas } from '../components/Migas';
import { Esqueleto } from '../components/Esqueleto';
import { ConCifras, Numero } from '../components/Numero';
import { Tarjeta } from '../components/Tarjeta';
import { leerSesion, type Sesion } from '../features/auth/sesion';
import { useCerrarSesion } from '../features/auth/useCerrarSesion';
import { useSesionInvalida } from '../features/auth/useSesionInvalida';
import { useCircuito } from '../features/circuito/useCircuito';
import {
  aConfigDeTorneos,
  casillerosLeidos,
  claveDe,
  creaConTorneos,
  acomodarLasOtrasHojas,
  decisionesIniciales,
  decisionSegura,
  eleccionDe,
  hojasLeidas,
  loQueFaltaDeLosTorneos,
  necesitaRevision,
  problemasPorFila,
  queSeImporta,
  soloZonas,
  textoDeArchivoRepetido,
  torneosACrear,
  type CircuitoDelTorneo,
  type Decisiones,
  type EleccionDeTorneo,
  type EleccionesDeTorneos,
} from '../features/importacion/decisiones';
import { BotonCopiarLink } from '../features/inicio/BotonCopiarLink';
import { DeshacerImportacion } from '../features/importacion/DeshacerImportacion';
import { CompararConElPdf } from '../features/importacion/CompararConElPdf';
import { FinalConRanking } from '../features/importacion/FinalConRanking';
import { FinalDelTorneo } from '../features/importacion/FinalDelTorneo';
import { terminoConPuntos, tituloDelFinal } from '../features/importacion/final';
import { terminoConTorneos, tituloDelFinalDelTorneo, torneosDelFinal } from '../features/importacion/final-del-torneo';
import { fechaLimite } from '../features/importacion/historial';
import { EstadoProcesando } from '../features/importacion/EstadoProcesando';
import { COLUMNAS, FilaImportacion, SOLO_COMPU } from '../features/importacion/FilaImportacion';
import { FormularioSubida, type Subida } from '../features/importacion/FormularioSubida';
import { LoQueSeCrea } from '../features/importacion/LoQueSeCrea';
import { PieConfirmar } from '../features/importacion/PieConfirmar';
import { TorneoDetectado } from '../features/importacion/TorneoDetectado';
import { ResumenImportacion } from '../features/importacion/ResumenImportacion';
import {
  useAplicarImportacion,
  useConfirmarImportacion,
  useDescartarImportacion,
  useImportacion,
  useLeerHojaSalteada,
  useSubirPlanilla,
} from '../features/importacion/useImportacion';
import { inicialesDeLaCuenta, navegacionDe } from '../features/organizador/encabezado';
import { usePadron } from '../features/padron/usePadron';
import { laVisita } from '../features/padron/vinculacion';
import { ErrorApi } from '../lib/api';

function errorDeSubida(error: Error | null) {
  if (!error) return undefined;
  switch (error instanceof ErrorApi ? error.codigo : null) {
    case 'ARCHIVO_INVALIDO':
      return 'Ese archivo no es una planilla. Subí un .xlsx, .xls, .csv o un PDF, o pegá el ranking como texto.';
    case 'ARCHIVO_MUY_GRANDE':
      return 'Una de las planillas pesa más de 2 MB. ¿Seguro que es el ranking?';
    case 'DEMASIADOS_ARCHIVOS':
      return 'Subí hasta 10 archivos por vez.';
    case 'ARCHIVO_REPETIDO':
      return textoDeArchivoRepetido(error instanceof ErrorApi ? (error.campos.archivo ?? '') : '');
    case 'CATEGORIA_NO_ENCONTRADA':
      return 'Esa categoría ya no existe en tu circuito. Recargá la página.';
    case 'LIMITE_DE_PEDIDOS_IA':
      return 'Subiste muchas planillas en poco tiempo. Esperá un rato y probá de nuevo.';
    case 'TOPE_DE_GASTO_IA':
      return 'Hoy llegaron al tope de uso de la IA. Se renueva solo en unas horas; mientras tanto podés cargar jugadores a mano.';
    case 'TOPE_TOTAL_DE_GASTO_IA':
      return 'Setpoint llegó a su tope de uso de la IA por hoy. Se renueva solo en unas horas; mientras tanto podés cargar jugadores a mano.';
    case 'SIN_CONEXION':
      return 'No pudimos conectarnos. Revisá tu conexión y probá de nuevo.';
    default:
      return 'No pudimos leer la planilla. Probá de nuevo en unos minutos.';
  }
}

function errorDeLeerIgual(error: Error | null) {
  if (!error) return undefined;
  switch (error instanceof ErrorApi ? error.codigo : null) {
    case 'IMPORTACION_NO_PENDIENTE':
    case 'HOJA_NO_SALTEADA':
      return 'Esta importación ya se confirmó o se descartó, o esa planilla ya se leyó. Recargá la página.';
    default:
      return errorDeSubida(error);
  }
}

function errorDeConfirmacion(error: Error | null) {
  if (!error) return undefined;
  switch (error instanceof ErrorApi ? error.codigo : null) {
    case 'DATOS_INVALIDOS':
      return 'Hay filas vinculadas dos veces al mismo jugador, en la misma hoja o en dos, a alguien que ya no está en el padrón, o falta elegir algo de un torneo. Revisalo.';
    case 'TORNEO_NO_SE_PUEDE_CREAR':
      return 'Uno de los torneos ya no se puede crear. Recargá la página para ver el motivo.';
    case 'IMPORTACION_NO_PENDIENTE':
      return 'Esta importación ya se aplicó, se confirmó o se descartó. Recargá la página.';
    case 'SIN_CONEXION':
      return 'No pudimos conectarnos. Revisá tu conexión y probá de nuevo.';
    default:
      return 'No pudimos guardar la importación. Probá de nuevo en unos minutos.';
  }
}

export function ImportarPadronPage() {
  const sesion = leerSesion();
  if (!sesion) return <Navigate to="/ingresar" replace />;
  return <ImportarPadron sesion={sesion} />;
}

function ImportarPadron({ sesion }: { sesion: Sesion }) {
  const { slug } = sesion.organizacion;
  // El id va en la URL: si se recarga la página, la revisión sigue donde estaba.
  const [parametros, setParametros] = useSearchParams();
  const id = Number(parametros.get('id')) || null;

  const circuito = useCircuito(slug);
  const padron = usePadron(slug);
  const subir = useSubirPlanilla(slug);
  const importacion = useImportacion(slug, id);
  const [archivoSubiendo, setArchivoSubiendo] = useState('');
  const [archivosSubidos, setArchivosSubidos] = useState<File[]>([]);
  // Lo que respondieron la confirmación y deshacer, para el mensaje final. Si se recarga, se pierde.
  const [confirmada, setConfirmada] = useState<ResultadoConfirmacion>();
  const [deshecha, setDeshecha] = useState<ResultadoDeshacer>();
  // Si se llegó al final importando o confirmando en esta visita: las marcas del resumen se llenan.
  const [recienAplicada, setRecienAplicada] = useState(false);
  // Lo que se eligió de cada torneo de las planillas de zonas, por hoja. Vive acá porque se pregunta en
  // una etapa y se confirma en otra.
  const [elecciones, setElecciones] = useState<EleccionesDeTorneos>({});
  const cerrarSesion = useCerrarSesion();
  const torneos: PropsTorneos = {
    elecciones,
    nombreConsuelo: nombreCuadroConsuelo(circuito.data?.nombreCuadroConsuelo),
    circuito: {
      categorias: circuito.data?.categorias ?? [],
      etapas: circuito.data?.etapas ?? [],
      usaRanking: circuito.data?.usaRanking ?? false,
      puntosCampeon: circuito.data?.puntos.campeon ?? 0,
    },
    alCambiar: (torneo, cambio) => setElecciones((e) => ({ ...e, [torneo.hojaId]: { ...eleccionDe(torneo, e), ...cambio } })),
  };

  const sesionInvalida = useSesionInvalida(circuito.error ?? padron.error ?? importacion.error ?? subir.error);

  function subirPlanilla({ archivos, texto }: Subida, categoria: string | null) {
    setArchivosSubidos(archivos);
    setArchivoSubiendo(texto ? 'el texto pegado' : archivos.length === 1 ? archivos[0].name : `${archivos.length} archivos`);
    subir.mutate({ archivos, texto, categoria }, { onSuccess: (nueva) => setParametros({ id: String(nueva.id) }) });
  }

  function empezarDeNuevo() {
    subir.reset();
    setConfirmada(undefined);
    setDeshecha(undefined);
    setRecienAplicada(false);
    setElecciones({});
    setParametros({});
  }

  const enRevision = importacion.data?.estado === 'PROCESADO';
  // Los estados de una sola tarjeta (subir, leer, cómo terminó) van en una columna centrada, con las migas y
  // el título alineados a la tarjeta. La revisión usa todo el ancho.
  const conPuntos = !!importacion.data && terminoConPuntos(importacion.data);
  const conTorneos = !!importacion.data && terminoConTorneos(importacion.data);
  // Los dos finales que se comprueban contra el archivo (decisiones 208 y 209).
  const final = conPuntos || conTorneos;
  const angosto = subir.isPending || id === null || (!!importacion.data && !!padron.data && !enRevision && !final);

  let contenido;
  if (subir.isPending) {
    contenido = (
      <main className="px-4 md:px-7 pb-7">
        <EstadoProcesando archivo={archivoSubiendo} archivos={archivosSubidos} />
      </main>
    );
  } else if (id === null) {
    contenido = circuito.data ? (
      <main className="px-4 md:px-7 pb-7">
        <FormularioSubida
          para={queSeImporta(undefined, parametros.get('para'))}
          categorias={circuito.data.categorias}
          enviando={subir.isPending}
          error={errorDeSubida(subir.error)}
          alSubir={subirPlanilla}
        />
      </main>
    ) : (
      <Cargando error={!!circuito.error && !sesionInvalida} />
    );
  } else if (!importacion.data || !padron.data) {
    contenido = <Cargando error={!!(importacion.error ?? padron.error) && !sesionInvalida} />;
  } else if (importacion.data.estado === 'PROCESADO') {
    contenido = soloZonas(importacion.data) ? (
      <SoloTorneos key={importacion.data.id} slug={slug} importacion={importacion.data} torneos={torneos} alDescartar={empezarDeNuevo} alConfirmar={setConfirmada} />
    ) : importacion.data.aplicadaEn ? (
      <RevisarDudosas
        // Al aplicar cambia de modo: las decisiones arrancan de nuevo, solo para lo que quedó.
        key={`${importacion.data.id}-revisar`}
        slug={slug}
        importacion={importacion.data}
        padron={padron.data}
        torneos={torneos}
        alConfirmar={setConfirmada}
        alDeshacer={setDeshecha}
      />
    ) : (
      <AntesDeImportar
        key={importacion.data.id}
        slug={slug}
        importacion={importacion.data}
        torneos={torneos}
        alDescartar={empezarDeNuevo}
        alAplicar={() => setRecienAplicada(true)}
      />
    );
  } else {
    contenido = (
      <Final
        slug={slug}
        importacion={importacion.data}
        confirmada={confirmada}
        // Se llega importando: al leer, si todo coincide y no hay nada que preguntar, se importa solo.
        animar={subir.isSuccess || !!confirmada || recienAplicada}
        deshecha={deshecha}
        alDeshacer={setDeshecha}
        alSubirOtro={empezarDeNuevo}
      />
    );
  }

  const queImporta = queSeImporta(importacion.data, parametros.get('para'));
  const esTorneo = queImporta === 'torneo';

  return (
    <div className="flex min-h-screen flex-col bg-papel text-noche">
      <EncabezadoOrganizador
        organizacion={circuito.data?.nombre ?? sesion.organizacion.nombre}
        titulo={esTorneo ? ['Importar un torneo', 'Inicio'] : ['Importar planilla', 'Jugadores']}
        navegacion={navegacionDe(sesion)}
        activo={esTorneo ? 'Inicio' : 'Jugadores'}
        iniciales={inicialesDeLaCuenta(sesion.usuario)}
        alSalir={cerrarSesion}
      />

      <div className={angosto ? 'mx-auto w-full max-w-[616px]' : 'contents'}>
      <div className="flex flex-col gap-2 px-4 md:px-7 pt-[26px] pb-5">
        <Migas anteriores={esTorneo ? [{ etiqueta: 'Inicio', ruta: '/inicio' }] : [{ etiqueta: 'Jugadores', ruta: '/padron' }]}>
          {esTorneo ? 'Importar un torneo que ya empezó' : 'Importar planilla'}
        </Migas>
        <h1 className={`${final ? 'max-w-[44ch]' : 'max-w-[24ch]'} text-[28px] font-display font-semibold tracking-[-0.02em] text-balance`}>
          {enRevision && importacion.data
            ? tituloDeRevision(importacion.data)
            : conPuntos && importacion.data
              ? tituloDelFinal(importacion.data)
              : conTorneos && importacion.data
                ? tituloDelFinalDelTorneo(importacion.data)
                : esTorneo
                ? 'Importar un torneo que ya empezó'
                : 'Importar planilla'}
        </h1>
        {final && importacion.data && (
          <p className="text-[15px] text-pizarra-500">
            {importacion.data.archivoNombre} ·{' '}
            <ConCifras>{laVisita(importacion.data.confirmadaEn ?? importacion.data.aplicadaEn ?? importacion.data.creadoEn)}</ConCifras>
          </p>
        )}
        {enRevision && importacion.data && (
          <div className="flex items-center gap-2.5">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="text-pizarra-500" aria-hidden="true">
              <path d="M6 3h8l4 4v14H6z" />
              <path d="M14 3v4h4" />
            </svg>
            <span className="text-sm text-pizarra-500">
              {importacion.data.archivoNombre} ·{' '}
              {soloZonas(importacion.data)
                ? `${importacion.data.torneos.length === 1 ? '1 torneo leído' : `${importacion.data.torneos.length} torneos leídos`}`
                : leidos(importacion.data.hojas.reduce((suma, h) => suma + h.propuesta.length, 0))}
            </span>
          </div>
        )}
      </div>

      {contenido}
      </div>
    </div>
  );
}

const jugadores = (n: number) => (n === 1 ? '1 jugador' : `${n} jugadores`);
const leidos = (n: number) => `${jugadores(n)} ${n === 1 ? 'leído' : 'leídos'}`;

// Las filas de las hojas leídas que ya se importaron, y las que quedan por decidir.
function filasDe(importacion: Importacion) {
  const filas = hojasLeidas(importacion).flatMap((h) => h.propuesta);
  return { importadas: filas.filter((f) => f.aplicada), pendientes: filas.filter(necesitaRevision) };
}

// "Importamos 74 jugadores. Revisá estos 3" (decisión 118). Antes de importar, la revisión de siempre.
function tituloDeRevision(importacion: Importacion) {
  if (soloZonas(importacion)) return importacion.torneos.length === 1 ? 'Revisá el torneo leído' : 'Revisá los torneos leídos';
  if (!importacion.aplicadaEn) return 'Revisá la importación';
  const { importadas, pendientes } = filasDe(importacion);
  if (importadas.length > 0) {
    const revisa = pendientes.length === 1 ? 'Revisá este' : `Revisá estos ${pendientes.length}`;
    return `Importamos ${jugadores(importadas.length)}. ${revisa}`;
  }
  return pendientes.length === 1 ? 'Revisá este jugador' : `Revisá estos ${pendientes.length} jugadores`;
}

function Cargando({ error }: { error: boolean }) {
  return (
    <div className="px-4 md:px-7">
      {error ? (
        <p className="text-[15px] text-pizarra-500">No pudimos cargar la importación. Recargá la página.</p>
      ) : (
        <Esqueleto />
      )}
    </div>
  );
}

// Cómo se nombra una hoja en la revisión: su categoría o, si no la dice, su archivo y su hoja.
const nombreDeHoja = (h: HojaImportada) => h.categoria ?? [h.archivoNombre, h.hoja].filter(Boolean).join(' · ');

function HojasConError({ importacion }: { importacion: Importacion }) {
  const conError = importacion.hojas.filter((h) => h.estado === 'ERROR');
  if (conError.length === 0) return null;
  return (
    <div className="flex flex-col gap-1.5 rounded-tarjeta border border-linea bg-papel px-[18px] py-4 text-[15px]">
      <p className="font-semibold">
        {conError.length === 1 ? 'Una planilla no se pudo leer y queda afuera' : `${conError.length} planillas no se pudieron leer y quedan afuera`}
      </p>
      {conError.map((h) => (
        <p key={h.id} className="text-sm text-pizarra-700">
          <span className="font-medium">{nombreDeHoja(h)}</span> · {h.error}
        </p>
      ))}
    </div>
  );
}

// "ranking.xlsx" o, si el archivo tiene varias hojas, "ranking.xlsx (hoja Tercera)".
const dondeEsta = ({ archivoNombre, hoja }: { archivoNombre: string; hoja: string }) => (hoja ? `${archivoNombre} (hoja ${hoja})` : archivoNombre);

// Una hoja que parece la misma planilla que otra del lote no se leyó con IA (decisión 167): un aviso por
// hoja, con la opción de leerla igual si no lo es.
function HojasSalteadas({ slug, importacion }: { slug: string; importacion: Importacion }) {
  const leer = useLeerHojaSalteada(slug, importacion.id);
  const salteadas = importacion.hojas.filter((h) => h.estado === 'PENDIENTE' && h.igualA);
  if (salteadas.length === 0) return null;
  return (
    <div className="flex flex-col gap-2.5">
      {salteadas.map((h) => (
        <Aviso key={h.id}>
          {dondeEsta(h)} parece la misma planilla que {dondeEsta(h.igualA!)}: no la leímos
          <span className="mt-2.5 flex">
            <Boton onClick={() => leer.mutate(h.id)} disabled={leer.isPending}>
              {leer.isPending && leer.variables === h.id ? 'Leyendo…' : 'Leerla igual'}
            </Boton>
          </span>
        </Aviso>
      ))}
      <MensajeError>{errorDeLeerIgual(leer.error)}</MensajeError>
    </div>
  );
}

// Lo que eligió la organización de cada torneo de las planillas de zonas, y cómo lo cambia.
type PropsTorneos = {
  elecciones: EleccionesDeTorneos;
  // Cómo llama el circuito a su cuadro consuelo.
  nombreConsuelo: string;
  circuito: CircuitoDelTorneo;
  alCambiar: (torneo: DatosDelTorneo, cambio: Partial<EleccionDeTorneo>) => void;
};

// Lo primero que falta para crear los torneos, para el pie: el resto está en la caja de cada torneo.
const primeraFalta = (importacion: Importacion, elecciones: EleccionesDeTorneos) => loQueFaltaDeLosTorneos(importacion, elecciones)[0]?.pie ?? null;

// "el torneo" o "los 2 torneos".
const losTorneos = (n: number) => (n === 1 ? 'el torneo' : `los ${n} torneos`);

// Los torneos leídos de las planillas de zonas, con lo que se va a crear de cada uno.
function TorneosEnJuego({ importacion, torneos }: { importacion: Importacion; torneos: PropsTorneos }) {
  if (importacion.torneos.length === 0) return null;
  return (
    <section className="flex flex-col gap-2.5">
      <h2 className="text-[17px] font-semibold">Torneos en juego</h2>
      {importacion.torneos.map((t) => (
        <TorneoDetectado
          key={t.hojaId}
          torneo={t}
          eleccion={eleccionDe(t, torneos.elecciones)}
          nombreConsuelo={torneos.nombreConsuelo}
          circuito={torneos.circuito}
          alCambiar={(cambio) => torneos.alCambiar(t, cambio)}
        />
      ))}
    </section>
  );
}

type PropsSoloTorneos = PropsAntes & { torneos: PropsTorneos; alConfirmar: (resultado: ResultadoConfirmacion) => void };

// Un lote de solo zonas: no hay filas que importar, solo torneos que crear.
function SoloTorneos({ slug, importacion, torneos, alDescartar, alConfirmar }: PropsSoloTorneos) {
  const descartar = useDescartarImportacion(slug, importacion.id);
  const confirmar = useConfirmarImportacion(slug, importacion.id);
  const aCrear = torneosACrear(importacion, torneos.elecciones);
  const falta = primeraFalta(importacion, torneos.elecciones);
  const enviando = descartar.isPending || confirmar.isPending;

  return (
    <>
      <main className="flex flex-1 flex-col gap-5 px-4 md:px-7 pb-7">
        <HojasConError importacion={importacion} />
        <LoQueSeCrea crea={creaConTorneos({ categorias: [], etapas: [], ranking: false }, aCrear)} torneos={aCrear} />
        <TorneosEnJuego importacion={importacion} torneos={torneos} />
      </main>
      <PieConfirmar
        titulo={aCrear.length === 0 ? 'No hay nada que confirmar todavía' : 'Todavía no se guardó nada'}
        detalle={
          aCrear.length === 0
            ? 'Ningún torneo se puede crear: mirá el motivo en cada uno, o activá el que quieras crear.'
            : falta ?? `Se crea ${losTorneos(aCrear.length)} con sus inscriptos, zonas y partidos.`
        }
        accion={aCrear.length === 0 ? undefined : aCrear.length === 1 ? 'Crear el torneo' : `Crear los ${aCrear.length} torneos`}
        enviando={enviando}
        falta={falta !== null}
        error={errorDeConfirmacion(confirmar.error)}
        secundario={
          <Boton grande onClick={() => descartar.mutate(undefined, { onSuccess: alDescartar })} disabled={enviando}>
            Descartar
          </Boton>
        }
        alConfirmar={() => confirmar.mutate({ decisiones: [], torneos: aConfigDeTorneos(importacion, torneos.elecciones) }, { onSuccess: alConfirmar })}
      />
    </>
  );
}

type PropsAntes = {
  slug: string;
  importacion: Importacion;
  alDescartar: () => void;
  torneos: PropsTorneos;
  // Para que el final sepa que se llegó importando (decisión 208).
  alAplicar?: () => void;
};

// La única pregunta antes de importar (decisión 118): lo que se crea en el circuito y la categoría de
// las hojas que no la dicen. Al confirmarla se importa lo seguro, y lo dudoso queda para después.
function AntesDeImportar({ slug, importacion, torneos, alDescartar, alAplicar }: PropsAntes) {
  const aplicar = useAplicarImportacion(slug, importacion.id);
  const descartar = useDescartarImportacion(slug, importacion.id);

  const leidas = hojasLeidas(importacion);
  const todas = leidas.flatMap((h) => h.propuesta);
  const seguras = todas.filter((f) => f.revisar === null);
  const conteos = {
    existentes: seguras.filter((f) => f.coincideCon !== null).length,
    nuevos: seguras.filter((f) => f.coincideCon === null).length,
    aRevisar: todas.length - seguras.length,
  };
  // Las hojas que no decían su categoría y no se eligió al subir: se elige acá (decisión 011).
  const sinCategoria = leidas.filter((h) => h.categoria === null);
  const [categorias, setCategorias] = useState<Record<string, string>>({});
  const falta = sinCategoria.some((h) => !categorias[h.id]?.trim());
  const unaCategoria = new Set(leidas.map((h) => h.categoria)).size === 1 ? leidas[0]?.categoria ?? null : null;
  const elegidas = sinCategoria.flatMap((h) => (categorias[h.id]?.trim() ? [categorias[h.id].trim()] : []));
  const aCrear = torneosACrear(importacion, torneos.elecciones);
  const crea = creaConTorneos(
    { ...importacion.crea, categorias: [...importacion.crea.categorias, ...elegidas.filter((c, i) => elegidas.indexOf(c) === i)] },
    aCrear,
  );
  const creaAlgo = crea.categorias.length > 0 || crea.etapas.length > 0;
  // Los torneos se crean con la última tanda: si quedan jugadores por revisar, cuando se confirmen.
  const creaLosTorneos = aCrear.length > 0 && conteos.aRevisar === 0;
  const faltaDelTorneo = creaLosTorneos ? primeraFalta(importacion, torneos.elecciones) : null;

  const base =
    seguras.length > 0
      ? `${creaAlgo ? 'Crear e importar' : 'Importar'} ${jugadores(seguras.length)}`
      : creaAlgo
        ? 'Crear y revisar los jugadores'
        : 'Revisar los jugadores';
  const accion = creaLosTorneos ? `${base} y crear ${losTorneos(aCrear.length)}` : base;

  return (
    <>
      <main className="flex flex-1 flex-col gap-5 px-4 md:px-7 pb-7">
        <HojasSalteadas slug={slug} importacion={importacion} />
        <ResumenImportacion conteos={conteos} categoria={unaCategoria} casilleros={casillerosLeidos(todas)} jugadores={todas.length} />

        {sinCategoria.map((h) => (
          <div key={h.id} className="flex max-w-[420px] flex-col gap-1.5">
            <Campo
              id={`importacion-categoria-${h.id}`}
              rotulo={`¿De qué categoría es ${nombreDeHoja(h)}?`}
              autoComplete="off"
              value={categorias[h.id] ?? ''}
              onChange={(e) => {
                aplicar.reset();
                setCategorias((c) => ({ ...c, [h.id]: e.target.value }));
              }}
            />
            <p className="text-sm text-pizarra-500">No la encontramos en la hoja ni en el nombre del archivo.</p>
          </div>
        ))}

        <LoQueSeCrea crea={crea} torneos={aCrear} />
        <HojasConError importacion={importacion} />
        <TorneosEnJuego importacion={importacion} torneos={torneos} />
      </main>

      <PieConfirmar
        titulo="Todavía no se guardó nada"
        detalle={
          faltaDelTorneo ??
          [
            conteos.aRevisar > 0
              ? `Importamos lo que coincide con la planilla. ${conteos.aRevisar === 1 ? 'El dudoso lo revisás' : `Los ${conteos.aRevisar} dudosos los revisás`} después.`
              : importacion.torneos.length > 0
                ? 'En el ranking todo coincide con la planilla.'
                : 'Todo coincide con la planilla: no hay nada que revisar.',
            aCrear.length > 0 && (conteos.aRevisar > 0 ? `Se crea ${losTorneos(aCrear.length)} cuando confirmes los dudosos.` : `Se crea ${losTorneos(aCrear.length)} con sus partidos.`),
          ]
            .filter(Boolean)
            .join(' ')
        }
        accion={accion}
        enviando={aplicar.isPending || descartar.isPending}
        falta={falta || faltaDelTorneo !== null}
        error={errorDeConfirmacion(aplicar.error)}
        secundario={
          <Boton grande onClick={() => descartar.mutate(undefined, { onSuccess: alDescartar })} disabled={aplicar.isPending || descartar.isPending}>
            Descartar
          </Boton>
        }
        alConfirmar={() =>
          aplicar.mutate(
            {
              ...(sinCategoria.length > 0 ? { categorias: Object.fromEntries(sinCategoria.map((h) => [String(h.id), categorias[h.id].trim()])) } : {}),
              ...(importacion.torneos.length > 0 ? { torneos: aConfigDeTorneos(importacion, torneos.elecciones) } : {}),
            },
            { onSuccess: alAplicar },
          )
        }
      />
    </>
  );
}

type PropsRevisar = {
  slug: string;
  importacion: Importacion;
  padron: JugadorPadron[];
  torneos: PropsTorneos;
  alConfirmar: (resultado: ResultadoConfirmacion) => void;
  alDeshacer: (resultado: ResultadoDeshacer) => void;
};

// Lo seguro ya está importado (decisión 118). Arriba lo que no pudimos importar solos, de todas las
// hojas, cada fila con su motivo; abajo, plegado, lo que ya se importó de cada hoja (decisión 012).
function RevisarDudosas({ slug, importacion, padron, torneos, alConfirmar, alDeshacer }: PropsRevisar) {
  const confirmar = useConfirmarImportacion(slug, importacion.id);

  const leidas = useMemo(() => hojasLeidas(importacion), [importacion]);
  const problemas = useMemo(() => new Map(leidas.map((h) => [h.id, problemasPorFila(h)])), [leidas]);
  const [decisiones, setDecisiones] = useState<Decisiones>(() => decisionesIniciales(importacion, padron));
  const paraRevisar = useMemo(
    () => leidas.flatMap((h) => h.propuesta.filter(necesitaRevision).map((fila) => ({ hoja: h, fila }))),
    [leidas],
  );
  const [expandidas, setExpandidas] = useState(() => new Set(paraRevisar.map(({ hoja, fila }) => claveDe(hoja.id, fila.fila))));
  const [abiertas, setAbiertas] = useState(() => new Set<number>());
  const { importadas } = filasDe(importacion);
  const aCrear = torneosACrear(importacion, torneos.elecciones);
  const faltaDelTorneo = primeraFalta(importacion, torneos.elecciones);

  function cambiar(decision: DecisionImportacion) {
    confirmar.reset();
    // Elegir la categoría en una planilla acomoda la fila de la otra (decisión 213).
    setDecisiones((d) => acomodarLasOtrasHojas(importacion, padron, { ...d, [claveDe(decision.hoja, decision.fila)]: decision }, decision));
  }

  const alternar = <T,>(valor: T) => (actuales: Set<T>) => {
    const nuevas = new Set(actuales);
    if (!nuevas.delete(valor)) nuevas.add(valor);
    return nuevas;
  };

  const fila = (hoja: HojaImportada, f: FilaPropuesta, etiqueta: boolean) => {
    const clave = claveDe(hoja.id, f.fila);
    return (
      <FilaImportacion
        key={clave}
        hoja={hoja.id}
        categoria={etiqueta ? nombreDeHoja(hoja) : undefined}
        categoriaDeLaHoja={hoja.categoria}
        fila={f}
        conFilaVisible={hoja.conFilaVisible}
        decision={f.aplicada ? decisionSegura(hoja.id, f) : decisiones[clave]}
        problemas={problemas.get(hoja.id)?.get(f.fila)}
        padron={padron}
        expandida={expandidas.has(clave)}
        importada={f.aplicada}
        alCambiar={cambiar}
        alExpandir={() => setExpandidas(alternar(clave))}
      />
    );
  };

  const encabezado = (ultima: string) => (
    <div className={`${COLUMNAS} h-[42px] border-b border-linea bg-niebla px-[18px] text-[12.5px] font-medium text-noche`}>
      <span>como figura en la planilla</span>
      <span className={SOLO_COMPU}>jugador del padrón</span>
      <span className={SOLO_COMPU}>casilleros</span>
      <span className="text-right">{ultima}</span>
    </div>
  );

  return (
    <>
      <main className="flex flex-1 flex-col gap-5 px-4 md:px-7 pb-7">
        <HojasSalteadas slug={slug} importacion={importacion} />
        <HojasConError importacion={importacion} />

        {paraRevisar.length > 0 && (
          <section className="flex flex-col gap-2.5">
            <h2 className="text-[17px] font-semibold">
              No pudimos importarlos solos · <Numero>{paraRevisar.length}</Numero>
            </h2>
            <div className="overflow-x-auto rounded-tarjeta border border-linea bg-papel">
              {encabezado('qué va a pasar')}
              <ul>{paraRevisar.map(({ hoja, fila: f }) => fila(hoja, f, leidas.length > 1))}</ul>
            </div>
          </section>
        )}

        <LoQueSeCrea crea={creaConTorneos({ categorias: [], etapas: [], ranking: false }, aCrear)} torneos={aCrear} />

        {leidas.map((h) => {
          const yaImportadas = h.propuesta.filter((f) => f.aplicada);
          if (yaImportadas.length === 0) return null;
          const abierta = abiertas.has(h.id);
          return (
            <section key={h.id} className="flex flex-col gap-2.5">
              <button
                type="button"
                aria-expanded={abierta}
                onClick={() => setAbiertas(alternar(h.id))}
                className="flex items-baseline gap-2.5 self-start text-left"
              >
                <span className="text-[17px] font-semibold">{nombreDeHoja(h)}</span>
                <span className="text-[13px] text-pizarra-500">
                  {h.categoria && <>{h.archivoNombre} · </>}
                  <Numero>{yaImportadas.length}</Numero> importados
                </span>
                <span className="text-sm font-medium underline">{abierta ? 'Ocultar' : 'Ver'}</span>
              </button>
              {abierta && (
                <div className="overflow-x-auto rounded-tarjeta border border-linea bg-papel">
                  {encabezado('qué pasó')}
                  <ul>{yaImportadas.map((f) => fila(h, f, false))}</ul>
                </div>
              )}
            </section>
          );
        })}

        <TorneosEnJuego importacion={importacion} torneos={torneos} />
      </main>

      <PieConfirmar
        titulo={importadas.length > 0 ? `Ya importamos ${jugadores(importadas.length)}` : 'Todavía no se importó ningún jugador'}
        detalle={faltaDelTorneo ?? 'Si algo no quedó bien, podés deshacer la importación entera.'}
        accion={
          paraRevisar.length === 0
            ? aCrear.length === 1
              ? 'Crear el torneo'
              : `Crear los ${aCrear.length} torneos`
            : `${paraRevisar.length === 1 ? 'Confirmar 1 jugador' : `Confirmar los ${paraRevisar.length}`}${aCrear.length > 0 ? ` y crear ${losTorneos(aCrear.length)}` : ''}`
        }
        enviando={confirmar.isPending}
        falta={faltaDelTorneo !== null || (paraRevisar.length === 0 && aCrear.length === 0)}
        error={errorDeConfirmacion(confirmar.error)}
        secundario={<DeshacerImportacion slug={slug} id={importacion.id} grande alDeshacer={alDeshacer} />}
        alConfirmar={() =>
          confirmar.mutate(
            { decisiones: Object.values(decisiones), torneos: aConfigDeTorneos(importacion, torneos.elecciones) },
            { onSuccess: alConfirmar },
          )
        }
      />
    </>
  );
}

type PropsFinal = {
  slug: string;
  importacion: Importacion;
  confirmada?: ResultadoConfirmacion;
  // Si se llegó desde Importar o Confirmar en esta visita.
  animar: boolean;
  deshecha?: ResultadoDeshacer;
  alDeshacer: (resultado: ResultadoDeshacer) => void;
  alSubirOtro: () => void;
};

// "3 casilleros", "1 jugador", con el número en Geist Mono.
function cuantos(n: number, uno: string, varios: string) {
  return (
    <>
      <Numero>{n}</Numero> {n === 1 ? uno : varios}
    </>
  );
}

// Lo que borró deshacer, sin nombrar lo que quedó en 0: "Se borraron 3 casilleros y 1 torneo."
function loQueSeBorro({ movimientosBorrados, torneosBorrados, jugadoresBorrados }: ResultadoDeshacer) {
  const partes = [
    movimientosBorrados > 0 ? cuantos(movimientosBorrados, 'casillero', 'casilleros') : null,
    torneosBorrados.length > 0 ? cuantos(torneosBorrados.length, 'torneo', 'torneos') : null,
    jugadoresBorrados > 0 ? <>{cuantos(jugadoresBorrados, 'jugador', 'jugadores')} que había dado de alta</> : null,
  ].filter((p) => p !== null);
  if (partes.length === 0) return 'No se borró nada.';
  return (
    <>
      Se borraron{' '}
      {partes.map((parte, i) => (
        <Fragment key={i}>
          {i === 0 ? '' : i === partes.length - 1 ? ' y ' : ', '}
          {parte}
        </Fragment>
      ))}
      .
    </>
  );
}

// "2 altas y 1 que ya estaba": solo lo que pasó, sin ceros.
function loQueDecidiste({ creados, vinculados, excluidos }: ResultadoConfirmacion) {
  const partes = [
    creados > 0 && cuantos(creados, 'alta', 'altas'),
    vinculados > 0 && cuantos(vinculados, 'que ya estaba en el padrón', 'que ya estaban en el padrón'),
    excluidos > 0 && cuantos(excluidos, 'que quedó afuera', 'que quedaron afuera'),
  ].filter((p) => p !== false);
  if (partes.length === 0) return 'ninguno';
  return partes.map((p, i) => (
    <span key={i}>
      {i > 0 && (i === partes.length - 1 ? ' y ' : ', ')}
      {p}
    </span>
  ));
}

// Lo que quedó adentro de un torneo creado: "28 inscriptos · 39 resultados · 3 partidos para jugar hasta
// el 14/12 · 25 jugadores nuevos". Sin partidos para jugar, esa parte no va; sin jugadores nuevos, tampoco.
function cifrasDelTorneo(t: Importacion['torneosCreados'][number]) {
  const partes = [
    `${t.inscriptos} ${t.inscriptos === 1 ? 'inscripto' : 'inscriptos'}`,
    `${t.conResultado} ${t.conResultado === 1 ? 'resultado' : 'resultados'}`,
    t.paraJugar > 0 &&
      `${t.paraJugar} ${t.paraJugar === 1 ? 'partido' : 'partidos'} para jugar${t.fechaLimite ? ` hasta el ${fechaLimite(t.fechaLimite)}` : ''}`,
    t.jugadoresNuevos > 0 && `${t.jugadoresNuevos} ${t.jugadoresNuevos === 1 ? 'jugador nuevo' : 'jugadores nuevos'}`,
  ];
  return partes.filter((parte) => parte !== false).join(' · ');
}

// Los torneos que creó la importación, con lo que quedó adentro y la entrada a su tablero.
function TorneosCreados({ creados }: { creados: Importacion['torneosCreados'] }) {
  return (
    <ul className="flex flex-col gap-3">
      {creados.map((t) => (
        <li key={t.id} className="flex flex-col gap-3 rounded-tarjeta border border-linea p-4">
          <div className="flex flex-col gap-1">
            <h3 className="text-[15px] font-semibold">
              <ConCifras>{`${t.nombre} · ${t.categoria}`}</ConCifras>
            </h3>
            <p className="text-sm leading-normal text-pizarra-500">
              <ConCifras>{cifrasDelTorneo(t)}</ConCifras>
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <BotonLink to={`/torneos/${t.id}/tablero`} variante="principal">
              Abrir el tablero
            </BotonLink>
            <BotonCopiarLink ruta={`/torneos/${t.id}/en-vivo`} texto="Copiar el link del torneo en vivo" className="" />
          </div>
        </li>
      ))}
    </ul>
  );
}

// Las hojas que no se leyeron por parecer la misma planilla que otra (decisión 167).
function HojasSinLeer({ importacion }: { importacion: Importacion }) {
  return importacion.hojas
    .filter((h) => h.estado === 'PENDIENTE' && h.igualA)
    .map((h) => (
      <p key={h.id} className="text-[15px] leading-normal text-pizarra-500">
        No leímos {dondeEsta(h)} porque parece la misma planilla que {dondeEsta(h.igualA!)}. Si es otra, importala por
        separado.
      </p>
    ));
}

// Cómo terminó: confirmada, deshecha, descartada o con error. Si terminó en error, el motivo. Con puntos, el
// final del ranking (decisión 208).
function Final({ slug, importacion, confirmada, animar, deshecha, alDeshacer, alSubirOtro }: PropsFinal) {
  const descartar = useDescartarImportacion(slug, importacion.id);
  // Se llega desde el pie de una revisión larga: el final empieza arriba, donde está lo que se importó.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  if (terminoConPuntos(importacion)) {
    const creados = importacion.torneosCreados;
    return (
      <FinalConRanking
        slug={slug}
        importacion={importacion}
        animar={animar}
        alDeshacer={alDeshacer}
        alSubirOtro={alSubirOtro}
        avisos={<HojasSinLeer importacion={importacion} />}
        torneos={
          creados.length > 0 && (
            <section className="flex flex-col gap-3">
              <h2 className="text-[17px] font-semibold">{creados.length === 1 ? 'El torneo que creó' : 'Los torneos que creó'}</h2>
              {/* Cada torneo con sus zonas al lado del PDF (decisión 209), debajo del final del ranking. */}
              {torneosDelFinal(importacion).map((t) => (
                <div key={t.creado.id} className="flex flex-col gap-3">
                  <TorneosCreados creados={[t.creado]} />
                  {t.zonas && <CompararConElPdf zonas={t.zonas} conTabla={t.conTabla} />}
                </div>
              ))}
            </section>
          )
        }
      />
    );
  }

  // Solo torneos en curso: el final del torneo (decisión 209).
  if (terminoConTorneos(importacion)) {
    return (
      <FinalDelTorneo
        slug={slug}
        importacion={importacion}
        animar={animar}
        alDeshacer={alDeshacer}
        alSubirOtro={alSubirOtro}
        avisos={<HojasSinLeer importacion={importacion} />}
      />
    );
  }

  if (importacion.estado === 'CONFIRMADO') {
    const solas = hojasLeidas(importacion)
      .flatMap((h) => h.propuesta)
      .filter((f) => f.revisar === null).length;
    const conRanking = hojasLeidas(importacion).length > 0;
    const creados = importacion.torneosCreados;
    return (
      <main className="px-4 md:px-7 pb-7">
        <Tarjeta className="flex max-w-[560px] flex-col gap-4 p-[22px]">
          <div className="flex flex-col gap-1.5">
            <h2 className="text-[17px] font-semibold">
              {conRanking ? 'Listo, el padrón quedó actualizado' : creados.length > 0 ? `Listo, ${creados.length === 1 ? 'el torneo quedó creado' : 'los torneos quedaron creados'}` : 'No se creó ningún torneo'}
            </h2>
            {conRanking && (
              <p className="text-[15px] leading-normal text-pizarra-500">
                Importamos <Numero>{solas}</Numero> {solas === 1 ? 'jugador' : 'jugadores'} sin preguntarte, porque
                coincidían con la planilla
                {confirmada && <>. De los que revisaste, {loQueDecidiste(confirmada)}</>}.
              </p>
            )}
            {creados.length > 0 && (
              <p className="text-[15px] leading-normal text-pizarra-500">
                Quedó en juego, con sus inscriptos, sus zonas y los resultados de la planilla. Lo que falta se carga desde el tablero.
              </p>
            )}
            <HojasSinLeer importacion={importacion} />
            {!conRanking && creados.length === 0 && (
              <p className="text-[15px] leading-normal text-pizarra-500">Esa planilla ya tenía su torneo, o elegiste no crearlo.</p>
            )}
          </div>
          {creados.length > 0 && <TorneosCreados creados={creados} />}
          <div className="flex flex-wrap gap-2.5">
            <Link
              to="/padron"
              className="inline-flex h-10 items-center rounded-control bg-noche px-4 text-[15px] font-medium text-white"
            >
              Ver el padrón
            </Link>
            <Boton onClick={alSubirOtro}>Importar otra planilla</Boton>
            <DeshacerImportacion slug={slug} id={importacion.id} alDeshacer={alDeshacer} />
          </div>
        </Tarjeta>
      </main>
    );
  }

  if (importacion.deshechaEn) {
    return (
      <main className="px-4 md:px-7 pb-7">
        <Tarjeta className="flex max-w-[560px] flex-col gap-4 p-[22px]">
          <div className="flex flex-col gap-1.5">
            <h2 className="text-[17px] font-semibold">Deshiciste esta importación</h2>
            <p className="text-[15px] leading-normal text-pizarra-500">
              {deshecha ? (
                <>
                  {loQueSeBorro(deshecha)}
                  {deshecha.jugadoresQueVuelven > 0 &&
                    (deshecha.jugadoresQueVuelven === 1
                      ? ' Un jugador volvió a la categoría que tenía, con sus puntos.'
                      : ` ${deshecha.jugadoresQueVuelven} jugadores volvieron a la categoría que tenían, con sus puntos.`)}
                  {deshecha.jugadoresQueQuedan > 0 && (
                    <>
                      {' '}
                      {deshecha.jugadoresQueQuedan === 1 ? (
                        'Uno sigue en el padrón porque ya tiene actividad: si sobra, dalo de baja desde ahí.'
                      ) : (
                        <>
                          <Numero>{deshecha.jugadoresQueQuedan}</Numero> siguen en el padrón porque ya tienen
                          actividad: si sobran, dalos de baja desde ahí.
                        </>
                      )}
                    </>
                  )}
                </>
              ) : (
                'Se borraron sus puntos, los torneos sin actividad y los jugadores que había dado de alta.'
              )}
            </p>
            {deshecha && deshecha.torneosBorrados.length > 0 && (
              <p className="text-[15px] leading-normal text-pizarra-500">
                Torneos borrados: {deshecha.torneosBorrados.map((t) => `${t.nombre} · ${t.categoria}`).join(', ')}.
              </p>
            )}
            {deshecha && deshecha.torneosQueQuedan.length > 0 && (
              <>
                <p className="text-[15px] leading-normal text-pizarra-500">
                  {deshecha.torneosQueQuedan.length === 1 ? 'Un torneo quedó' : 'Estos torneos quedaron'} para no perder lo que se
                  hizo después de la importación:
                </p>
                <ul className="flex flex-col gap-1 text-[15px] leading-normal text-pizarra-500">
                  {deshecha.torneosQueQuedan.map((t) => (
                    <li key={t.id}>
                      <span className="font-medium text-noche">
                        {t.nombre} · {t.categoria}
                      </span>{' '}
                      quedó: {t.motivo}.
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
          <Boton variante="organizador" className="self-start" onClick={alSubirOtro}>
            Subir otro archivo
          </Boton>
        </Tarjeta>
      </main>
    );
  }

  const esError = importacion.estado === 'ERROR';
  return (
    <main className="px-4 md:px-7 pb-7">
      <Tarjeta className="flex max-w-[560px] flex-col gap-4 p-[22px]">
        <div className="flex flex-col gap-1.5">
          <h2 className="text-[17px] font-semibold">
            {esError
              ? importacion.hojas.length > 1
                ? 'No pudimos leer ninguna de las planillas'
                : 'No pudimos leer esta planilla'
              : 'Descartaste esta importación'}
          </h2>
          <p className="text-[15px] leading-normal text-pizarra-500">
            {esError ? importacion.error : 'No se guardó nada. Podés subir la planilla de nuevo cuando quieras.'}
          </p>
          {esError && (
            <p className="text-[13px] text-pizarra-500">{importacion.archivoNombre}</p>
          )}
        </div>
        <Boton
          variante="organizador"
          className="self-start"
          disabled={descartar.isPending}
          // Una importación con error se descarta al subir otra, para que no quede pendiente.
          onClick={() => (esError ? descartar.mutate(undefined, { onSettled: alSubirOtro }) : alSubirOtro())}
        >
          Subir otro archivo
        </Boton>
      </Tarjeta>
    </main>
  );
}
