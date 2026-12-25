import {
  calcularFormato,
  convocatoriaInicial,
  nombreCuadroConsuelo,
  type Circuito,
  type Convocatoria,
  type DatosConvocatoria,
} from '@setpoint/shared';
import { Aviso } from '../components/Aviso';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import { Boton } from '../components/Boton';
import { EncabezadoOrganizador } from '../components/EncabezadoOrganizador';
import { Migas, type Miga } from '../components/Migas';
import { Tarjeta } from '../components/Tarjeta';
import { leerSesion, soyTitular, type Sesion } from '../features/auth/sesion';
import { useCerrarSesion } from '../features/auth/useCerrarSesion';
import { useSesionInvalida } from '../features/auth/useSesionInvalida';
import { useCircuito } from '../features/circuito/useCircuito';
import { inicialesDeLaCuenta, navegacionDe } from '../features/organizador/encabezado';
import { publicarConvocatoria } from '../features/torneos/api';
import { PanelComoQueda } from '../features/torneos/PanelComoQueda';
import { SeccionBasico } from '../features/torneos/SeccionBasico';
import { SeccionFormato } from '../features/torneos/SeccionFormato';
import { SeccionInscripcion } from '../features/torneos/SeccionInscripcion';
import { SeccionPlazos } from '../features/torneos/SeccionPlazos';
import { SeccionSedes } from '../features/torneos/SeccionSedes';
import { SeccionSistemaJuego } from '../features/torneos/SeccionSistemaJuego';
import { TorneoPublicado } from '../features/torneos/TorneoPublicado';
import {
  claveConvocatoria,
  useAutoguardadoConvocatoria,
  useConvocatoria,
  type ErroresConvocatoria,
  type EstadoGuardado,
} from '../features/torneos/useConvocatoria';
import { ErrorApi } from '../lib/api';
import { Esqueleto } from '../components/Esqueleto';

// Con la que arranca un torneo suelto: quien no divide por nivel no tiene que escribir nada.
const CATEGORIA_SUELTA = 'General';

const textoEstado: Record<EstadoGuardado, string> = {
  'sin-cambios': 'se guarda solo',
  pendiente: 'guardando…',
  guardando: 'guardando…',
  guardado: 'guardado',
  incompleto: 'sin guardar',
  error: 'no se pudo guardar',
};

// Los campos que muestran su error debajo. 'categorias.N.cupo' es el cupo de cualquier categoría.
const CON_MENSAJE = new Set([
  'nombre',
  'etapa',
  'categorias',
  'categorias.N.cupo',
  'cantidadGrupos',
  'jugadoresPorGrupo',
  'clasificanPorGrupo',
  'plazoGruposDias',
  'plazoPorRondaDias',
  'reprogramacionesPermitidas',
  'horasAntelacionReprogramar',
  'horasReservaListaEspera',
  'fechaInicio',
  'precio',
  'cierreInscripcion',
]);

// Dónde está, en la pantalla, un dato que no tiene lugar para mostrar su error.
const SECCION_DEL_CAMPO: Record<string, string> = {
  'categorias.N.categoria': 'Categorías',
  modoInscripcion: 'Quién se puede inscribir',
  setsPorPartido: 'Sistema de juego',
  puntoDeOro: 'Sistema de juego',
  terceroSet: 'Sistema de juego',
  gamesPorSet: 'Sistema de juego',
  puntosTieBreak: 'Sistema de juego',
  puntosSuperTieBreak: 'Sistema de juego',
  sedeGrupos: 'Dónde se juega',
  sedeEliminatorias: 'Dónde se juega',
  clubSede: 'Dónde se juega',
};

const sinIndice = (campo: string) => campo.replace(/\.\d+(\.|$)/, '.N$1');

