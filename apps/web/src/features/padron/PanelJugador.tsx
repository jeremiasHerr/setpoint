import type { DatosCrearJugador, JugadorPadron } from '@setpoint/shared';
import { useState, type FormEvent, type ReactNode } from 'react';
import { Aviso, MensajeError } from '../../components/Aviso';
import { Boton } from '../../components/Boton';
import { Campo } from '../../components/Campo';
import { Numero } from '../../components/Numero';
import { Tarjeta } from '../../components/Tarjeta';
import { Dato } from '../revisiones/piezas';
import { vinculadoEl } from './vinculacion';

export type ErroresJugador = {
  campos?: Partial<Record<keyof DatosCrearJugador, string>>;
  general?: string;
};

type Props = {
  categorias: string[];
  conRanking: boolean;
  // Sin jugador, el panel da de alta; con jugador, lo edita.
  jugador?: JugadorPadron;
  enviando?: boolean;
  errores?: ErroresJugador;
  alGuardar: (datos: DatosCrearJugador) => void;
  alCambiarActivo?: (activo: boolean) => void;
  alDesvincular?: () => void;
  alCancelar?: () => void;
  // Volver a mandar el mail con sus torneos al email guardado (decisión 174).
  alReenviarInvitacion?: () => void;
  reenvio?: { enCurso: boolean; hecho: boolean; error?: string };
  // Sus casilleros del ranking, para corregirlos (decisión 212). Los arma la página, que tiene el circuito.
  puntos?: ReactNode;
};

// El select vacío es "sin categoría": la API lo recibe como null.
const SIN_CATEGORIA = '';

