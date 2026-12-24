import {
  MINIMO_POR_ZONA,
  letrasDeZonas,
  siembraPorPuestos,
  sortearElResto,
  tamanosDeZona,
  type Lugares,
  type ModoDistribucion,
  type ModoSorteo,
  type Sorteo,
  type ZonaSorteada,
} from '@setpoint/shared';
import { MensajeError } from '../components/Aviso';
import { useCallback, useState, type ReactNode } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { Boton } from '../components/Boton';
import { Confirmacion } from '../components/Confirmacion';
import { Numero } from '../components/Numero';
import { BotonCopiarLink } from '../features/inicio/BotonCopiarLink';
import { leerSesion, type Sesion } from '../features/auth/sesion';
import { useSesionInvalida } from '../features/auth/useSesionInvalida';
import { CargaManual } from '../features/competencia/CargaManual';
import { OrdenDeSiembra } from '../features/competencia/OrdenDeSiembra';
import { SorteoEnPantalla } from '../features/competencia/SorteoEnPantalla';
import { TarjetaOpciones } from '../features/competencia/TarjetaOpciones';
import { HojaDeZonas, HojaDeZonasVacia } from '../features/competencia/HojaDeZonas';
import { TarjetaZona, TarjetaZonaVacia } from '../features/competencia/TarjetaZona';
import { useCargarZonas, useConfirmarSorteo, useOrdenarSiembra, useSorteo, useSortear } from '../features/competencia/useSorteo';
import {
  lugaresDeLasZonas,
  partidosDeZona,
  sumaDeSiembra,
  zonasDeLosLugares,
} from '../features/competencia/zonas';
import { EncabezadoDelTorneo } from '../features/torneos/EncabezadoDelTorneo';
import { TodaviaNo } from '../features/torneos/TodaviaNo';
import { ErrorApi } from '../lib/api';
import { Esqueleto } from '../components/Esqueleto';

const distribuciones: { valor: ModoDistribucion; etiqueta: string }[] = [
  { valor: 'serpentina', etiqueta: 'Serpentina' },
  { valor: 'directa', etiqueta: 'Directa' },
  { valor: 'bombos', etiqueta: 'Por bombos' },
];

const ayudaDistribucion: Record<ModoDistribucion, string> = {
  serpentina: 'La serpentina invierte la dirección en cada vuelta para emparejar las zonas.',
  directa: 'Reparte siempre de la zona A a la última: las primeras zonas quedan más fáciles que las últimas.',
  bombos: 'Sortea al azar dentro de cada franja del ranking, como en un sorteo presencial con bombos.',
};

const ejecutores: { valor: ModoSorteo; etiqueta: string; deshabilitada?: boolean }[] = [
  { valor: 'automatico', etiqueta: 'Automático' },
  { valor: 'asistido', etiqueta: 'En pantalla' },
  { valor: 'manual', etiqueta: 'Lo cargo a mano' },
];

const REPARTO: Record<ModoDistribucion, string> = {
  serpentina: 'en serpentina',
  directa: 'con reparto directo',
  bombos: 'por bombos',
};

function comoSeSorteo(sorteo: Sorteo): string {
  switch (sorteo.modoSorteo) {
    case 'manual':
      return 'sorteadas a mano';
    case 'automatico':
      return `sorteadas por el sistema, ${REPARTO[sorteo.modoDistribucion]}`;
    case 'asistido':
      return `sorteadas en pantalla, ${REPARTO[sorteo.modoDistribucion]}`;
  }
}

const ayudaEjecutor: Record<ModoSorteo, string> = {
  automatico: 'El sistema sortea y vos revisás el resultado.',
  asistido: 'El sistema sortea en pantalla, para proyectarlo durante la reunión.',
  manual: 'Ubicá a cada uno donde quieras y sorteá el resto, o cargá el resultado de un sorteo presencial.',
};

export function SorteoPage() {
  const sesion = leerSesion();
  const { id } = useParams();
  if (!sesion) return <Navigate to="/ingresar" replace />;
  return <CargarSorteo sesion={sesion} id={Number(id)} />;
}