// Los errores que ningún campo muestra: sin esto, el aviso pide revisar lo marcado y no hay nada marcado.
function erroresSinLugar(errores: ErroresConvocatoria) {
  return Object.entries(errores)
    .filter(([campo]) => !CON_MENSAJE.has(sinIndice(campo)))
    .map(([campo, mensaje]) => `${SECCION_DEL_CAMPO[sinIndice(campo)] ?? 'Otro dato'}: ${mensaje}`);
}

export function NuevoTorneoPage() {
  const sesion = leerSesion();
  const { id } = useParams();
  if (!sesion) return <Navigate to="/ingresar" replace />;
  // "nuevo" es el torneo que todavía no se guardó nunca.
  return <CargarTorneo sesion={sesion} id={id === 'nuevo' ? null : Number(id)} />;
}

function Encabezado({ sesion, organizacion, titulo }: { sesion: Sesion; organizacion: string; titulo: string[] }) {
  const cerrarSesion = useCerrarSesion();
  return (
    <EncabezadoOrganizador
      organizacion={organizacion}
      titulo={titulo}
      navegacion={navegacionDe(sesion)}
      iniciales={inicialesDeLaCuenta(sesion.usuario)}
      alSalir={cerrarSesion}
    />
  );
}

function CargarTorneo({ sesion, id }: { sesion: Sesion; id: number | null }) {
  const slug = sesion.organizacion.slug;
  const circuito = useCircuito(slug);
  const convocatoria = useConvocatoria(slug, id);
  const error = circuito.error ?? convocatoria.error;
  const sesionInvalida = useSesionInvalida(error);
  const navegar = useNavigate();

  // Al crearse el borrador la URL pasa de /torneos/nuevo a /torneos/:id. El editor sigue montado
  // porque el autoguardado deja la convocatoria en la caché antes de cambiar la URL.
  if (circuito.data && (id === null || convocatoria.data)) {
    return <EditorTorneo sesion={sesion} circuito={circuito.data} inicial={convocatoria.data ?? null} />;
  }

  const noExiste = error?.message === 'TORNEO_NO_ENCONTRADO';

  return (
    <div className="min-h-screen bg-papel text-noche">
      <Encabezado sesion={sesion} organizacion={sesion.organizacion.nombre} titulo={['Torneo']} />
      <div className="flex flex-col items-start gap-3 px-4 md:px-7 pt-[26px]">
        {noExiste ? (
          <>
            <p className="text-[15px] text-pizarra-500">No encontramos ese torneo.</p>
            <Boton onClick={() => navegar('/inicio')}>Volver al inicio</Boton>
          </>
        ) : error && !sesionInvalida ? (
          <>
            <p className="text-[15px] text-pizarra-500">No pudimos cargar el torneo.</p>
            <Boton
              onClick={() => {
                void circuito.refetch();
                if (id !== null) void convocatoria.refetch();
              }}
            >
              Probar de nuevo
            </Boton>
          </>
        ) : (
          <Esqueleto forma="pagina" />
        )}
      </div>
    </div>
  );
}

type PropsEditor = {
  sesion: Sesion;
  circuito: Circuito;
  // null = torneo nuevo.
  inicial: Convocatoria | null;
};

