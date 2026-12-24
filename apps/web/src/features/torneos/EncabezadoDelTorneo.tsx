import { pestanasDelTorneo, type PestanaDelTorneo } from '@setpoint/shared';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BotonLink } from '../../components/Boton';
import { EncabezadoOrganizador } from '../../components/EncabezadoOrganizador';
import { EstadoDelTorneo } from '../../components/EstadoDelTorneo';
import { IconoEngranaje } from '../../components/IconoEngranaje';
import { Migas } from '../../components/Migas';
import type { Sesion } from '../auth/sesion';
import { useCerrarSesion } from '../auth/useCerrarSesion';
import { inicialesDeLaCuenta, navegacionOrganizador } from '../organizador/encabezado';
import { ColumnaDelTorneo } from './ColumnaDelTorneo';
import { pasoQueFalta } from './pasoQueFalta';
import { useNavegacionDelTorneo } from './useNavegacionDelTorneo';

// La ruta de cada pestaña cuelga de /torneos/:id. El motivo se muestra al tocar una apagada.
const PESTANAS: Record<PestanaDelTorneo, { etiqueta: string; ruta: string; motivo: string }> = {
  inscripciones: { etiqueta: 'Inscripciones', ruta: 'inscripciones', motivo: '' },
  zonas: { etiqueta: 'Zonas', ruta: 'sorteo', motivo: 'Las zonas se sortean cuando cierra la inscripción.' },
  tablero: { etiqueta: 'Tablero', ruta: 'tablero', motivo: 'El tablero aparece cuando se confirma el sorteo de zonas.' },
  resultados: {
    etiqueta: 'Resultados',
    ruta: 'resultados',
    motivo: 'Los resultados se cargan cuando se confirma el sorteo de zonas.',
  },
  cierre: { etiqueta: 'Cierre', ruta: 'cierre', motivo: 'El torneo se cierra cuando se definen los campeones.' },
};

// En el celular cada pestaña ocupa su celda de la grilla, sin margen y centrada, para que el subrayado
// quede debajo de la palabra; desde sm, el de siempre.
const pestana = 'flex h-11 items-center justify-center border-b-2 text-[15px] -mb-px sm:justify-start sm:px-3';

type Props = {
  sesion: Sesion;
  torneoId: number;
  // La pantalla en la que se está.
  actual?: PestanaDelTorneo;
  // Fuera de las cinco pantallas (la ficha de un jugador, decisión 190): la última miga y el título.
  aqui?: string;
  // Sin las pantallas del torneo: ni la columna ni las pestañas. La ficha del jugador las saca
  // (decisión 192), y la página no deja md:pl-16.
  sinPantallas?: boolean;
};

