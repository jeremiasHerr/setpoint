import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { BotonLink } from '../../components/Boton';
import { Etiqueta } from '../../components/Etiqueta';
import { IconoMas } from '../../components/IconoMas';
import { Numero } from '../../components/Numero';
import { PrimerosPasos, type EstadoDePrimerosPasos } from './PrimerosPasos';
import { ResumenOrganizacion } from './ResumenOrganizacion';

// Tres barras de distinta altura: el ranking.
function IconoRanking({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" aria-hidden="true" className={className}>
      <path d="M6 20v-6M12 20V6M18 20v-10" />
    </svg>
  );
}

type Paso = { titulo: string; detalle: string };

type PropsCamino = {
  icono: ReactNode;
  titulo: string;
  etiqueta: ReactNode;
  descripcion: string;
  pasos: Paso[];
  boton: string;
  ruta: string;
  nota: ReactNode;
};

// Las dos formas de arrancar se muestran iguales, una al lado de la otra (decisión 088): solo cambia
// lo que dice cada una.
function Camino({ icono, titulo, etiqueta, descripcion, pasos, boton, ruta, nota }: PropsCamino) {
  return (
    <section className="flex flex-col gap-[22px] rounded-superficie border border-linea bg-papel p-5 sm:p-7">
      <div className="flex flex-col gap-4">
        {icono}
        <div className="flex flex-col gap-[9px]">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-[22px] font-semibold tracking-[-0.025em]">{titulo}</h2>
            {etiqueta}
          </div>
          <p className="text-[15px] leading-normal text-pizarra-500">{descripcion}</p>
        </div>
      </div>

      <ol className="flex flex-col gap-2">
        {pasos.map(({ titulo, detalle }, i) => (
          <li key={titulo} className="flex items-start gap-3 rounded-xl bg-niebla p-3.5">
            <Numero className="pt-px text-xs text-pizarra-500">{i + 1}</Numero>
            <div className="flex flex-col gap-0.5">
              <span className="text-sm font-semibold">{titulo}</span>
              <span className="text-[13px] text-pizarra-500">{detalle}</span>
            </div>
          </li>
        ))}
      </ol>

      <div className="mt-auto flex flex-col gap-2.5">
        <BotonLink variante="organizador" grande className="w-full" to={ruta}>
          {boton}
        </BotonLink>
        <span className="text-center text-sm text-pizarra-500">{nota}</span>
      </div>
    </section>
  );
}

const pasosTorneo: Paso[] = [
  { titulo: 'Formato', detalle: 'Zonas y cuadros, con cuántos jugadores' },
  { titulo: 'Inscripción', detalle: 'Precio, cupo y hasta cuándo se anotan' },
  { titulo: 'Link', detalle: 'Lo pasás por el grupo y se anotan pagando' },
];

const pasosCircuito: Paso[] = [
  { titulo: 'Categorías', detalle: 'Las que tenga tu circuito, cada una con su ranking' },
  { titulo: 'Torneos del calendario', detalle: 'Los que se repiten cada año' },
  { titulo: 'Tabla de puntos', detalle: 'Cuánto suma cada instancia' },
];

const icono = 'flex size-[52px] shrink-0 items-center justify-center rounded-tarjeta';

type Props = {
  nombre: string;
  jugadores: number;
  usaRanking: boolean;
  primerosPasos: EstadoDePrimerosPasos;
};

// Un colaborador solo arma torneos (decisión 227): un camino, sin lo del circuito.
export function InicioSinTorneosDelColaborador({ nombre, organizacion }: { nombre: string; organizacion: string }) {
  return (
    <main className="flex flex-col gap-[22px] px-4 pt-[26px] pb-7 md:px-7">
      <div className="flex flex-col gap-[7px]">
        <h1 className="font-display text-[28px] font-semibold tracking-[-0.02em]">Hola, {nombre}</h1>
        <p className="text-[15px] text-pizarra-500">{organizacion} todavía no tiene torneos.</p>
      </div>
      <div className="max-w-[560px]">
        <CrearTorneo boton="Crear el primer torneo" />
      </div>
    </main>
  );
}