function EditorTorneo({ sesion, circuito, inicial }: PropsEditor) {
  const slug = sesion.organizacion.slug;
  // Solo se lee al montar: después manda lo que hay en pantalla. Si viene de la API trae además
  // id, estado y torneos; el schema los descarta al guardar.
  // Sin categorías en el circuito, el torneo es suelto y arranca con una sola (decisión 089). Con el
  // padrón vacío, se anota cualquiera: "solo el padrón" dejaría el torneo sin nadie (decisión 092).
  const [datos, setDatos] = useState<DatosConvocatoria>(() => {
    if (inicial) return inicial;
    const nueva =
      circuito.categorias.length > 0
        ? convocatoriaInicial(circuito.categorias)
        : { ...convocatoriaInicial([CATEGORIA_SUELTA]), suelto: true };
    return circuito.jugadores === 0 ? { ...nueva, modoInscripcion: 'abierta' } : nueva;
  }
  );
  const [erroresPublicar, setErroresPublicar] = useState<ErroresConvocatoria>({});
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  // Publicada, la pantalla pasa a dar el link de cada categoría para compartir.
  const [publicada, setPublicada] = useState<Convocatoria | null>(null);
  const navegar = useNavigate();
  const queryClient = useQueryClient();
  // La categoría desde la que se vino a editar: las migas vuelven a esa (decisión 100).
  const desde = (useLocation().state as { desde?: number } | null)?.desde;

  const guardado = useAutoguardadoConvocatoria(slug, inicial?.id ?? null, datos, (id) =>
    navegar(`/torneos/${id}`, { replace: true }),
  );
  const errores = { ...erroresPublicar, ...guardado.errores };
  const sinLugar = erroresSinLugar(errores);

  // Si publicar falla, se va al primer campo marcado: el aviso queda abajo a la derecha y el campo
  // puede estar arriba de todo, fuera de la vista.
  useEffect(() => {
    if (!errorGeneral) return;
    const campo = document.querySelector<HTMLElement>('main [aria-invalid="true"]');
    if (!campo) return;
    campo.scrollIntoView({ behavior: 'smooth', block: 'center' });
    campo.focus({ preventScroll: true });
  }, [errorGeneral]);

  // La API también deja editar con la inscripción abierta; publicar, solo el borrador.
  const estadoTorneo = inicial?.estado ?? 'borrador';
  const enBorrador = estadoTorneo === 'borrador';
  // Con la inscripción cerrada se cambian solo algunos datos (decisión 215).
  const queSeEdita = inicial?.queSeEdita ?? 'completa';
  const despuesDelCierre = queSeEdita !== 'completa';

  const formato = calcularFormato(datos);

  function cambiar<K extends keyof DatosConvocatoria>(campo: K, valor: DatosConvocatoria[K]) {
    setDatos((anterior) => ({ ...anterior, [campo]: valor }));
    setErroresPublicar({});
    setErrorGeneral(null);
  }

  // El cupo sigue a los grupos solo en las categorías que no lo cambiaron a mano.
  function cambiarGrupos(cantidadGrupos: number) {
    setDatos((anterior) => {
      const cupoAnterior = anterior.cantidadGrupos * anterior.jugadoresPorGrupo;
      const cupo = cantidadGrupos * anterior.jugadoresPorGrupo;
      return {
        ...anterior,
        cantidadGrupos,
        categorias: anterior.categorias.map((c) => (c.cupo === cupoAnterior ? { ...c, cupo } : c)),
      };
    });
  }

  // Lo mismo con el tamaño de la zona. Si baja, los que clasifican no pueden ser tantos como los de la zona.
  function cambiarJugadoresPorGrupo(jugadoresPorGrupo: number) {
    setDatos((anterior) => {
      const cupoAnterior = anterior.cantidadGrupos * anterior.jugadoresPorGrupo;
      const cupo = anterior.cantidadGrupos * jugadoresPorGrupo;
      return {
        ...anterior,
        jugadoresPorGrupo,
        clasificanPorGrupo: Math.min(anterior.clasificanPorGrupo, Math.max(1, jugadoresPorGrupo - 1)),
        categorias: anterior.categorias.map((c) => (c.cupo === cupoAnterior ? { ...c, cupo } : c)),
      };
    });
  }

  // Un torneo del calendario, o ninguno porque no suma (decisión 216).
  function cambiarEtapa(etapa: string | null, sumaAlRanking: boolean) {
    cambiar('etapa', etapa);
    cambiar('sumaAlRanking', sumaAlRanking);
  }

  // Cambiar de tipo cambia de qué lista salen las categorías: se arranca de nuevo con las de ese tipo.
  function cambiarSuelto(suelto: boolean) {
    setDatos((anterior) => {
      const cupo = anterior.cantidadGrupos * anterior.jugadoresPorGrupo;
      const nombres = suelto ? [CATEGORIA_SUELTA] : circuito.categorias;
      return { ...anterior, suelto, etapa: null, sumaAlRanking: true, categorias: nombres.map((categoria) => ({ categoria, cupo })) };
    });
    setErroresPublicar({});
    setErrorGeneral(null);
  }

  async function publicar() {
    setOcupado(true);
    setErrorGeneral(null);
    // El autoguardado espera un momento: publicar sin esto publicaría la versión anterior.
    const id = await guardado.guardarAhora();
    if (id === null) {
      setErrorGeneral('Antes de publicar hay que poder guardarlo. Revisá lo que está marcado.');
      setOcupado(false);
      return;
    }

    try {
      const publicada = await publicarConvocatoria(slug, id);
      queryClient.setQueryData(claveConvocatoria(slug, id), publicada);
      void queryClient.invalidateQueries({ queryKey: ['torneos', slug] });
      setPublicada(publicada);
    } catch (error) {
      if (error instanceof ErrorApi && error.codigo === 'DATOS_INCOMPLETOS') {
        setErroresPublicar(error.campos);
        setErrorGeneral('Faltan datos para publicar. Revisá lo que está marcado.');
      } else if (error instanceof ErrorApi && error.codigo === 'SIN_MERCADOPAGO') {
        // Sin MercadoPago conectado, solo se publican torneos gratis (decisión 137).
        setErroresPublicar(error.campos);
        setErrorGeneral(
          soyTitular()
            ? 'Para cobrar la inscripción, conectá tu Mercado Pago en Tu circuito. Si no, publicalo gratis.'
            : 'Para cobrar la inscripción, quien administra el circuito tiene que conectar su Mercado Pago. Si no, publicalo gratis.',
        );
      } else {
        setErrorGeneral('No pudimos publicar el torneo. Probá de nuevo.');
      }
      setOcupado(false);
    }
  }

  // Salir con un cambio sin guardar lo perdería: primero se manda lo pendiente, sin esperar al
  // autoguardado. Si no se pudo guardar, no se sale: se avisa y se marca qué falta.
  async function salir(ruta = '/inicio') {
    setOcupado(true);
    setErrorGeneral(null);
    await guardado.guardarAhora();
    if (guardado.hayCambiosSinGuardar()) {
      setErrorGeneral('No pudimos guardar el último cambio. Revisá lo que está marcado o probá de nuevo.');
      setOcupado(false);
      return;
    }
    // El inicio tiene la lista de torneos en caché: se pide de nuevo antes de ir, para que muestre lo guardado.
    await queryClient.invalidateQueries({ queryKey: ['torneos', slug], refetchType: 'all' });
    navegar(ruta);
  }

  // Publicado, el torneo ya tiene sus pantallas: se vuelve a la categoría, con el nombre que lleva en ellas.
  const categoria = inicial?.torneos.find((t) => t.id === desde) ?? inicial?.torneos[0];
  const migas: Miga[] = [{ etiqueta: 'Inicio', ruta: '/inicio' }];
  let nombreEnMigas = datos.nombre.trim() || 'Torneo';
  if (!enBorrador && inicial && categoria) {
    nombreEnMigas = `${datos.nombre.trim() || inicial.nombre} · ${categoria.categoria}`;
    migas.push({ etiqueta: nombreEnMigas, ruta: `/torneos/${categoria.id}/inscripciones` });
  }

  if (publicada) {
    return (
      <div className="min-h-screen bg-papel text-noche">
        <Encabezado sesion={sesion} organizacion={circuito.nombre} titulo={['Torneo publicado']} />
        <TorneoPublicado slug={slug} organizacion={circuito.nombre} convocatoria={publicada} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-papel text-noche">
      <Encabezado sesion={sesion} organizacion={circuito.nombre} titulo={enBorrador ? ['Nuevo torneo'] : ['Editar', nombreEnMigas]} />

      <div className="flex flex-wrap items-end justify-between gap-6 px-4 md:px-7 pt-[26px] pb-5">
        <div className="flex flex-col gap-[7px]">
          <Migas anteriores={migas} alIr={(ruta) => void salir(ruta)}>
            {enBorrador ? 'Nuevo torneo' : 'Editar'}
          </Migas>
          {/* Publicado, ya no es nuevo: se edita uno que tiene nombre. */}
          <h1 className="text-[28px] font-display font-semibold tracking-[-0.02em]">
            {enBorrador || !datos.nombre.trim() ? 'Nuevo torneo' : datos.nombre}
          </h1>
          {!despuesDelCierre && (
            <p className="text-[15px] text-pizarra-500">
              Los valores vienen de la configuración de tu circuito. Cambiá solo lo que sea distinto esta vez.
            </p>
          )}
          {despuesDelCierre && (
            <p className="max-w-[72ch] text-[15px] text-pizarra-500">
              La inscripción ya cerró: las categorías, el cupo, el precio, el sistema de juego y los plazos ya se usaron, y no
              cambian. Para alargar el plazo de un partido, usá «Extender el plazo» en el Tablero.
            </p>
          )}
          {enBorrador && soyTitular() && (
            <p className="text-[15px] text-pizarra-500">
              ¿Ya empezó?{' '}
              <Link to="/padron/importar?para=torneo" className="font-medium underline underline-offset-4 hover:text-pizarra-700">
                Importalo desde la planilla de zonas
              </Link>
            </p>
          )}
        </div>
        <span aria-live="polite" className="shrink-0 text-[13px] text-pizarra-500">
          {guardado.estado === 'sin-cambios'
            ? `${enBorrador ? 'borrador · ' : despuesDelCierre ? '' : 'inscripción abierta · '}${textoEstado['sin-cambios']}`
            : textoEstado[guardado.estado]}
        </span>
      </div>

      <main className="grid items-start gap-[22px] px-4 md:px-7 pb-7 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex flex-col gap-4">
          <SeccionBasico
            nombre={datos.nombre}
            suelto={datos.suelto}
            etapa={datos.etapa}
            sumaAlRanking={datos.sumaAlRanking}
            categorias={datos.categorias}
            usaRanking={circuito.usaRanking}
            etapasDelCircuito={circuito.etapas}
            categoriasDelCircuito={circuito.categorias}
            cupoPorDefecto={datos.cantidadGrupos * datos.jugadoresPorGrupo}
            categoriasFijas={!enBorrador}
            soloNombre={despuesDelCierre}
            errores={errores}
            alCambiarNombre={(nombre) => cambiar('nombre', nombre)}
            alCambiarSuelto={cambiarSuelto}
            alCambiarEtapa={cambiarEtapa}
            alCambiarCategorias={(categorias) => cambiar('categorias', categorias)}
          />
          <SeccionFormato
            cantidadGrupos={datos.cantidadGrupos}
            jugadoresPorGrupo={datos.jugadoresPorGrupo}
            clasificanPorGrupo={datos.clasificanPorGrupo}
            tieneComplementaria={datos.tieneComplementaria}
            completarCampeonato={datos.completarCampeonato}
            nombreConsuelo={nombreCuadroConsuelo(circuito.nombreCuadroConsuelo)}
            zonasFijas={despuesDelCierre}
            cuadrosFijos={queSeEdita === 'datos'}
            errores={errores}
            alCambiarGrupos={cambiarGrupos}
            alCambiarJugadoresPorGrupo={cambiarJugadoresPorGrupo}
            alCambiarClasificados={(clasificanPorGrupo) => cambiar('clasificanPorGrupo', clasificanPorGrupo)}
            alCambiarComplementaria={(tieneComplementaria) => cambiar('tieneComplementaria', tieneComplementaria)}
            alCambiarCompletar={(completarCampeonato) => cambiar('completarCampeonato', completarCampeonato)}
          />
          {!despuesDelCierre && (
          <>
          <SeccionSistemaJuego
            setsPorPartido={datos.setsPorPartido}
            puntoDeOro={datos.puntoDeOro}
            terceroSet={datos.terceroSet}
            puntosSuperTieBreak={datos.puntosSuperTieBreak}
            alCambiar={(campo, valor) => cambiar(campo, valor)}
          />
          <SeccionInscripcion
            precio={datos.precio}
            categorias={datos.categorias}
            cierreInscripcion={datos.cierreInscripcion}
            modoInscripcion={datos.modoInscripcion}
            tieneListaEspera={datos.tieneListaEspera}
            horasReservaListaEspera={datos.horasReservaListaEspera}
            cantidadGrupos={datos.cantidadGrupos}
            jugadoresPorGrupo={datos.jugadoresPorGrupo}
            padronVacio={circuito.jugadores === 0}
            errores={errores}
            alCambiar={(campo, valor) => cambiar(campo, valor)}
          />
          <SeccionPlazos
            plazoGruposDias={datos.plazoGruposDias}
            plazoPorRondaDias={datos.plazoPorRondaDias}
            reprogramacionesPermitidas={datos.reprogramacionesPermitidas}
            horasAntelacionReprogramar={datos.horasAntelacionReprogramar}
            fechaInicio={datos.fechaInicio}
            cronograma={formato.cronograma}
            errores={errores}
            alCambiar={(campo, valor) => cambiar(campo, valor)}
          />
          </>
          )}
          <SeccionSedes
            sedeGrupos={datos.sedeGrupos}
            sedeEliminatorias={datos.sedeEliminatorias}
            clubSede={datos.clubSede}
            clubes={circuito.clubes}
            alCambiar={(campo, valor) => cambiar(campo, valor)}
            alIrAlCircuito={() => void salir('/circuito')}
          />
        </div>

        {/* Fijo al bajar, debajo de la franja (decisión 149): muestra el efecto de cada cambio de las seis secciones. */}
        <aside className="flex flex-col gap-3.5 lg:sticky lg:top-[76px]">
          <PanelComoQueda
            formato={formato}
            tieneComplementaria={datos.tieneComplementaria}
            nombreConsuelo={nombreCuadroConsuelo(circuito.nombreCuadroConsuelo)}
            fechaInicio={datos.fechaInicio}
            variasCategorias={datos.categorias.length > 1}
            // Un torneo suelto no actualiza ningún casillero del ranking.
            puntosCampeon={circuito.usaRanking && datos.etapa !== null ? circuito.puntos.campeon : null}
          />

          {enBorrador && (
            <Tarjeta className="flex flex-col gap-2.5 px-[18px] py-4">
              <h2 className="text-[15px] font-semibold">Al publicar</h2>
              <p className="text-sm leading-[1.45] text-pizarra-500">
                El torneo queda visible y se abren las inscripciones. Podés seguir editando el formato hasta que se cierre la
                inscripción.
              </p>
            </Tarjeta>
          )}

          <div className="flex flex-col gap-2.5">
            {errorGeneral && (
              <Aviso>
                {errorGeneral}
                {sinLugar.map((linea) => (
                  <span key={linea} className="mt-1 block">
                    {linea}
                  </span>
                ))}
              </Aviso>
            )}
            {enBorrador && (
              <Boton variante="organizador" grande className="w-full" disabled={ocupado} onClick={() => void publicar()}>
                Publicar el torneo
              </Boton>
            )}
            <Boton grande className="w-full" disabled={ocupado} onClick={() => void salir()}>
              {enBorrador ? 'Dejarlo en borrador' : 'Volver al inicio'}
            </Boton>
          </div>
        </aside>
      </main>
    </div>
  );
}