function CargarSorteo({ sesion, id }: { sesion: Sesion; id: number }) {
  const sorteo = useSorteo(sesion.organizacion.slug, id);
  const sesionInvalida = useSesionInvalida(sorteo.error);
  const navegar = useNavigate();

  if (sorteo.data) {
    // Con la inscripción abierta no hay nada para elegir todavía: ni cómo se reparten ni quién sortea.
    if (sorteo.data.estado === 'borrador' || sorteo.data.estado === 'publicado') {
      return (
        <div className="min-h-screen bg-papel text-noche md:pl-16">
          <EncabezadoDelTorneo sesion={sesion} torneoId={id} actual="zonas" />
          <TodaviaNo slug={sesion.organizacion.slug} torneoId={id} titulo="Sorteo de zonas">
            <QueFaltaParaSortear sorteo={sorteo.data} />
          </TodaviaNo>
        </div>
      );
    }
    return <SorteoDeZonas sesion={sesion} sorteo={sorteo.data} />;
  }

  const noExiste = sorteo.error?.message === 'TORNEO_NO_ENCONTRADO';

  return (
    <div className="min-h-screen bg-papel text-noche md:pl-16">
      <EncabezadoDelTorneo sesion={sesion} torneoId={id} actual="zonas" />
      <div className="flex flex-col items-start gap-3 px-4 md:px-7 pt-[26px]">
        {noExiste ? (
          <>
            <p className="text-[15px] text-pizarra-500">No encontramos ese torneo.</p>
            <Boton onClick={() => navegar('/inicio')}>Volver al inicio</Boton>
          </>
        ) : sorteo.error && !sesionInvalida ? (
          <>
            <p className="text-[15px] text-pizarra-500">No pudimos cargar el sorteo.</p>
            <Boton onClick={() => void sorteo.refetch()}>Probar de nuevo</Boton>
          </>
        ) : (
          <Esqueleto forma="pagina" />
        )}
      </div>
    </div>
  );
}

function QueFaltaParaSortear({ sorteo: { estado, inscriptos, cantidadGrupos } }: { sorteo: Sorteo }) {
  if (estado === 'borrador') return 'Las zonas se sortean cuando cierra la inscripción, y este torneo todavía no se publicó.';
  const minimo = cantidadGrupos * MINIMO_POR_ZONA;
  return (
    <>
      Las zonas se sortean cuando cierra la inscripción, y todavía está abierta.{' '}
      {inscriptos < minimo ? (
        <>
          Para armar <Numero>{cantidadGrupos}</Numero> {cantidadGrupos === 1 ? 'zona' : 'zonas'} hacen falta al menos{' '}
          <Numero>{minimo}</Numero> que hayan pagado, y hay <Numero>{inscriptos}</Numero>.
        </>
      ) : (
        <>
          Ya la podés cerrar: los <Numero>{inscriptos}</Numero> que pagaron entran al sorteo.
        </>
      )}
    </>
  );
}

// "66", "34 y 35" o "entre 34 y 39".
function Sumas({ sumas }: { sumas: number[] }) {
  const menor = Math.min(...sumas);
  const mayor = Math.max(...sumas);
  if (menor === mayor) return <Numero>{menor}</Numero>;
  if (sumas.length === 2) {
    return (
      <>
        <Numero>{menor}</Numero> y <Numero>{mayor}</Numero>
      </>
    );
  }
  return (
    <>
      entre <Numero>{menor}</Numero> y <Numero>{mayor}</Numero>
    </>
  );
}

