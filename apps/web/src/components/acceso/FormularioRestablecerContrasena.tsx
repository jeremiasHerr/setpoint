import { LARGO_MINIMO_CONTRASENA } from '@setpoint/shared';
import { Aviso, MensajeError } from '../Aviso';
import { useState, type FormEvent, type ReactNode } from 'react';
import { Boton } from '../Boton';
import { CampoContrasena } from '../CampoContrasena';
import { Tarjeta } from '../Tarjeta';

type Props = {
  alEnviar?: (contrasena: string) => void;
  enviando?: boolean;
  error?: ReactNode;
};

export function FormularioRestablecerContrasena({ alEnviar, enviando = false, error }: Props) {
  const [contrasena, setContrasena] = useState('');
  // La repetición no viaja a la API: solo evita guardar una contraseña mal tipeada.
  const [repetida, setRepetida] = useState('');
  const [noCoinciden, setNoCoinciden] = useState(false);

  function manejarEnvio(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (contrasena !== repetida) {
      setNoCoinciden(true);
      document.getElementById('restablecer-repetir')?.focus();
      return;
    }
    alEnviar?.(contrasena);
  }

  return (
    <Tarjeta variante="noche" className="border border-borde-noche shadow-[0_30px_80px_-20px_rgba(11,18,32,0.85)]">
      <form onSubmit={manejarEnvio} className="flex flex-col gap-5">
        <div className="flex flex-col gap-1.5">
          <h1 className="text-2xl font-display font-semibold tracking-[-0.02em]">Elegí una contraseña nueva</h1>
          <p className="text-[15px] text-pizarra-400">Es la que vas a usar para ingresar de ahora en más.</p>
        </div>

        <div className="flex flex-col gap-2">
          <CampoContrasena
            id="restablecer-contrasena"
            sobreNoche
            rotulo="Contraseña nueva"
            autoComplete="new-password"
            required
            minLength={LARGO_MINIMO_CONTRASENA}
            value={contrasena}
            onChange={(e) => {
              setContrasena(e.target.value);
              setNoCoinciden(false);
            }}
          />
          <p className="text-xs text-pizarra-400">
            Al menos <span className="font-mono tabular-nums">{LARGO_MINIMO_CONTRASENA}</span> caracteres.
          </p>
        </div>

        <div className="flex flex-col gap-2">
          <CampoContrasena
            id="restablecer-repetir"
            sobreNoche
            rotulo="Confirmá la contraseña nueva"
            autoComplete="new-password"
            required
            value={repetida}
            onChange={(e) => {
              setRepetida(e.target.value);
              setNoCoinciden(false);
            }}
            aria-invalid={noCoinciden ? true : undefined}
            aria-describedby={noCoinciden ? 'restablecer-repetir-error' : undefined}
          />
          {noCoinciden && (
            <MensajeError sobreNoche id="restablecer-repetir-error">
              Las contraseñas no coinciden.
            </MensajeError>
          )}
        </div>

        <div className="flex flex-col gap-[11px]">
          {error && (
            <Aviso sobreNoche>
              {error}
            </Aviso>
          )}
          <Boton type="submit" variante="claro" grande className="w-full" disabled={enviando}>
            {enviando ? 'Guardando…' : 'Guardar la contraseña'}
          </Boton>
        </div>
      </form>
    </Tarjeta>
  );
}