function CrearTorneo({ boton, etiqueta }: { boton: string; etiqueta?: ReactNode }) {
  return (
    <Camino
      icono={
        <div className={`${icono} bg-lona-fondo text-lona-texto`}>
          <IconoMas className="size-[22px] stroke-[2.4]" />
        </div>
      }
      titulo="Crear un torneo"
      etiqueta={etiqueta}
      descripcion="Elegís el formato, la fecha y el precio, y compartís el link de inscripción. Al terminar tenés la tabla de posiciones."
      pasos={pasosTorneo}
      boton={boton}
      ruta="/torneos/nuevo"
      nota={
        <>
          Te lleva <Numero>2</Numero> minutos
        </>
      }
    />
  );
}

// Primera vez: dos caminos con el mismo peso. Un torneo suelto no pide configurar nada antes; el
// circuito con ranking se configura primero. Cualquiera de los dos deja hacer el otro después.
export function InicioSinTorneos({ nombre, jugadores, usaRanking, primerosPasos }: Props) {
  return (
    <>
      <div className="flex flex-col gap-[7px] px-4 pt-[26px] pb-[22px] md:px-7">
        <h1 className="text-[28px] font-display font-semibold tracking-[-0.02em]">Hola, {nombre}</h1>
        <p className="text-[15px] text-pizarra-500">Todavía no tenés torneos. Elegí cómo arrancar: el otro camino lo podés sumar después.</p>
      </div>

      <main className="grid items-start gap-[22px] px-4 pb-7 md:px-7 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="grid gap-4 md:grid-cols-2">
          <CrearTorneo boton="Crear mi primer torneo" etiqueta={<Etiqueta>Lo más rápido</Etiqueta>} />
          <Camino
            icono={
              <div className={`${icono} bg-noche text-white`}>
                <IconoRanking className="size-[22px] stroke-[2.4]" />
              </div>
            }
            titulo="Armar un circuito"
            etiqueta={<Etiqueta variante="noche">Con ranking anual</Etiqueta>}
            descripcion="Cargás tus categorías, los torneos del calendario y la tabla de puntos. Cada torneo va sumando y el ranking se arma solo."
            pasos={pasosCircuito}
            boton="Configurar mi circuito"
            ruta="/circuito"
            nota="Ahora o después de tu primer torneo"
          />
        </div>

        <aside className="flex flex-col gap-4">
          <PrimerosPasos {...primerosPasos} apilada />
          <ResumenOrganizacion
            titulo="Tu organización"
            filas={[
              { rotulo: 'Torneos', valor: 0 },
              { rotulo: 'Jugadores en el padrón', valor: jugadores },
              { rotulo: 'Ranking anual', valor: usaRanking ? 'activo' : 'sin activar', variante: 'texto' },
            ]}
          />

          <div className="flex flex-col gap-[9px] rounded-tarjeta border border-linea bg-papel p-[18px]">
            <h2 className="text-sm font-semibold">¿Ya tenés tu ranking o un torneo en juego en una planilla?</h2>
            <p className="text-sm leading-normal text-pizarra-500">
              Subí el ranking, una planilla por categoría, y cargamos a los jugadores con sus puntos. Si un torneo ya empezó,
              subí el PDF de sus zonas y lo creamos con sus resultados.
            </p>
            <Link to="/padron/importar" className="mt-0.5 self-start text-sm font-medium hover:text-pizarra-500">
              Importar el ranking →
            </Link>
            <Link to="/padron/importar?para=torneo" className="self-start text-sm font-medium hover:text-pizarra-500">
              Importar un torneo que ya empezó →
            </Link>
          </div>
        </aside>
      </main>
    </>
  );
}