// Si quedan zonas parejas lo dicen las sumas de la siembra. Las zonas con un jugador menos no se
// comparan con las completas, porque les falta el más débil: se compara entre las completas y de
// las otras solo se dice cuánto suman (decisión 112).
function ResumenDeSumas({ zonas }: { zonas: ZonaSorteada[] }) {
  const tamano = Math.max(...zonas.map((zona) => zona.integrantes.length));
  const completas = zonas.filter((zona) => zona.integrantes.length === tamano).map(sumaDeSiembra);
  const conUnoMenos = zonas.filter((zona) => zona.integrantes.length < tamano).map(sumaDeSiembra);
  const menor = Math.min(...completas);
  const mayor = Math.max(...completas);
  // Con una sola zona completa no hay con qué compararla.
  const comparables = completas.length > 1;
  const parejas = comparables && menor === mayor;

  return (
    <div className="flex items-start gap-2.5">
      <span className={`mt-[7px] size-[7px] shrink-0 rounded-full ${parejas ? 'bg-lona-texto' : 'bg-borde-campo'}`} />
      <p className="text-sm text-pizarra-700">
        {conUnoMenos.length === 0 ? (
          !comparables ? (
            <>
              La zona suma <Numero>{menor}</Numero>.
            </>
          ) : parejas ? (
            <>
              Las <Numero>{zonas.length}</Numero> zonas suman <Numero>{menor}</Numero>. Están parejas.
            </>
          ) : (
            <>
              Las zonas suman entre <Numero>{menor}</Numero> y <Numero>{mayor}</Numero>. No quedaron parejas.
            </>
          )
        ) : (
          <>
            {comparables ? (
              <>
                Las <Numero>{completas.length}</Numero> zonas de <Numero>{tamano}</Numero> suman <Sumas sumas={completas} />:{' '}
                {parejas ? 'están parejas.' : 'no quedaron parejas.'}
              </>
            ) : (
              <>
                La zona de <Numero>{tamano}</Numero> suma <Numero>{menor}</Numero>.
              </>
            )}{' '}
            {conUnoMenos.length === 1 ? 'La' : (
              <>
                Las <Numero>{conUnoMenos.length}</Numero>
              </>
            )}{' '}
            de <Numero>{tamano - 1}</Numero> {conUnoMenos.length === 1 ? 'suma' : 'suman'} <Sumas sumas={conUnoMenos} />, con un
            jugador menos.
          </>
        )}
      </p>
    </div>
  );
}

// "de 4", o "de 3 y 4" si el cupo no se llenó y algunas zonas quedan con uno menos.
function TamanoDeZonas({ inscriptos, grupos }: { inscriptos: number; grupos: number }) {
  const menor = Math.floor(inscriptos / grupos);
  const mayor = Math.ceil(inscriptos / grupos);
  if (menor === mayor) return <Numero>{menor}</Numero>;
  return (
    <>
      <Numero>{menor}</Numero> y <Numero>{mayor}</Numero>
    </>
  );
}

// Lo que explica por qué no se puede sortear o confirmar.
function textoDeError(error: Error, sorteo: Sorteo): ReactNode {
  const codigo = error instanceof ErrorApi ? error.codigo : '';
  switch (codigo) {
    case 'INSCRIPTOS_INSUFICIENTES':
      return (
        <>
          Hay <Numero>{sorteo.inscriptos}</Numero> inscriptos: no alcanzan para <Numero>{sorteo.cantidadGrupos}</Numero>{' '}
          {sorteo.cantidadGrupos === 1 ? 'zona' : 'zonas'} de al menos <Numero>3</Numero>.
        </>
      );
    case 'ZONAS_INVALIDAS':
      return 'Las zonas no tienen la cantidad de jugadores que corresponde. Revisalas antes de confirmar.';
    case 'SIEMBRA_DESACTUALIZADA':
      return 'Cambiaron los inscriptos desde que ordenaste la siembra. Revisá el orden y guardalo de nuevo.';
    case 'SIEMBRA_CON_RANKING':
      return 'Con ranking, la siembra sale del ranking: no se ordena a mano.';
    case 'SORTEO_DESACTUALIZADO':
      return 'Cambiaron los inscriptos desde el último sorteo. Volvé a sortear antes de confirmar.';
    case 'TORNEO_NO_SORTEABLE':
      return 'Este torneo ya no se puede sortear. Recargá la página para ver cómo quedó.';
    case 'SIN_CONEXION':
      return 'No hay conexión. Probá de nuevo.';
    default:
      return 'No se pudo completar. Probá de nuevo.';
  }
}

