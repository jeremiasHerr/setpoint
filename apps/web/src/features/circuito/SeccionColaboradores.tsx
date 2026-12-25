import { MAXIMO_COLABORADORES, type Colaboradores } from '@setpoint/shared';
import { useState, type FormEvent, type ReactNode } from 'react';
import { Aviso, MensajeError } from '../../components/Aviso';
import { Boton } from '../../components/Boton';
import { Campo } from '../../components/Campo';
import { Confirmacion } from '../../components/Confirmacion';
import { Tarjeta } from '../../components/Tarjeta';
import { ErrorApi } from '../../lib/api';
import { useColaboradores, useInvitarColaborador, useSacarColaborador } from './useColaboradores';

type Colaborador = Colaboradores['colaboradores'][number];

function mensajeAlInvitar(error: Error) {
  if (!(error instanceof ErrorApi)) return 'Algo salió mal. Probá de nuevo.';
  switch (error.codigo) {
    case 'DATOS_INVALIDOS':
      return error.campos.email ?? 'Revisá el email.';
    case 'YA_ADMINISTRA':
      return 'Ya organiza con vos.';
    case 'ADMINISTRA_OTRO_CIRCUITO':
      return 'Ese email ya organiza otro circuito en Setpoint. Invitalo con otro email.';
    case 'DEMASIADOS_COLABORADORES':
      return `Podés tener hasta ${MAXIMO_COLABORADORES}, contando las invitaciones. Sacá a alguien para sumar a otra persona.`;
    case 'DEMASIADOS_PEDIDOS':
      return 'Mandaste muchas invitaciones seguidas. Probá de nuevo en unos minutos.';
    case 'TOPE_DE_CORREOS':
      return 'Tu circuito ya mandó todos los mails de hoy. Probá de nuevo mañana.';
    case 'SIN_CONEXION':
      return 'No pudimos conectarnos. Revisá tu conexión y probá de nuevo.';
    default:
      return 'No pudimos mandar la invitación. Probá de nuevo en unos minutos.';
  }
}

// A quiénes sumó el titular para que lo ayuden con los torneos (decisión 227). Como Mercado Pago, no es
// parte del autoguardado: invitar y sacar son acciones, con sus propias rutas.
export function SeccionColaboradores({ slug }: { slug: string }) {
  const lista = useColaboradores(slug);
  const invitar = useInvitarColaborador(slug);
  const sacar = useSacarColaborador(slug);
  const [invitando, setInvitando] = useState(false);
  const [email, setEmail] = useState('');
  const [aSacar, setASacar] = useState<Colaborador | null>(null);

  function cerrar() {
    setInvitando(false);
    setEmail('');
  }

  function manejarEnvio(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    invitar.mutate(email, { onSuccess: cerrar });
  }

  const { colaboradores = [], invitaciones = [] } = lista.data ?? {};

  return (
    <Tarjeta className="flex flex-col gap-4 p-5">
      <div className="flex flex-col gap-[5px]">
        <h2 className="text-[17px] font-semibold">Quiénes organizan con vos</h2>
        <p className="max-w-[560px] text-sm leading-normal text-pizarra-500">
          Invitá por email a quien te ayuda con los torneos: los arma, maneja las inscripciones, sortea y carga los resultados. No
          puede tocar Mercado Pago, esta pantalla ni tus jugadores.
        </p>
      </div>

      {lista.error && <Aviso>No pudimos cargar la lista. Recargá la página.</Aviso>}

      {colaboradores.length + invitaciones.length > 0 && (
        <ul className="flex flex-col gap-2">
          {colaboradores.map((c) => (
            <Fila key={c.id} titulo={`${c.nombre} ${c.apellido}`} detalle={c.email}>
              <Boton onClick={() => setASacar(c)}>Sacar</Boton>
            </Fila>
          ))}
          {invitaciones.map(({ id, email, vencida }) => (
            <Fila key={`invitacion-${id}`} titulo={email} detalle={vencida ? 'La invitación venció' : 'Todavía no aceptó la invitación'}>
              <Boton disabled={invitar.isPending} onClick={() => invitar.mutate(email)}>
                {invitar.isPending && invitar.variables === email ? 'Mandando…' : 'Mandar de nuevo'}
              </Boton>
              <Boton disabled={sacar.isPending} onClick={() => sacar.mutate({ invitacion: id })}>
                Cancelar
              </Boton>
            </Fila>
          ))}
        </ul>
      )}

      {/* El error de «Mandar de nuevo» y el de «Cancelar», que no tienen un campo donde mostrarse. */}
      {!invitando && invitar.error && <Aviso>{mensajeAlInvitar(invitar.error)}</Aviso>}
      {!aSacar && sacar.error && <Aviso>No pudimos cancelarla. Probá de nuevo.</Aviso>}
      {!invitando && invitar.isSuccess && (
        <p role="status" className="text-sm font-medium text-noche">
          Le mandamos la invitación a {invitar.variables.trim().toLowerCase()}. Vale por una semana.
        </p>
      )}

      {invitando ? (
        <form onSubmit={manejarEnvio} className="flex flex-col gap-3 rounded-control bg-niebla p-3">
          <Campo
            id="colaborador-email"
            rotulo="Su email"
            type="email"
            autoFocus
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={invitar.error ? true : undefined}
            aria-describedby={invitar.error ? 'colaborador-email-error' : undefined}
          />
          <MensajeError id="colaborador-email-error">{invitar.error && mensajeAlInvitar(invitar.error)}</MensajeError>
          <div className="flex flex-wrap gap-2">
            <Boton type="submit" variante="organizador" disabled={invitar.isPending}>
              {invitar.isPending ? 'Mandando…' : 'Mandar la invitación'}
            </Boton>
            <Boton
              disabled={invitar.isPending}
              onClick={() => {
                cerrar();
                invitar.reset();
              }}
            >
              Cancelar
            </Boton>
          </div>
        </form>
      ) : (
        lista.data && (
          <Boton
            className="self-start"
            onClick={() => {
              invitar.reset();
              setInvitando(true);
            }}
          >
            Invitar a alguien
          </Boton>
        )
      )}

      <Confirmacion
        abierta={aSacar !== null}
        titulo={`¿Sacar a ${aSacar?.nombre} ${aSacar?.apellido}?`}
        consecuencias={['No va a poder entrar más a tus torneos, aunque tenga la sesión abierta.', 'Los torneos y los resultados que cargó quedan como están.']}
        accion="Sacar"
        accionEnCurso="Sacando…"
        enCurso={sacar.isPending}
        error={sacar.error && 'No pudimos sacarlo de la lista. Probá de nuevo.'}
        alCancelar={() => {
          setASacar(null);
          sacar.reset();
        }}
        alConfirmar={() => aSacar && sacar.mutate({ colaborador: aSacar.id }, { onSuccess: () => setASacar(null) })}
      />
    </Tarjeta>
  );
}

function Fila({ titulo, detalle, children }: { titulo: string; detalle: string; children: ReactNode }) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2.5 rounded-control border border-linea px-3.5 py-3">
      <div className="flex min-w-0 flex-col gap-0.5">
        {/* Un email largo se parte en cualquier lado, como en Mercado Pago. */}
        <p className="text-[15px] font-medium [overflow-wrap:anywhere]">{titulo}</p>
        <p className="text-sm text-pizarra-500 [overflow-wrap:anywhere]">{detalle}</p>
      </div>
      <div className="flex flex-wrap gap-2">{children}</div>
    </li>
  );
}
