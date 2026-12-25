import type { Circuito, PanelDelCircuito as Panel } from '@setpoint/shared';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { BarraDeMarcas } from '../../components/BarraDeMarcas';
import { BotonLink } from '../../components/Boton';
import { BotonBajarExcel } from '../../components/BotonBajarExcel';
import { Esqueleto } from '../../components/Esqueleto';
import { Numero } from '../../components/Numero';
import { MARCA } from '../../components/marcas';
import { Tarjeta } from '../../components/Tarjeta';
import { soyTitular } from '../auth/sesion';
import { useRevisiones } from '../revisiones/useRevisiones';
import { hoy } from '../torneos/texto';
import { BotonCopiarLink } from './BotonCopiarLink';
import { EstaSemana } from './EstaSemana';
import type { TorneosDeInicio } from './tiposDeInicio';
import { usePanelDelCircuito } from './useTorneos';
import { NombreJugador } from '../../components/NombreJugador';

const plata = (monto: number) => `$${monto.toLocaleString('es-AR')}`;
const enlace = 'text-[15px] font-medium underline underline-offset-[3px] hover:text-pizarra-500';

function Seccion({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <Tarjeta className="flex flex-col gap-3 p-5 lg:px-6 lg:py-[22px]">
      <h3 className="text-lg font-semibold">{titulo}</h3>
      {children}
    </Tarjeta>
  );
}

// Lo pendiente del padrón se resuelve en Jugadores: a un colaborador no se le muestra (decisión 227).
function Jugadores({ slug, panel }: { slug: string; panel: Panel }) {
  const titular = soyTitular();
  const revisiones = useRevisiones(slug, titular);
  const paraRevisar = revisiones.data?.casos.length ?? 0;
  const { total, conCuenta, sinCategoria } = panel.jugadores;
  const sinVincular = total - conCuenta;

  return (
    <Seccion titulo="Jugadores">
      <p className="flex items-baseline gap-2 text-[15px] text-pizarra-700">
        <Numero className="text-[34px] leading-[1.1] font-medium text-noche">{total}</Numero>
        en el padrón
      </p>
      <BarraDeMarcas
        rotulo={`${conCuenta} con cuenta y ${sinVincular} sin vincular`}
        tramos={[
          { cantidad: conCuenta, estado: 'hecho' },
          { cantidad: sinVincular, estado: 'pendiente' },
        ]}
      />
      <div className="flex flex-col gap-0.5 text-[15px] text-pizarra-700">
        <span className="flex items-center gap-2">
          <i className={`h-4 w-3 shrink-0 rounded-[2px] ${MARCA.hecho}`} />
          <span>
            <Numero>{conCuenta}</Numero> con cuenta: ven sus partidos en la app
          </span>
        </span>
        <span className="flex items-center gap-2">
          <i className={`h-3.5 w-2.5 shrink-0 rounded-[2px] ${MARCA.pendiente}`} />
          <span>
            <Numero>{sinVincular}</Numero> sin vincular
          </span>
        </span>
      </div>
      {paraRevisar > 0 && (
        <p className="flex items-baseline justify-between gap-3 border-t border-linea-suave pt-2.5 text-[15px]">
          <span>
            <Numero>{paraRevisar}</Numero> para revisar
          </span>
          <Link to="/padron" className={enlace}>
            Revisar
          </Link>
        </p>
      )}
      {titular && sinCategoria > 0 && (
        <p className="flex items-baseline justify-between gap-3 border-t border-linea-suave pt-2.5 text-[15px]">
          <span>
            <Numero>{sinCategoria}</Numero> sin categoría
          </span>
          <Link to="/padron" className={enlace}>
            Ver quiénes
          </Link>
        </p>
      )}
    </Seccion>
  );
}

// Qué casillero cambia: con los torneos en juego que tienen torneo del calendario.
function textoDelCasillero(casilleros: TorneosDeInicio['casilleros']) {
  if (casilleros.length === 0) return null;
  if (casilleros.length === 1) {
    const [{ convocatoria, etapa }] = casilleros;
    return `Al cerrar ${convocatoria}, sus puntos reemplazan a los del ${etapa} anterior.`;
  }
  const nombres = casilleros.map((c) => c.convocatoria);
  return `Al cerrar ${nombres.slice(0, -1).join(', ')} y ${nombres.at(-1)}, sus puntos reemplazan a los del año anterior en cada casillero.`;
}

type PropsRanking = { slug: string; organizacion: string; panel: Panel; casilleros: TorneosDeInicio['casilleros'] };

