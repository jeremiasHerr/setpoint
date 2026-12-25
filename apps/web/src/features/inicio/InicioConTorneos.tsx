import type { Circuito } from '@setpoint/shared';
import { soyTitular } from '../auth/sesion';
import { AvisosAtencion } from './AvisosAtencion';
import { EncabezadoDelCircuito } from './EncabezadoDelCircuito';
import { LineaDeEtapas } from './LineaDeEtapas';
import { PanelDelCircuito } from './PanelDelCircuito';
import { PocosInscriptos } from './PocosInscriptos';
import { PrimerosPasos, type EstadoDePrimerosPasos } from './PrimerosPasos';
import type { TorneosDeInicio } from './tiposDeInicio';

// Con torneos: el circuito arriba, la línea de etapas con un torneo por fila y, debajo, el panel
// con lo que pasa en el circuito (decisión 193, que reemplaza las cuatro columnas de la 094).
type Props = { torneos: TorneosDeInicio; slug: string; circuito: Circuito; primerosPasos: EstadoDePrimerosPasos };

export function InicioConTorneos({ torneos, slug, circuito, primerosPasos }: Props) {
  const { avisos, pocosInscriptos } = torneos;

  return (
    <>
      <EncabezadoDelCircuito slug={slug} torneos={torneos} />

      {/* Lo único urgente: en rojo, que en el sistema solo significa vencimiento. */}
      {avisos.length > 0 && (
        <div className="px-4 pt-6 md:px-7">
          <AvisosAtencion avisos={avisos} />
        </div>
      )}

      {pocosInscriptos.length > 0 && (
        <div className="px-4 pt-6 md:px-7">
          <PocosInscriptos avisos={pocosInscriptos} />
        </div>
      )}

      {/* Los pasos para arrancar el circuito son del titular (decisión 227). */}
      {soyTitular() && (
        <div className="px-4 pt-6 empty:hidden md:px-7">
          <PrimerosPasos {...primerosPasos} />
        </div>
      )}

      <main className="flex flex-col gap-9 px-4 pt-6 pb-8 md:px-7">
        <LineaDeEtapas torneos={torneos} />
        <PanelDelCircuito slug={slug} circuito={circuito} torneos={torneos} />
      </main>
    </>
  );
}
