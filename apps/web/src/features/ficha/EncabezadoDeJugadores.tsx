import { EncabezadoOrganizador } from '../../components/EncabezadoOrganizador';
import { Migas, type Miga } from '../../components/Migas';
import type { Sesion } from '../auth/sesion';
import { useCerrarSesion } from '../auth/useCerrarSesion';
import { inicialesDeLaCuenta, navegacionOrganizador } from '../organizador/encabezado';

type Props = {
  sesion: Sesion;
  // Las migas entre «Jugadores» y donde se está, como la ficha en el cara a cara.
  intermedias?: Miga[];
  // La última miga, sin link. Mientras carga, la pantalla manda un nombre genérico.
  aqui: string;
};

// Quien administra el circuito ve las páginas públicas de un jugador (la ficha y el cara a cara) con
// su encabezado, en Jugadores y con las migas desde ahí (decisiones 190 y 196).
export function EncabezadoDeJugadores({ sesion, intermedias = [], aqui }: Props) {
  const cerrarSesion = useCerrarSesion();
  return (
    <>
      <EncabezadoOrganizador
        organizacion={sesion.organizacion.nombre}
        navegacion={navegacionOrganizador}
        activo="Jugadores"
        iniciales={inicialesDeLaCuenta(sesion.usuario)}
        alSalir={cerrarSesion}
      />
      <div className="border-b border-linea px-4 py-[18px] md:px-7">
        <Migas anteriores={[{ etiqueta: 'Jugadores', ruta: '/padron' }, ...intermedias]}>
          <span className="font-medium text-noche">{aqui}</span>
        </Migas>
      </div>
    </>
  );
}