export function PanelJugador({
  categorias,
  conRanking,
  jugador,
  enviando = false,
  errores = {},
  alGuardar,
  alCambiarActivo,
  alDesvincular,
  alCancelar,
  alReenviarInvitacion,
  reenvio,
  puntos,
}: Props) {
  const campos = errores.campos ?? {};
  const editando = jugador !== undefined;

  const [nombre, setNombre] = useState(jugador?.nombre ?? '');
  const [apellido, setApellido] = useState(jugador?.apellido ?? '');
  const [categoria, setCategoria] = useState(editando ? (jugador.categoria ?? SIN_CATEGORIA) : (categorias[0] ?? SIN_CATEGORIA));
  const [telefono, setTelefono] = useState(jugador?.telefono ?? '');
  const [email, setEmail] = useState(jugador?.email ?? '');
  // Con cuenta, el email es el de la persona: se ve en Vinculación y no se edita (04 §5.3).
  const conCuenta = Boolean(jugador?.cuenta);
  // "Volver a mandar" solo con el email ya guardado: si lo cambió, la invitación sale al guardar.
  const puedeReenviar = editando && !conCuenta && jugador.email !== '' && email.trim().toLowerCase() === jugador.email;

  function manejarEnvio(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    alGuardar({ nombre, apellido, categoria: categoria === SIN_CATEGORIA ? null : categoria, telefono, email });
  }

  function propsDeError(campo: keyof DatosCrearJugador) {
    return campos[campo]
      ? { 'aria-invalid': true, 'aria-describedby': `jugador-${campo}-error` }
      : {};
  }

  return (
    <Tarjeta className="p-5">
      <form onSubmit={manejarEnvio} className="flex flex-col gap-4">
        <h2 className="text-[17px] font-semibold">{editando ? 'Editar jugador' : 'Agregar jugador'}</h2>

        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-2">
            <Campo
              id="jugador-nombre"
              rotulo="Nombre"
              autoComplete="off"
              required
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              {...propsDeError('nombre')}
            />
            <MensajeError id="jugador-nombre-error">{campos.nombre}</MensajeError>
          </div>
          <div className="flex flex-col gap-2">
            <Campo
              id="jugador-apellido"
              rotulo="Apellido"
              autoComplete="off"
              required
              value={apellido}
              onChange={(e) => setApellido(e.target.value)}
              {...propsDeError('apellido')}
            />
            <MensajeError id="jugador-apellido-error">{campos.apellido}</MensajeError>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="jugador-categoria" className="text-[13px] font-semibold text-pizarra-500">
            Categoría
          </label>
          <div className="relative">
            <select
              id="jugador-categoria"
              value={categoria}
              onChange={(e) => setCategoria(e.target.value)}
              className="h-12 w-full appearance-none rounded-control border border-borde-campo bg-papel pr-10 pl-3.5 text-[15px] text-noche outline-none focus:border-2 focus:border-noche focus:pl-[13px]"
              {...propsDeError('categoria')}
            >
              {categorias.map((nombreCategoria) => (
                <option key={nombreCategoria} value={nombreCategoria}>
                  {nombreCategoria}
                </option>
              ))}
              <option value={SIN_CATEGORIA}>Sin categoría</option>
            </select>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" className="pointer-events-none absolute top-1/2 right-3.5 size-[13px] -translate-y-1/2 text-pizarra-500" aria-hidden="true">
              <path d="M6 9l6 6 6-6" />
            </svg>
          </div>
          <MensajeError id="jugador-categoria-error">{campos.categoria}</MensajeError>
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="jugador-telefono" className="text-[13px] font-semibold text-pizarra-500">
            Teléfono <span className="font-normal">— opcional</span>
          </label>
          <input
            id="jugador-telefono"
            type="tel"
            autoComplete="off"
            value={telefono}
            onChange={(e) => setTelefono(e.target.value)}
            placeholder="Para avisarle cambios de horario"
            className="h-12 rounded-control border border-borde-campo px-3.5 font-mono text-[15px] text-noche tabular-nums outline-none placeholder:font-sans placeholder:text-pizarra-450 focus:border-2 focus:border-noche focus:px-[13px]"
            {...propsDeError('telefono')}
          />
          <MensajeError id="jugador-telefono-error">{campos.telefono}</MensajeError>
        </div>

        {!conCuenta && (
          <div className="flex flex-col gap-2">
            <label htmlFor="jugador-email" className="text-[13px] font-semibold text-pizarra-500">
              Email <span className="font-normal">— opcional</span>
            </label>
            <input
              id="jugador-email"
              type="email"
              autoComplete="off"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Para que siga sus partidos"
              aria-describedby={campos.email ? 'jugador-email-error' : 'jugador-email-ayuda'}
              className="h-12 rounded-control border border-borde-campo px-3.5 text-[15px] text-noche outline-none placeholder:text-pizarra-450 focus:border-2 focus:border-noche focus:px-[13px] aria-invalid:border-2 aria-invalid:border-noche aria-invalid:px-[13px]"
              aria-invalid={campos.email ? true : undefined}
            />
            <MensajeError id="jugador-email-error">{campos.email}</MensajeError>
            <p id="jugador-email-ayuda" className="text-[13px] leading-[1.45] text-pizarra-450">
              Al guardar le mandamos un mail con sus torneos en juego: su zona, sus rivales y el link. Cuando entre a Setpoint con este email, ve sus partidos.
            </p>
            {puedeReenviar && (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <button
                  type="button"
                  onClick={alReenviarInvitacion}
                  disabled={reenvio?.enCurso}
                  className="rounded-[4px] text-sm font-medium text-noche underline underline-offset-[3px] hover:text-pizarra-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-noche disabled:opacity-60"
                >
                  {reenvio?.enCurso ? 'Mandando…' : 'Volver a mandar el mail'}
                </button>
                <span role="status" className="text-[13px] text-pizarra-500">
                  {reenvio?.hecho && !reenvio.enCurso ? `Se la mandamos de nuevo a ${jugador.email}.` : ''}
                </span>
                {reenvio?.error && <MensajeError>{reenvio.error}</MensajeError>}
              </div>
            )}
          </div>
        )}

        {conRanking && (
          <p className="rounded-control bg-niebla p-[13px] text-[13px] leading-[1.45] text-pizarra-500">
            {editando ? (
              'Si le cambiás la categoría, suma desde cero en la nueva. Sus puntos de la anterior quedan guardados.'
            ) : (
              <>
                Entra con <Numero className="text-noche">0</Numero> puntos y sube cuando juegue. Le toma unos cuatro torneos
                alcanzar a la mayoría.
              </>
            )}
          </p>
        )}

        {errores.general && (
          <Aviso>
            {errores.general}
          </Aviso>
        )}

        <div className="flex flex-col gap-2.5">
          <Boton type="submit" variante="organizador" className="h-11 w-full" disabled={enviando}>
            {editando ? 'Guardar cambios' : 'Agregar al padrón'}
          </Boton>

          {editando && (
            <>
              <Boton className="w-full" disabled={enviando} onClick={() => alCambiarActivo?.(!jugador.activo)}>
                {jugador.activo ? 'Dar de baja' : 'Reactivar'}
              </Boton>
              <p className="text-[13px] leading-[1.45] text-pizarra-500">
                {jugador.activo
                  ? 'Deja de aparecer en el ranking. Sus puntos y sus partidos quedan guardados por si vuelve.'
                  : 'Vuelve al ranking con los puntos que tenía.'}
              </p>

              {puntos}

              {jugador.cuenta && (
                <div className="flex flex-col gap-3 border-t border-linea pt-4">
                  <h3 className="text-[15px] font-semibold">Vinculación</h3>
                  <Dato rotulo="Cuenta">
                    <span className="break-all">{jugador.cuenta.email}</span>
                  </Dato>
                  <Dato rotulo="Vinculado">{vinculadoEl(jugador)}</Dato>
                  <Dato rotulo="Inscripciones">
                    {jugador.inscripciones.length === 0
                      ? 'ninguna en curso'
                      : jugador.inscripciones.map((i) => (
                          // Una por renglón, para que el estado no quede cortado del torneo.
                          <span key={i.torneo} className="block">
                            {i.torneo} · {i.estado}
                          </span>
                        ))}
                  </Dato>
                  <div className="flex flex-col gap-2 pt-1">
                    <Boton className="self-start" disabled={enviando} onClick={alDesvincular}>
                      Desvincular
                    </Boton>
                    <p className="text-[13px] leading-[1.45] text-pizarra-500">
                      El perfil queda libre para que lo reclame su dueño. No cambia el email de nadie, y las inscripciones quedan en el perfil.
                    </p>
                  </div>
                </div>
              )}
              <button
                type="button"
                onClick={alCancelar}
                className="self-center text-sm font-medium text-noche hover:text-pizarra-500"
              >
                Cancelar
              </button>
            </>
          )}
        </div>
      </form>
    </Tarjeta>
  );
}