function Ranking({ slug, organizacion, panel, casilleros }: PropsRanking) {
  const casillero = textoDelCasillero(casilleros);
  return (
    <Seccion titulo="Ranking">
      <ul>
        {panel.ranking.map(({ categoriaId, categoria, primero }) => (
          <li
            key={categoriaId}
            className="grid grid-cols-[88px_minmax(0,1fr)_auto] items-baseline gap-2.5 border-t border-linea-suave py-2.5 first:border-t-0 first:pt-0"
          >
            <span className="text-[14.5px] text-pizarra-450">{categoria}</span>
            {primero ? (
              <>
                <NombreJugador jugador={primero} className="font-semibold" />
                <span className="text-[15px] text-pizarra-700">
                  <Numero className="text-[17px] font-medium text-noche">{primero.puntos}</Numero> puntos
                </span>
              </>
            ) : (
              <span className="col-span-2 text-[15px] text-pizarra-450">Nadie tiene puntos todavía</span>
            )}
          </li>
        ))}
      </ul>
      {casillero && <p className="text-[14.5px] text-pizarra-450">{casillero}</p>}
      <div className="flex flex-col gap-2 lg:mt-auto lg:flex-row lg:flex-wrap">
        {/* El enlace del ranking para el grupo, que hoy recibe la planilla por mensaje (F09). */}
        <BotonCopiarLink ruta="/ranking" texto="Copiar el link del ranking" className="h-12 w-full text-[15px] lg:h-11 lg:w-auto" />
        <BotonBajarExcel
          ruta={`/api/organizaciones/${slug}/ranking/excel`}
          nombre={`Ranking ${organizacion} ${hoy()}`}
          className="h-12 w-full lg:h-11 lg:w-auto"
        />
      </div>
    </Seccion>
  );
}

function Cobros({ circuito, torneos }: { circuito: Circuito; torneos: TorneosDeInicio }) {
  const abiertas = torneos.filas.filter((f) => f.etapa === 'inscripcion');
  const conectada = !!circuito.mercadopago.conectada;

  return (
    <Seccion titulo="Cobros">
      {conectada ? (
        <p className="flex items-center gap-2 text-[15px] font-medium">
          <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" className="shrink-0">
            <circle cx="9" cy="9" r="7.2" fill="none" stroke="currentColor" strokeWidth="1.7" />
            <path d="M5.8 9.2l2.2 2.2 4.2-4.6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Mercado Pago conectado
        </p>
      ) : (
        // Sin cuenta conectada, solo se publican torneos gratis (decisión 137).
        <p className="flex flex-wrap items-baseline gap-x-3 text-[15px]">
          <span className="font-medium">Sin Mercado Pago: solo torneos gratis</span>
          {soyTitular() && (
            <Link to="/circuito" className={enlace}>
              Conectar
            </Link>
          )}
        </p>
      )}

      <p className="flex flex-wrap items-baseline gap-x-2 text-[15px] text-pizarra-700">
        <Numero className="text-[34px] leading-[1.1] font-medium text-noche">{plata(torneos.recaudadoEnInscripcionesAbiertas)}</Numero>
        en inscripciones abiertas
      </p>

      {abiertas.length === 0 ? (
        <p className="text-[14.5px] text-pizarra-450">No hay inscripciones abiertas.</p>
      ) : (
        abiertas
          .filter((f) => f.precio > 0)
          .map((f) => (
            <p key={f.id} className="text-[14.5px] text-pizarra-450">
              {f.nombre}: pagaron <Numero>{f.pagaron}</Numero> de <Numero>{f.cupo}</Numero>. Con el cupo lleno, a <Numero>{plata(f.precio)}</Numero> cada
              uno, son <Numero>{plata(f.precio * f.cupo)}</Numero>.
            </p>
          ))
      )}

      {abiertas.length > 0 && (
        <BotonLink to={`/torneos/${abiertas[0].id}/inscripciones`} className="h-12 w-full text-[15px] lg:mt-auto lg:h-11 lg:w-auto lg:self-start">
          Ver las inscripciones
        </BotonLink>
      )}
    </Seccion>
  );
}

// «El circuito», debajo de la línea de etapas (decisión 193): la semana y tres cuentas, para no
// entrar a otras pantallas a buscarlas. Si el panel no carga, el resto del inicio se ve igual.
export function PanelDelCircuito({ slug, circuito, torneos }: { slug: string; circuito: Circuito; torneos: TorneosDeInicio }) {
  const panel = usePanelDelCircuito(slug);
  if (panel.isPending) return <Esqueleto forma="bloque" />;
  if (!panel.data) return null;

  const conRanking = circuito.usaRanking && panel.data.ranking.length > 0;
  return (
    <section aria-label="El circuito" className="flex flex-col gap-5">
      <EstaSemana panel={panel.data} hitos={torneos.hitos} />
      <div className={`grid gap-3.5 lg:gap-5 ${conRanking ? 'lg:grid-cols-3' : 'lg:grid-cols-2'}`}>
        <Jugadores slug={slug} panel={panel.data} />
        {conRanking && <Ranking slug={slug} organizacion={circuito.nombre} panel={panel.data} casilleros={torneos.casilleros} />}
        <Cobros circuito={circuito} torneos={torneos} />
      </div>
    </section>
  );
}
