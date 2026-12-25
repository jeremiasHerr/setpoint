import { useMutation } from '@tanstack/react-query';
import { LARGO_MINIMO_CONTRASENA } from '@setpoint/shared';
import { useId, useState, type FormEvent } from 'react';
import { MensajeError } from '../../components/Aviso';
import { CampoContrasena } from '../../components/CampoContrasena';
import { Confirmacion } from '../../components/Confirmacion';
import { ErrorApi } from '../../lib/api';
import { cambiarContrasena } from './api';
import { renovarToken } from './sesion';

type Props = {
  abierta: boolean;
  alCerrar: () => void;
};

function mensajeDe(error: Error | null): string | undefined {
  if (!error) return undefined;
  if (!(error instanceof ErrorApi)) return 'Algo salió mal. Probá de nuevo.';

  switch (error.codigo) {
    // Va debajo de su campo, no al pie.
    case 'CONTRASENA_INCORRECTA':
      return undefined;
    case 'DATOS_INVALIDOS':
      return error.campos.contrasenaNueva ?? error.campos.contrasenaActual ?? 'Revisá los datos.';
    case 'DEMASIADOS_PEDIDOS':
      return 'Hiciste muchos intentos. Esperá unos minutos y probá de nuevo.';
    case 'SIN_CONEXION':
      return 'No pudimos conectarnos. Revisá tu conexión y probá de nuevo.';
    default:
      return 'No pudimos guardar la contraseña. Probá de nuevo en unos minutos.';
  }
}

// Se abre desde el círculo de las iniciales del encabezado (decisión 162). Es el modal de las
// confirmaciones, con un formulario adentro: el fondo desenfocado, Escape y el foco ya los resuelve
// ese componente. Las otras sesiones se cierran (decisión 229).
export function CambiarContrasena({ abierta, alCerrar }: Props) {
  const idFormulario = useId();
  const idError = useId();
  const [actual, setActual] = useState('');
  const [nueva, setNueva] = useState('');
  // La repetición no viaja a la API: solo evita guardar una contraseña mal tipeada.
  const [repetida, setRepetida] = useState('');
  const [noCoinciden, setNoCoinciden] = useState(false);

  const idActual = `${idFormulario}-actual`;
  const idErrorActual = useId();
  const cambio = useMutation({
    mutationFn: cambiarContrasena,
    onSuccess: ({ token }) => renovarToken(token),
    onError: (error) => {
      if (error instanceof ErrorApi && error.codigo === 'CONTRASENA_INCORRECTA') {
        const campo = document.getElementById(idActual) as HTMLInputElement | null;
        campo?.focus();
        campo?.select();
      }
    },
  });
  const actualIncorrecta = cambio.error instanceof ErrorApi && cambio.error.codigo === 'CONTRASENA_INCORRECTA';

  function cerrar() {
    setActual('');
    setNueva('');
    setRepetida('');
    setNoCoinciden(false);
    cambio.reset();
    alCerrar();
  }

  function manejarEnvio(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (nueva !== repetida) {
      setNoCoinciden(true);
      document.getElementById(`${idFormulario}-repetir`)?.focus();
      return;
    }
    cambio.mutate({ contrasenaActual: actual, contrasenaNueva: nueva });
  }

  if (cambio.isSuccess) {
    return (
      <Confirmacion
        abierta={abierta}
        titulo="Cambiamos tu contraseña"
        consecuencias={['La próxima vez que ingreses, usá la nueva.', 'Las sesiones abiertas en otros dispositivos se cerraron, también la de la app.']}
        textoCancelar="Listo"
        accionEnCurso=""
        enCurso={false}
        alCancelar={cerrar}
        alConfirmar={cerrar}
      />
    );
  }

  return (
    <Confirmacion
      abierta={abierta}
      titulo="Cambiar la contraseña"
      accion="Guardar la contraseña"
      accionEnCurso="Guardando…"
      enCurso={cambio.isPending}
      error={mensajeDe(cambio.error)}
      formulario={idFormulario}
      alCancelar={cerrar}
      alConfirmar={() => {}}
    >
      <form id={idFormulario} onSubmit={manejarEnvio} className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <CampoContrasena
            id={idActual}
            rotulo="Contraseña actual"
            autoComplete="current-password"
            required
            value={actual}
            onChange={(e) => {
              setActual(e.target.value);
              if (actualIncorrecta) cambio.reset();
            }}
            aria-invalid={actualIncorrecta ? true : undefined}
            aria-describedby={actualIncorrecta ? idErrorActual : undefined}
          />
          {actualIncorrecta && (
            <MensajeError id={idErrorActual}>
              No es tu contraseña actual. Si no la recordás, salí y entrá con "Olvidé mi contraseña".
            </MensajeError>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <CampoContrasena
            id={`${idFormulario}-nueva`}
            rotulo="Contraseña nueva"
            autoComplete="new-password"
            required
            minLength={LARGO_MINIMO_CONTRASENA}
            value={nueva}
            onChange={(e) => {
              setNueva(e.target.value);
              setNoCoinciden(false);
            }}
          />
          <p className="text-xs text-pizarra-450">
            Al menos <span className="font-mono tabular-nums">{LARGO_MINIMO_CONTRASENA}</span> caracteres.
          </p>
        </div>

        <div className="flex flex-col gap-2">
          <CampoContrasena
            id={`${idFormulario}-repetir`}
            rotulo="Confirmá la contraseña nueva"
            autoComplete="new-password"
            required
            value={repetida}
            onChange={(e) => {
              setRepetida(e.target.value);
              setNoCoinciden(false);
            }}
            aria-invalid={noCoinciden ? true : undefined}
            aria-describedby={noCoinciden ? idError : undefined}
          />
          {noCoinciden && <MensajeError id={idError}>Las contraseñas no coinciden.</MensajeError>}
        </div>
      </form>
    </Confirmacion>
  );
}
