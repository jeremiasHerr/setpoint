import { LARGO_MINIMO_CONTRASENA, type DatosAceptarInvitacion, type InvitacionRecibida } from '@setpoint/shared';
import { useState, type FormEvent, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Aviso, MensajeError } from '../Aviso';
import { Boton } from '../Boton';
import { Campo } from '../Campo';
import { CampoContrasena } from '../CampoContrasena';
import { Numero } from '../Numero';
import { Tarjeta } from '../Tarjeta';

type Props = {
  invitacion: InvitacionRecibida;
  alEnviar: (datos: DatosAceptarInvitacion) => void;
  enviando: boolean;
  campos: Record<string, string>;
  error?: ReactNode;
};

const QUE_FALTA: Record<InvitacionRecibida['cuenta'], string> = {
  nueva: 'Completá tus datos y elegí una contraseña para entrar.',
  conocida: 'Ya tenés cuenta con ese email: elegí una contraseña para la web. En la app seguís entrando con el código.',
  con_contrasena: 'Ya tenés cuenta con ese email: poné tu contraseña de siempre.',
};

// Aceptar la invitación a organizar (decisión 227): pide solo lo que a la cuenta le falta.
export function FormularioInvitacion({ invitacion, alEnviar, enviando, campos, error }: Props) {
  const { organizacion, email, cuenta } = invitacion;
  const [nombre, setNombre] = useState('');
  const [apellido, setApellido] = useState('');
  const [contrasena, setContrasena] = useState('');
  // La repetición no viaja a la API: solo evita crear la cuenta con una contraseña mal tipeada.
  const [repetida, setRepetida] = useState('');
  const [noCoinciden, setNoCoinciden] = useState(false);
  const eligeContrasena = cuenta !== 'con_contrasena';

  function manejarEnvio(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (eligeContrasena && contrasena !== repetida) {
      setNoCoinciden(true);
      document.getElementById('invitacion-repetir')?.focus();
      return;
    }
    alEnviar(cuenta === 'nueva' ? { nombre, apellido, contrasena } : { contrasena });
  }

  return (
    <Tarjeta variante="noche" className="border border-borde-noche shadow-[0_30px_80px_-20px_rgba(11,18,32,0.85)]">
      <form onSubmit={manejarEnvio} className="flex flex-col gap-5">
        <div className="flex flex-col gap-1.5">
          <h1 className="font-display text-2xl font-semibold tracking-[-0.02em] break-words">Organizá los torneos de {organizacion}</h1>
          <p className="text-[15px] text-pizarra-400">
            Te invitaron con <span className="font-medium text-white [overflow-wrap:anywhere]">{email}</span>. {QUE_FALTA[cuenta]}
          </p>
        </div>

        <div className="flex flex-col gap-3.5">
          {cuenta === 'nueva' && (
            <div className="grid gap-3.5 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Campo
                  id="invitacion-nombre"
                  sobreNoche
                  rotulo="Tu nombre"
                  autoComplete="given-name"
                  required
                  maxLength={80}
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  aria-invalid={campos.nombre ? true : undefined}
                  aria-describedby={campos.nombre ? 'invitacion-nombre-error' : undefined}
                />
                <MensajeError sobreNoche id="invitacion-nombre-error">{campos.nombre}</MensajeError>
              </div>
              <div className="flex flex-col gap-2">
                <Campo
                  id="invitacion-apellido"
                  sobreNoche
                  rotulo="Tu apellido"
                  autoComplete="family-name"
                  required
                  maxLength={80}
                  value={apellido}
                  onChange={(e) => setApellido(e.target.value)}
                  aria-invalid={campos.apellido ? true : undefined}
                  aria-describedby={campos.apellido ? 'invitacion-apellido-error' : undefined}
                />
                <MensajeError sobreNoche id="invitacion-apellido-error">{campos.apellido}</MensajeError>
              </div>
            </div>
          )}

          <div className="flex flex-col gap-2">
            <CampoContrasena
              id="invitacion-contrasena"
              sobreNoche
              rotulo="Contraseña"
              autoComplete={eligeContrasena ? 'new-password' : 'current-password'}
              required
              minLength={LARGO_MINIMO_CONTRASENA}
              value={contrasena}
              onChange={(e) => {
                setContrasena(e.target.value);
                setNoCoinciden(false);
              }}
              aria-invalid={campos.contrasena ? true : undefined}
              aria-describedby={campos.contrasena ? 'invitacion-contrasena-error' : undefined}
              accesorio={
                !eligeContrasena && (
                  <Link
                    to="/recuperar-contrasena"
                    className="rounded-[4px] text-[13px] font-medium text-white underline-offset-[3px] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                  >
                    Olvidé mi contraseña
                  </Link>
                )
              }
            />
            <MensajeError sobreNoche id="invitacion-contrasena-error">{campos.contrasena}</MensajeError>
            {eligeContrasena && (
              <p className="text-xs text-pizarra-400">
                Al menos <Numero>{LARGO_MINIMO_CONTRASENA}</Numero> caracteres.
              </p>
            )}
          </div>

          {eligeContrasena && (
            <div className="flex flex-col gap-2">
              <CampoContrasena
                id="invitacion-repetir"
                sobreNoche
                rotulo="Confirmá la contraseña"
                autoComplete="new-password"
                required
                value={repetida}
                onChange={(e) => {
                  setRepetida(e.target.value);
                  setNoCoinciden(false);
                }}
                aria-invalid={noCoinciden ? true : undefined}
                aria-describedby={noCoinciden ? 'invitacion-repetir-error' : undefined}
              />
              <MensajeError sobreNoche id="invitacion-repetir-error">{noCoinciden && 'Las contraseñas no coinciden.'}</MensajeError>
            </div>
          )}
        </div>

        <div className="flex flex-col gap-[11px]">
          <Aviso sobreNoche>{error}</Aviso>
          <Boton type="submit" variante="claro" grande className="w-full" disabled={enviando}>
            {enviando ? 'Entrando…' : 'Aceptar y entrar'}
          </Boton>
          {cuenta === 'nueva' && (
            <p className="text-center text-[13px] leading-[1.45] text-pizarra-400">Al continuar aceptás los términos del servicio.</p>
          )}
        </div>
      </form>
    </Tarjeta>
  );
}