// El encabezado de las pantallas de un torneo: el de la organización y, debajo, la franja con las
// migas hasta el torneo (decisión 100). Las pantallas del torneo, iguales en las cinco (decisión 095),
// van en pestañas debajo de 768 px y en la columna de íconos desde ahí (decisión 177); quien usa el
// encabezado deja `md:pl-16` para la columna. Las que todavía no aplican se ven apagadas y, al
// tocarlas, dicen por qué y llevan a lo que hay que hacer antes.
export function EncabezadoDelTorneo({ sesion, torneoId, actual, aqui, sinPantallas = false }: Props) {
  const cerrarSesion = useCerrarSesion();
  const navegacion = useNavegacionDelTorneo(sesion.organizacion.slug, torneoId);
  const [apagadaTocada, setApagadaTocada] = useState<PestanaDelTorneo | null>(null);
  const datos = navegacion.data;
  // Sin los datos del torneo, el título lleva solo la pantalla.
  const pantalla = aqui ?? (actual ? PESTANAS[actual].etiqueta : null);
  const titulo = [...(pantalla ? [pantalla] : []), ...(datos ? [datos.nombre] : []), sesion.organizacion.nombre].join(' · ');
  const paso = datos ? pasoQueFalta(datos) : null;
  const alTocarApagada = (clave: PestanaDelTorneo) => setApagadaTocada(apagadaTocada === clave ? null : clave);

  return (
    <>
      <title>{titulo}</title>
      {/* Las pantallas del torneo se abren desde el inicio. */}
      <EncabezadoOrganizador
        organizacion={sesion.organizacion.nombre}
        navegacion={navegacionOrganizador}
        activo="Inicio"
        iniciales={inicialesDeLaCuenta(sesion.usuario)}
        alSalir={cerrarSesion}
        // La página deja md:pl-16 para la columna; el encabezado sigue de borde a borde.
        className={sinPantallas ? '' : 'md:-ml-16'}
      />

      {/* Sin la respuesta, la franja ocupa su lugar vacía: al llegar no empuja la pantalla. Si falla, la
          pantalla ya dice lo suyo. */}
      {!navegacion.isError && (
        <div className="border-b border-linea px-4 pt-[18px] md:px-7 md:pb-[18px]">
          <div className="flex min-h-10 items-start justify-between gap-x-3 sm:items-center">
            {datos && (
              <>
                <div className="flex min-w-0 flex-wrap items-center gap-3">
                  {/* El tercer nivel es la pestaña activa, justo debajo. Fuera de las cinco pantallas, como
                      en la ficha de un jugador, el torneo es un link y lo último es dónde se está. */}
                  {aqui ? (
                    <Migas
                      anteriores={[
                        { etiqueta: 'Inicio', ruta: '/inicio' },
                        { etiqueta: datos.nombre, ruta: `/torneos/${torneoId}/${PESTANAS[datos.disponibles.tablero ? 'tablero' : 'inscripciones'].ruta}` },
                      ]}
                    >
                      <span className="font-medium text-noche">{aqui}</span>
                    </Migas>
                  ) : (
                    <Migas anteriores={[{ etiqueta: 'Inicio', ruta: '/inicio' }]}>
                      <span className="font-medium text-noche">{datos.nombre}</span>
                    </Migas>
                  )}
                  <EstadoDelTorneo estado={datos.estado} />
                </div>
                {/* La edición vuelve, por sus migas, a esta categoría y no a la primera de la convocatoria. El
                    engranaje es el de la fila del inicio (decisiones 101 y 219), y siempre queda arriba a la
                    derecha, en el celular a la altura de las migas: el dibujo, y no su área de toque, termina
                    donde termina la página. */}
                {datos.sePuedeEditar && !aqui && (
                  <BotonLink
                    to={`/torneos/${datos.convocatoriaId}`}
                    state={{ desde: torneoId }}
                    variante="suave"
                    soloIcono="Editar el torneo"
                    className="-mt-2 -mr-3 sm:-my-0.5"
                  >
                    <IconoEngranaje className="size-5" />
                  </BotonLink>
                )}
              </>
            )}
          </div>

          {/* Las cinco en una fila miden 444 px y en un celular de 360 hay 328: debajo de sm van en una
              grilla de tres columnas, y la fila de arriba lleva su línea de base (decisión 110). */}
          {!sinPantallas && (
          <nav aria-label="Pantallas del torneo" className="mt-2.5 grid min-h-11 grid-cols-3 sm:flex sm:flex-wrap sm:gap-x-1 md:hidden">
            {datos &&
              pestanasDelTorneo.map((clave, i) => {
                const { etiqueta, ruta } = PESTANAS[clave];
                const base = i < 3 ? 'max-sm:border-linea-suave' : '';
                if (clave === actual) {
                  return (
                    <Link key={clave} to={`/torneos/${torneoId}/${ruta}`} aria-current="page" className={`${pestana} border-noche font-semibold`}>
                      {etiqueta}
                    </Link>
                  );
                }
                if (datos.disponibles[clave]) {
                  return (
                    <Link
                      key={clave}
                      to={`/torneos/${torneoId}/${ruta}`}
                      className={`${pestana} border-transparent ${base} font-medium text-pizarra-700 hover:text-noche`}
                    >
                      {etiqueta}
                    </Link>
                  );
                }
                return (
                  <button
                    key={clave}
                    type="button"
                    aria-disabled="true"
                    aria-describedby={apagadaTocada === clave ? 'motivo-pestana' : undefined}
                    onClick={() => alTocarApagada(clave)}
                    className={`${pestana} cursor-default border-transparent ${base} font-medium text-pizarra-400`}
                  >
                    {etiqueta}
                  </button>
                );
              })}
          </nav>
          )}
        </div>
      )}

      {datos && !sinPantallas && (
        <ColumnaDelTorneo
          pantallas={pestanasDelTorneo.map((clave) => ({
            clave,
            etiqueta: PESTANAS[clave].etiqueta,
            ruta: `/torneos/${torneoId}/${PESTANAS[clave].ruta}`,
            estado: clave === actual ? 'actual' : datos.disponibles[clave] ? 'disponible' : 'apagada',
          }))}
          alTocarApagada={alTocarApagada}
          motivoId={apagadaTocada ? 'motivo-pestana' : undefined}
        />
      )}

      <p id="motivo-pestana" aria-live="polite" className={apagadaTocada ? 'px-4 pt-3 text-sm text-pizarra-500 md:px-7' : 'sr-only'}>
        {apagadaTocada && PESTANAS[apagadaTocada].motivo}
        {/* Si lo que falta se hace en esta misma pantalla, alcanza con decirlo. */}
        {apagadaTocada && paso && paso.pantalla !== actual && (
          <>
            {' '}
            <Link to={paso.ruta} className="font-medium text-noche underline underline-offset-4 hover:text-pizarra-700">
              {paso.texto}
            </Link>
          </>
        )}
      </p>
    </>
  );
}
