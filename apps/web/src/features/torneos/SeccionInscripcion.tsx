import { type DatosConvocatoria } from '@setpoint/shared';
import { Link } from 'react-router-dom';
import { Campo } from '../../components/Campo';
import { Chip } from '../../components/Chip';
import { Tarjeta } from '../../components/Tarjeta';
import { MensajeError } from '../../components/Aviso';
import { soyTitular } from '../auth/sesion';
import { aEntero } from './texto';
import type { ErroresConvocatoria } from './useConvocatoria';

// Los mismos topes que convocatoriaSchema.
const MAXIMO_PRECIO = 10_000_000;
const MAXIMO_CUPO = 256;
const MAXIMO_HORAS_LISTA = 72;

const MODOS: { valor: DatosConvocatoria['modoInscripcion']; etiqueta: string }[] = [
  { valor: 'cerrada', etiqueta: 'Solo el padrón' },
  { valor: 'con_aprobacion', etiqueta: 'Piden y aprobás' },
  { valor: 'abierta', etiqueta: 'Cualquiera' },
];

type Inscripcion = Pick<
  DatosConvocatoria,
  'precio' | 'categorias' | 'cierreInscripcion' | 'modoInscripcion' | 'tieneListaEspera' | 'horasReservaListaEspera'
>;

type Props = Inscripcion & {
  cantidadGrupos: number;
  jugadoresPorGrupo: number;
  padronVacio: boolean;
  errores: ErroresConvocatoria;
  alCambiar: <K extends keyof Inscripcion>(campo: K, valor: DatosConvocatoria[K]) => void;
};

export function SeccionInscripcion({
  precio,
  categorias,
  cierreInscripcion,
  modoInscripcion,
  tieneListaEspera,
  horasReservaListaEspera,
  cantidadGrupos,
  jugadoresPorGrupo,
  padronVacio,
  errores,
  alCambiar,
}: Props) {
  function cambiarCupo(indice: number, cupo: number) {
    alCambiar(
      'categorias',
      categorias.map((c, i) => (i === indice ? { ...c, cupo } : c)),
    );
  }

  return (
    <Tarjeta className="flex flex-col gap-4 p-5">
      <h2 className="text-[17px] font-semibold">Inscripción</h2>

      <div className="grid gap-3.5 sm:grid-cols-3">
        <div className="flex flex-col gap-2">
          <Campo
            id="torneo-importe"
            rotulo="Importe"
            numerico
            inputMode="numeric"
            placeholder="$0"
            value={precio ? `$${precio.toLocaleString('es-AR')}` : ''}
            onChange={(e) => alCambiar('precio', aEntero(e.target.value, MAXIMO_PRECIO))}
            aria-invalid={errores.precio ? true : undefined}
            aria-describedby={errores.precio ? 'torneo-importe-error' : undefined}
            ayuda="Lo que paga cada jugador al inscribirse, con Mercado Pago. Con $0, el torneo es gratis."
          />
          <MensajeError id="torneo-importe-error">{errores.precio}</MensajeError>
        </div>

        {/* El cupo es por categoría: cada una es un torneo aparte (docs/decisiones/003). */}
        {categorias.map(({ categoria, cupo }, i) => {
          const id = `torneo-cupo-${i}`;
          const error = errores[`categorias.${i}.cupo`];
          return (
            <div key={categoria} className="flex flex-col gap-2">
              <Campo
                id={id}
                rotulo={categorias.length === 1 ? 'Cupo' : `Cupo de ${categoria}`}
                numerico
                inputMode="numeric"
                sufijo={`${cantidadGrupos} × ${jugadoresPorGrupo}`}
                value={cupo || ''}
                onChange={(e) => cambiarCupo(i, aEntero(e.target.value, MAXIMO_CUPO))}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? `${id}-error` : undefined}
                ayuda={`Cuántos se pueden inscribir. Por defecto, los que entran en las zonas: ${cantidadGrupos} de ${jugadoresPorGrupo}. Con el cupo lleno, quien llega después va a la lista de espera, si está prendida.`}
              />
              <MensajeError id={`${id}-error`}>{error}</MensajeError>
            </div>
          );
        })}

        <div className="flex flex-col gap-2">
          <Campo
            id="torneo-cierre"
            rotulo="Cierra"
            type="date"
            numerico
            value={cierreInscripcion ?? ''}
            onChange={(e) => alCambiar('cierreInscripcion', e.target.value || null)}
            aria-invalid={errores.cierreInscripcion ? true : undefined}
            aria-describedby={errores.cierreInscripcion ? 'torneo-cierre-error' : undefined}
            ayuda="La fecha límite que ven los jugadores en el link. La inscripción la cerrás vos, desde Inscripciones."
          />
          <MensajeError id="torneo-cierre-error">{errores.cierreInscripcion}</MensajeError>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <h3 className="text-[13px] font-semibold text-pizarra-500">Quién se puede inscribir</h3>
        <div className="flex flex-wrap gap-2">
          {MODOS.map(({ valor, etiqueta }) => (
            <Chip
              key={valor}
              activo={modoInscripcion === valor}
              // Con el padrón vacío no se podría anotar nadie (decisión 092).
              disabled={padronVacio && valor === 'cerrada' && modoInscripcion !== 'cerrada'}
              className="disabled:cursor-not-allowed disabled:opacity-40"
              onClick={() => alCambiar('modoInscripcion', valor)}
            >
              {etiqueta}
            </Chip>
          ))}
        </div>
        {padronVacio && (
          <p className={`text-[13px] leading-[1.45] ${modoInscripcion === 'cerrada' ? 'font-medium text-noche' : 'text-pizarra-500'}`}>
            {modoInscripcion === 'cerrada' ? 'Con el padrón vacío no se puede anotar nadie. ' : 'Tu padrón está vacío. '}
            {soyTitular() ? (
              <>
                Para usar "Solo el padrón",{' '}
                <Link to="/padron/importar" className="font-medium text-noche underline">
                  importá tu planilla
                </Link>{' '}
                o{' '}
                <Link to="/padron" className="font-medium text-noche underline">
                  cargá tus jugadores
                </Link>
                .
              </>
            ) : (
              'Los jugadores los carga quien administra el circuito.'
            )}
          </p>
        )}
      </div>

      {/* Cuando se libera un lugar, el primero de la lista lo tiene guardado este tiempo para pagar (decisión 076). */}
      {tieneListaEspera && (
        <div className="grid gap-3.5 sm:grid-cols-3">
          <div className="flex flex-col gap-2">
            <Campo
              id="torneo-horas-lista"
              rotulo="Tiempo para pagar un lugar liberado"
              numerico
              inputMode="numeric"
              sufijo={horasReservaListaEspera === 1 ? 'hora' : 'horas'}
              value={horasReservaListaEspera || ''}
              onChange={(e) => alCambiar('horasReservaListaEspera', aEntero(e.target.value, MAXIMO_HORAS_LISTA))}
              aria-invalid={errores.horasReservaListaEspera ? true : undefined}
              aria-describedby={errores.horasReservaListaEspera ? 'torneo-horas-lista-error' : 'torneo-horas-lista-ayuda'}
            />
            <MensajeError id="torneo-horas-lista-error">{errores.horasReservaListaEspera}</MensajeError>
          </div>
          <p id="torneo-horas-lista-ayuda" className="self-center text-[13px] text-pizarra-500 sm:col-span-2">
            Cuando alguien se baja, el primero de la lista de espera recibe un email y tiene este tiempo para pagar. Si no paga, pasa al
            siguiente.
          </p>
        </div>
      )}
    </Tarjeta>
  );
}