function SorteoDeZonas({ sesion, sorteo }: { sesion: Sesion; sorteo: Sorteo }) {
  const slug = sesion.organizacion.slug;
  const sortear = useSortear(slug, sorteo.torneoId);
  const cargar = useCargarZonas(slug, sorteo.torneoId);
  const confirmar = useConfirmarSorteo(slug, sorteo.torneoId);
  const ordenar = useOrdenarSiembra(slug, sorteo.torneoId);
  // Hay un orden de siembra armado a mano que todavía no se guardó: no se sortea con él (decisión 133).
  const [siembraPendiente, setSiembraPendiente] = useState(false);
  // Si ya hay borrador, se sigue con el modo con que se armó.
  const borradorManual = sorteo.modoSorteo === 'manual' && sorteo.zonas !== null;
  const [ejecutor, setEjecutor] = useState<ModoSorteo>(sorteo.zonas !== null ? sorteo.modoSorteo : 'automatico');
  const [lugares, setLugares] = useState<Lugares>(() => (borradorManual ? lugaresDeLasZonas(sorteo.zonas) : {}));

  const sorteable = sorteo.estado === 'inscripciones_cerradas' && !sorteo.confirmado;
  const ocupado = sortear.isPending || cargar.isPending || confirmar.isPending || ordenar.isPending;
  const error = sortear.error ?? cargar.error ?? confirmar.error ?? ordenar.error;
  useSesionInvalida(error);

  const { zonas } = sorteo;

  // Modo manual: las zonas como las va armando la organización, antes de guardarlas.
  const cargandoAMano = ejecutor === 'manual' && !sorteo.confirmado;
  // El puesto en la zona lo elige la organización, y es la siembra (decisión 214). El ranking solo
  // cambia cómo se sortea el resto.
  const conRanking = !sorteo.siembraAMano;
  const { menor, mayor } = tamanosDeZona(sorteo.inscriptos, sorteo.cantidadGrupos);
  const minimoPorZona = Math.max(menor, 3);
  const zonasManuales = zonasDeLosLugares(sorteo.jugadores, letrasDeZonas(sorteo.cantidadGrupos), lugares, mayor);
  const sinUbicar = sorteo.jugadores.length - Object.keys(lugares).length;
  // El número de cada jugador mientras se carga sale de los puestos.
  const siembraDeLosPuestos = siembraPorPuestos(zonasManuales.map((z) => ({ jugadorIds: z.integrantes.map((j) => j.jugadorId) })));
  const zonaCorta = zonasManuales.find((z) => z.integrantes.length < minimoPorZona);
  const cargaCompleta = sinUbicar === 0 && zonaCorta === undefined;

  // El reparto se elige y se aplica recién al tocar «Sortear». Mientras no haya borrador, o el
  // elegido no sea el del borrador, se ven las zonas vacías.
  const [distribucionElegida, setDistribucionElegida] = useState<ModoDistribucion>(sorteo.modoDistribucion);
  const repartoPendiente = zonas === null || distribucionElegida !== sorteo.modoDistribucion;

  // Modo en pantalla: las zonas no se muestran hasta que salieron en pantalla.
  const enPantalla = ejecutor === 'asistido' && !sorteo.confirmado;
  const sorteadoEnPantalla = sorteo.modoSorteo === 'asistido' && zonas !== null;
  const [proyectando, setProyectando] = useState(false);
  // La confirmación de «Confirmar y publicar»: no se deshace (decisión 096).
  const [publicando, setPublicando] = useState(false);
  // Cada sorteo en pantalla es una ronda nueva: la revelación arranca de cero.
  const [ronda, setRonda] = useState(0);
  const zonasVisibles = repartoPendiente || (enPantalla && !sorteadoEnPantalla) ? null : zonas;
  const cerrarProyeccion = useCallback(() => setProyectando(false), []);

  const { mutate: pedirSorteo } = sortear;

  // Sortea con el reparto elegido. Reusa la siembra del borrador si sigue sirviendo, así pasar de
  // serpentina a directa y volver da las mismas zonas (decisión 014). «Volver a sortear» sortea
  // de nuevo también el orden entre los empatados.
  function repartir(nuevaSiembra: boolean) {
    confirmar.reset();
    ordenar.reset();
    pedirSorteo({ modoDistribucion: distribucionElegida, nuevaSiembra });
  }

  // Sortea de nuevo, siembra incluida: lo que sale en pantalla no lo vio nadie antes.
  function sortearEnPantalla() {
    confirmar.reset();
    setRonda((r) => r + 1);
    setProyectando(true);
    pedirSorteo({ modoDistribucion: distribucionElegida, nuevaSiembra: true, modoSorteo: 'asistido' });
  }

  // Lo que se mueve a mano queda fijo. Si el puesto tenía a alguien, ese pasa al lugar de donde
  // vino el que se movió, o a los que no tienen zona.
  function mover(jugadorId: number, destino: { grupo: string; puesto: number } | null) {
    cargar.reset();
    setLugares((anterior) => {
      const nuevos = { ...anterior };
      const desde = anterior[jugadorId];
      if (destino === null) {
        delete nuevos[jugadorId];
        return nuevos;
      }
      const zona = zonasManuales.find((z) => z.grupo === destino.grupo);
      const ocupante = zona?.puestos[destino.puesto] ?? null;
      if (ocupante?.jugadorId === jugadorId) return anterior;
      if (ocupante) {
        nuevos[jugadorId] = { ...anterior[ocupante.jugadorId], sorteado: false };
        if (desde) nuevos[ocupante.jugadorId] = desde;
        else delete nuevos[ocupante.jugadorId];
        return nuevos;
      }
      nuevos[jugadorId] = { ...destino, sorteado: false };
      return nuevos;
    });
  }

  function sortearLosDemas() {
    cargar.reset();
    setLugares((anterior) =>
      sortearElResto({
        jugadorIds: sorteo.jugadores.map((j) => j.jugadorId),
        grupos: letrasDeZonas(sorteo.cantidadGrupos),
        capacidad: mayor,
        minimo: minimoPorZona,
        lugares: anterior,
        conRanking,
      }),
    );
  }

  function confirmarYPublicar() {
    sortear.reset();
    cargar.reset();
    const alTerminar = { onSuccess: () => setPublicando(false) };
    if (!cargandoAMano) return confirmar.mutate(undefined, alTerminar);
    // Lo cargado a mano se guarda como borrador y recién ahí se confirma.
    const datos = { zonas: zonasManuales.map((z) => ({ grupo: z.grupo, jugadorIds: z.integrantes.map((j) => j.jugadorId) })) };
    cargar.mutate(datos, { onSuccess: () => confirmar.mutate(undefined, alTerminar) });
  }

  function noPublicar() {
    cargar.reset();
    confirmar.reset();
    setPublicando(false);
  }

  const partidosAGenerar = partidosDeZona(cargandoAMano ? zonasManuales : (zonasVisibles ?? []));
  const titulo = sorteo.confirmado ? 'Así quedaron' : 'Así quedarían';
  const aclaracion = sorteo.confirmado ? undefined : 'borrador, todavía no lo ve nadie';
  // Desde lg, la hoja de las zonas lleva su propio encabezado.
  const conHoja = !(cargandoAMano && sorteable) && (zonasVisibles !== null || sorteable);
  const errorAlPublicar = cargar.error ?? confirmar.error;

  return (
    <div className="flex min-h-screen flex-col bg-papel text-noche md:pl-16">
      <EncabezadoDelTorneo sesion={sesion} torneoId={sorteo.torneoId} actual="zonas" />

      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4 px-4 md:px-7 pt-[26px] pb-5">
        <div className="flex flex-col gap-[7px]">
          <h1 className="text-[28px] font-display font-semibold tracking-[-0.02em]">Sorteo de zonas</h1>
          <p className="text-[15px] text-pizarra-500">
            {sorteo.confirmado && zonas ? (
              <>
                <Numero>{sorteo.inscriptos}</Numero> jugadores en <Numero>{sorteo.cantidadGrupos}</Numero>{' '}
                {sorteo.cantidadGrupos === 1 ? 'zona' : 'zonas'} de{' '}
                <TamanoDeZonas inscriptos={sorteo.inscriptos} grupos={sorteo.cantidadGrupos} />, {comoSeSorteo(sorteo)} ·{' '}
                <Numero>{partidosDeZona(zonas)}</Numero> partidos y <Numero>{sorteo.plazoGruposDias}</Numero> días para jugarlos
              </>
            ) : (
              <>
                <Numero>{sorteo.inscriptos}</Numero> inscriptos
                {(sorteable || zonas) && (
                  <>
                    {' '}
                    · {sorteo.cantidadGrupos === 1 ? 'se arma' : 'se arman'} <Numero>{sorteo.cantidadGrupos}</Numero>{' '}
                    {sorteo.cantidadGrupos === 1 ? 'zona' : 'zonas'} de{' '}
                    <TamanoDeZonas inscriptos={sorteo.inscriptos} grupos={sorteo.cantidadGrupos} />
                  </>
                )}
              </>
            )}
          </p>
        </div>
        {sorteo.confirmado && (
          <div className="w-full sm:w-auto">
            <BotonCopiarLink
              ruta={`/torneos/${sorteo.torneoId}/en-vivo`}
              texto="Copiar el link de las zonas"
              className="w-full sm:w-auto"
            />
          </div>
        )}
      </div>

      <main className="flex flex-col gap-[22px] px-4 md:px-7 pb-5">
        {!sorteo.confirmado && (
          <div className="grid gap-5 md:grid-cols-2">
            <TarjetaOpciones
              titulo="Quién lo ejecuta"
              aclaracion="podés revisarlo antes de publicar"
              opciones={ejecutores.map((e) => ({ ...e, deshabilitada: e.deshabilitada || !sorteable || ocupado }))}
              elegida={ejecutor}
              alElegir={setEjecutor}
              ayuda={ayudaEjecutor[ejecutor]}
            />
            {ejecutor !== 'manual' && (
              <TarjetaOpciones
                titulo="Cómo se reparten"
                aclaracion={
                  sorteo.siembraManual
                    ? 'con el orden que armaste'
                    : sorteo.usaRanking && !sorteo.siembraAMano
                      ? 'usa el ranking vigente'
                      : 'sin ranking, la siembra es al azar'
                }
                opciones={distribuciones.map((d) => ({ ...d, deshabilitada: !sorteable || ocupado }))}
                elegida={distribucionElegida}
                alElegir={setDistribucionElegida}
                ayuda={ayudaDistribucion[distribucionElegida]}
              />
            )}
          </div>
        )}

        {sorteo.siembraAMano && sorteable && ejecutor !== 'manual' && (
          <OrdenDeSiembra
            jugadores={sorteo.jugadores}
            manual={sorteo.siembraManual}
            deshabilitada={ocupado}
            guardando={ordenar.isPending}
            alGuardar={(jugadorIds) => {
              sortear.reset();
              ordenar.mutate({ jugadorIds });
            }}
            alCambiarPendiente={setSiembraPendiente}
          />
        )}

        <section className="flex flex-col gap-3.5">
          <div className={`flex flex-wrap items-center justify-between gap-x-4 gap-y-2 ${conHoja ? 'lg:hidden' : ''}`}>
            <h2 className="text-xl font-semibold tracking-[-0.025em]">
              {titulo}
              {aclaracion && <span className="ml-2.5 text-sm font-normal text-pizarra-500">{aclaracion}</span>}
            </h2>
            {zonasVisibles && !cargandoAMano && <ResumenDeSumas zonas={zonasVisibles} />}
          </div>

          {cargandoAMano && sorteable ? (
            <CargaManual
              jugadores={sorteo.jugadores}
              zonas={zonasManuales}
              lugares={lugares}
              siembra={siembraDeLosPuestos}
              alMover={mover}
              alSortearElResto={sortearLosDemas}
            />
          ) : sorteable && zonasVisibles === null ? (
            <>
              <p className="text-[15px] text-pizarra-500">
                {enPantalla
                  ? 'Proyectá esta pantalla y tocá «Sortear en pantalla». Los jugadores salen de a uno, bombo por bombo.'
                  : 'Elegí cómo se reparten y tocá «Sortear».'}
              </p>
              <div className="grid grid-cols-2 gap-4 lg:hidden">
                {letrasDeZonas(sorteo.cantidadGrupos).map((grupo) => (
                  <TarjetaZonaVacia key={grupo} grupo={grupo} lugares={mayor} sorteando={sortear.isPending} />
                ))}
              </div>
              <div className="hidden lg:block">
                <HojaDeZonasVacia
                  titulo={titulo}
                  grupos={letrasDeZonas(sorteo.cantidadGrupos)}
                  lugares={mayor}
                  sorteando={sortear.isPending}
                />
              </div>
            </>
          ) : zonasVisibles && (
            <>
              <div className="grid grid-cols-2 gap-4 lg:hidden">
                {zonasVisibles.map((zona) => (
                  <TarjetaZona key={zona.grupo} zona={zona} />
                ))}
              </div>
              <div className="hidden lg:block">
                <HojaDeZonas
                  titulo={titulo}
                  aclaracion={aclaracion}
                  resumen={!cargandoAMano ? <ResumenDeSumas zonas={zonasVisibles} /> : undefined}
                  zonas={zonasVisibles}
                />
              </div>
            </>
          )}

          {error && <MensajeError>{textoDeError(error, sorteo)}</MensajeError>}

          {(zonasVisibles ||
            (cargandoAMano && Object.keys(lugares).length > 0)) && (
            <p className="text-sm text-pizarra-500">
              {cargandoAMano
                ? 'El número es la posición de siembra: sale del puesto en la zona, y define el último desempate.'
                : sorteo.siembraManual
                ? 'El número es la posición de siembra, en el orden que armaste.'
                : 'El número es la posición de siembra, según el ranking al momento del sorteo.'}
            </p>
          )}
        </section>
      </main>

      {!sorteo.confirmado && (
        <footer className="mt-auto flex flex-wrap items-center justify-between gap-5 border-t border-linea bg-papel px-4 py-[18px] md:px-7 max-md:sticky max-md:bottom-0 max-md:z-10">
          <div className="flex flex-col gap-1">
            {cargandoAMano && !cargaCompleta ? (
              <p className="text-[15px] font-semibold">
                {sinUbicar > 0 ? (
                  <>
                    Faltan ubicar <Numero>{sinUbicar}</Numero> {sinUbicar === 1 ? 'jugador' : 'jugadores'}
                  </>
                ) : (
                  <>
                    La zona {zonaCorta?.grupo} tiene <Numero>{zonaCorta?.integrantes.length}</Numero>: todas necesitan al menos{' '}
                    <Numero>{minimoPorZona}</Numero>
                  </>
                )}
              </p>
            ) : (
              (zonasVisibles || cargandoAMano) && (
                <p className="text-[15px] font-semibold">
                  Al confirmar se generan <Numero>{partidosAGenerar}</Numero> partidos de zona
                </p>
              )
            )}
            {/* En el celular la barra queda fija abajo: el plazo no entra en ella. */}
            <p className="text-sm text-pizarra-500 max-sm:hidden">
              Los jugadores tienen <Numero>{sorteo.plazoGruposDias}</Numero> días para jugar la fase de grupos.
            </p>
          </div>
          <div className="flex w-full flex-wrap gap-2.5 sm:w-auto">
            {enPantalla ? (
              <Boton grande className="flex-auto whitespace-nowrap sm:flex-none" disabled={!sorteable || ocupado || siembraPendiente} onClick={sortearEnPantalla}>
                {sorteadoEnPantalla ? 'Volver a sortear en pantalla' : 'Sortear en pantalla'}
              </Boton>
            ) : (
              !cargandoAMano &&
              (repartoPendiente ? (
                <Boton
                  variante="organizador"
                  grande
                  className="flex-auto font-semibold whitespace-nowrap sm:flex-none"
                  disabled={!sorteable || ocupado || siembraPendiente}
                  onClick={() => repartir(false)}
                >
                  {sortear.isPending ? 'Sorteando…' : 'Sortear'}
                </Boton>
              ) : (
                <Boton grande className="flex-auto whitespace-nowrap sm:flex-none" disabled={!sorteable || ocupado || siembraPendiente} onClick={() => repartir(true)}>
                  Volver a sortear
                </Boton>
              ))
            )}
            <Boton
              variante="principal"
              grande
              className="flex-auto font-semibold whitespace-nowrap sm:flex-none"
              disabled={!sorteable || ocupado || (cargandoAMano ? !cargaCompleta : zonasVisibles === null)}
              aria-haspopup="dialog"
              onClick={() => setPublicando(true)}
            >
              Confirmar y publicar
            </Boton>
          </div>
        </footer>
      )}

      {proyectando && (
        <SorteoEnPantalla
          nombre={sorteo.nombre}
          zonas={sortear.isPending || !sorteadoEnPantalla ? null : zonas}
          cantidadGrupos={sorteo.cantidadGrupos}
          ronda={ronda}
          error={sortear.error && textoDeError(sortear.error, sorteo)}
          alVolverASortear={sortearEnPantalla}
          alCerrar={cerrarProyeccion}
        />
      )}

      <Confirmacion
        abierta={publicando}
        titulo="Confirmar y publicar las zonas"
        consecuencias={[
          <>
            Se generan <Numero>{partidosAGenerar}</Numero> partidos de zona.
          </>,
          'Los jugadores con la app reciben un aviso con su zona.',
          'Ya no se puede volver a sortear ni dar de baja a nadie: quien no juegue pierde sus partidos por W.O.',
        ]}
        accion="Confirmar y publicar"
        accionEnCurso="Publicando…"
        enCurso={cargar.isPending || confirmar.isPending}
        error={errorAlPublicar && textoDeError(errorAlPublicar, sorteo)}
        alCancelar={noPublicar}
        alConfirmar={confirmarYPublicar}
      />
    </div>
  );
}
