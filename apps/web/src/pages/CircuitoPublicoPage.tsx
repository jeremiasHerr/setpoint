import type { CircuitoPublico } from '@setpoint/shared';
import { useParams } from 'react-router-dom';
import { EncabezadoPublico } from '../components/EncabezadoPublico';
import { Esqueleto } from '../components/Esqueleto';
import { LinkDeVuelta } from '../components/LinkDeVuelta';
import { leerSesion } from '../features/auth/sesion';
import { Campeones } from '../features/circuito-publico/Campeones';
import { PrimerosDelRanking } from '../features/circuito-publico/PrimerosDelRanking';
import { TorneosAbiertos } from '../features/circuito-publico/TorneosAbiertos';
import { TorneosEnJuego } from '../features/circuito-publico/TorneosEnJuego';
import { useCircuitoPublico } from '../features/circuito-publico/useCircuitoPublico';
import { ContactosDeLaOrganizacion } from '../features/torneo-publico/ContactosDeLaOrganizacion';
import { ErrorApi } from '../lib/api';
import { NoEncontradaPage } from './NoEncontradaPage';

// La página del circuito, setpoint.com.ar/<slug>, sin cuenta (decisión 226). Cualquier dirección de una
// sola palabra que no sea otra pantalla llega acá: si no es un circuito, es una página que no existe.
export function CircuitoPublicoPage() {
  const { slug = '' } = useParams();
  const circuito = useCircuitoPublico(slug);

  if (circuito.error instanceof ErrorApi && circuito.error.codigo === 'ORGANIZACION_NO_ENCONTRADA') return <NoEncontradaPage />;

  return (
    <>
      {/* Sin el nombre en la banda: es el título de la página. */}
      <EncabezadoPublico rutaRanking={circuito.data?.usaRanking ? `/c/${slug}/ranking` : undefined} ancho="ancho" />
      <main className="mx-auto flex min-h-screen max-w-[480px] flex-col gap-8 px-4 pt-5 pb-10 lg:max-w-[1040px] lg:gap-10 lg:px-8 lg:pt-8">
        {circuito.isPending && <Esqueleto forma="lista" />}
        {circuito.error && (
          <p className="text-[15px] text-pizarra-700">
            {circuito.error instanceof ErrorApi && circuito.error.codigo === 'SIN_CONEXION'
              ? 'No pudimos conectarnos. Revisá tu conexión y probá de nuevo.'
              : 'No pudimos cargar el circuito. Probá de nuevo en unos minutos.'}
          </p>
        )}
        {circuito.data && <Circuito circuito={circuito.data} />}
      </main>
    </>
  );
}

// "Segunda y Tercera".
const lista = new Intl.ListFormat('es-AR', { type: 'conjunction' });

function Circuito({ circuito }: { circuito: CircuitoPublico }) {
  const { slug, abiertos, enJuego, primeros, campeones, categorias } = circuito;
  const vacio = abiertos.length + enJuego.length + campeones.length === 0;

  return (
    <>
      <title>{`${circuito.nombre} · Setpoint`}</title>
      <div className="flex flex-col gap-3">
        {leerSesion()?.organizacion.slug === slug && <LinkDeVuelta ruta="/inicio">Inicio</LinkDeVuelta>}
        <h1 className="font-display text-[38px] leading-[1.02] font-semibold tracking-[-0.02em] break-words lg:text-[60px]">{circuito.nombre}</h1>
        {categorias.length > 0 && (
          <p className="text-[17px] text-pizarra-700">
            Circuito de tenis. Se juega en {lista.format(categorias)}.
          </p>
        )}
      </div>

      {vacio && <p className="text-[15px] text-pizarra-700">Todavía no hay torneos publicados.</p>}
      {abiertos.length > 0 && <TorneosAbiertos slug={slug} torneos={abiertos} />}
      {enJuego.length + primeros.length > 0 && (
        <div className="flex flex-col gap-8 lg:flex-row lg:items-start lg:gap-4">
          {enJuego.length > 0 && <TorneosEnJuego slug={slug} torneos={enJuego} />}
          {primeros.length > 0 && <PrimerosDelRanking slug={slug} categorias={primeros} />}
        </div>
      )}
      {campeones.length > 0 && <Campeones slug={slug} campeones={campeones} nombreCuadroConsuelo={circuito.nombreCuadroConsuelo} />}
      <ContactosDeLaOrganizacion contactos={circuito.contactos} mensaje="Hola, te escribo por el circuito" />
    </>
  );
}
