import { useState, type FormEvent, type ReactNode } from 'react';
import type { DatosRegistroOrganizacion } from '@setpoint/shared';
import { Aviso, MensajeError } from '../Aviso';
import { Boton } from '../Boton';
import { Campo } from '../Campo';
import { CampoCodigo } from '../CampoCodigo';
import { CampoContrasena } from '../CampoContrasena';
import { Numero } from '../Numero';
import { Tarjeta } from '../Tarjeta';

export type DatosRegistro = DatosRegistroOrganizacion;

export type ErroresRegistro = {
  campos?: Partial<Record<keyof DatosRegistro, ReactNode>>;
  // El del código que se escribió: incorrecto, vencido o agotado.
  codigo?: ReactNode;
  general?: string;
};

type Props = {
  // La organización se crea con el código que llega al email (decisión 087): primero los datos,
  // después el código, en la misma tarjeta.
  paso?: 'datos' | 'codigo';
  alEnviar?: (datos: DatosRegistro) => void;
  alConfirmar?: (codigo: string) => void;
  alReenviar?: () => void;
  alCambiarEmail?: () => void;
  enviando?: boolean;
  reenviando?: boolean;
  errores?: ErroresRegistro;
};

const LARGO_MINIMO_CONTRASENA = 8;

// Solo es una vista previa: el slug definitivo lo asigna la API.
function aSlug(texto: string) {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

type PropsPasoCodigo = Pick<Props, 'alConfirmar' | 'alReenviar' | 'alCambiarEmail' | 'enviando' | 'reenviando'> & {
  email: string;
  errores: ErroresRegistro;
};

function PasoCodigo({ email, alConfirmar, alReenviar, alCambiarEmail, enviando, reenviando, errores }: PropsPasoCodigo) {
  const [codigo, setCodigo] = useState('');

  function manejarEnvio(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    alConfirmar?.(codigo);
  }

  function reenviar() {
    setCodigo('');
    alReenviar?.();
  }

  return (
    <form onSubmit={manejarEnvio} className="flex flex-col gap-5">
      <div className="flex flex-col gap-1.5">
        <h1 className="text-2xl font-display font-semibold tracking-[-0.02em]">Revisá tu email</h1>
        <p className="text-[15px] text-pizarra-400">
          Te mandamos un código de <Numero>6</Numero> dígitos a <span className="font-medium text-white">{email}</span>.
          Escribilo para crear la organización.
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <CampoCodigo sobreNoche valor={codigo} onChange={setCodigo} onCompleto={(valor) => alConfirmar?.(valor)} apagado={enviando} />
        {errores.codigo ? (
          <MensajeError sobreNoche>
            {errores.codigo}
          </MensajeError>
        ) : (
          <p className="text-xs text-pizarra-400">
            Vence en <Numero>10</Numero> minutos. ¿No te llegó? Fijate en spam o en correo no deseado.
          </p>
        )}
      </div>

      <div className="flex flex-col gap-[11px]">
        <Aviso sobreNoche>{errores.general}</Aviso>
        <Boton type="submit" variante="claro" grande className="w-full" disabled={enviando || codigo.length < 6}>
          {enviando ? 'Creando la organización…' : 'Crear la organización'}
        </Boton>
        <div className="flex items-center justify-between gap-3 text-sm">
          <button type="button" onClick={reenviar} disabled={reenviando} className="font-medium underline underline-offset-[3px]">
            {reenviando ? 'Mandando…' : 'Reenviar el código'}
          </button>
          <button type="button" onClick={alCambiarEmail} className="font-medium text-pizarra-400 underline underline-offset-[3px]">
            Cambiar el email
          </button>
        </div>
      </div>
    </form>
  );
}

export function FormularioRegistro({
  paso = 'datos',
  alEnviar,
  alConfirmar,
  alReenviar,
  alCambiarEmail,
  enviando = false,
  reenviando = false,
  errores = {},
}: Props) {
  const campos = errores.campos ?? {};

  // Vive acá y no en cada paso: al volver con "Cambiar el email" los datos siguen escritos.
  const [datos, setDatos] = useState<DatosRegistro>({ organizacion: '', nombre: '', apellido: '', email: '', contrasena: '' });
  // La repetición no viaja a la API: solo evita crear la cuenta con una contraseña mal tipeada.
  const [repetida, setRepetida] = useState('');
  const [noCoinciden, setNoCoinciden] = useState(false);

  function cambiar(campo: keyof DatosRegistro, valor: string) {
    setDatos({ ...datos, [campo]: valor });
    if (campo === 'contrasena') setNoCoinciden(false);
  }

  function manejarEnvio(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (datos.contrasena !== repetida) {
      setNoCoinciden(true);
      document.getElementById('registro-repetir')?.focus();
      return;
    }
    alEnviar?.(datos);
  }

  if (paso === 'codigo') {
    return (
      <Tarjeta variante="noche" className="border border-borde-noche shadow-[0_30px_80px_-20px_rgba(11,18,32,0.85)]">
        <PasoCodigo
          email={datos.email.trim().toLowerCase()}
          alConfirmar={alConfirmar}
          alReenviar={alReenviar}
          alCambiarEmail={alCambiarEmail}
          enviando={enviando}
          reenviando={reenviando}
          errores={errores}
        />
      </Tarjeta>
    );
  }

  return (
    <Tarjeta variante="noche" className="border border-borde-noche shadow-[0_30px_80px_-20px_rgba(11,18,32,0.85)]">
      <form onSubmit={manejarEnvio} className="flex flex-col gap-5">
        <div className="flex flex-col gap-1.5">
          <h1 className="text-2xl font-display font-semibold tracking-[-0.02em]">Registrar tu organización</h1>
          {/* El cargo por jugador inscripto, antes de registrarse (decisión 103). */}
          <p className="text-[15px] text-pizarra-400">
            Elegís si armás un circuito con ranking o un torneo suelto. No hace falta tarjeta: el primer torneo es gratis, y desde
            el segundo pagás un monto fijo por cada jugador inscripto.
          </p>
        </div>

        <div className="flex flex-col gap-3.5">
          <div className="flex flex-col gap-2">
            <Campo
              id="registro-organizacion"
              sobreNoche
              rotulo="Nombre del circuito o grupo"
              autoComplete="organization"
              required
              value={datos.organizacion}
              onChange={(e) => cambiar('organizacion', e.target.value)}
              aria-invalid={campos.organizacion ? true : undefined}
              aria-describedby={campos.organizacion ? 'registro-organizacion-error' : undefined}
            />
            <MensajeError sobreNoche id="registro-organizacion-error">{campos.organizacion}</MensajeError>
            <p className="text-xs text-pizarra-400">
              Va en tus links: setpoint.com.ar/inscripcion/{aSlug(datos.organizacion) || 'tu-circuito'}/…
            </p>
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Campo
                id="registro-nombre"
                sobreNoche
                rotulo="Tu nombre"
                autoComplete="given-name"
                required
                value={datos.nombre}
                onChange={(e) => cambiar('nombre', e.target.value)}
                aria-invalid={campos.nombre ? true : undefined}
                aria-describedby={campos.nombre ? 'registro-nombre-error' : undefined}
              />
              <MensajeError sobreNoche id="registro-nombre-error">{campos.nombre}</MensajeError>
            </div>
            <div className="flex flex-col gap-2">
              <Campo
                id="registro-apellido"
                sobreNoche
                rotulo="Tu apellido"
                autoComplete="family-name"
                required
                value={datos.apellido}
                onChange={(e) => cambiar('apellido', e.target.value)}
                aria-invalid={campos.apellido ? true : undefined}
                aria-describedby={campos.apellido ? 'registro-apellido-error' : undefined}
              />
              <MensajeError sobreNoche id="registro-apellido-error">{campos.apellido}</MensajeError>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <Campo
              id="registro-email"
              sobreNoche
              rotulo="Tu email"
              type="email"
              autoComplete="email"
              required
              value={datos.email}
              onChange={(e) => cambiar('email', e.target.value)}
              aria-invalid={campos.email ? true : undefined}
              aria-describedby={campos.email ? 'registro-email-error' : undefined}
            />
            <MensajeError sobreNoche id="registro-email-error">{campos.email}</MensajeError>
          </div>

          <div className="flex flex-col gap-2">
            <CampoContrasena
              id="registro-contrasena"
              sobreNoche
              rotulo="Contraseña"
              autoComplete="new-password"
              required
              minLength={LARGO_MINIMO_CONTRASENA}
              value={datos.contrasena}
              onChange={(e) => cambiar('contrasena', e.target.value)}
              aria-invalid={campos.contrasena ? true : undefined}
              aria-describedby={campos.contrasena ? 'registro-contrasena-error' : undefined}
            />
            <MensajeError sobreNoche id="registro-contrasena-error">{campos.contrasena}</MensajeError>
            <p className="text-xs text-pizarra-400">
              Al menos <span className="font-mono tabular-nums">{LARGO_MINIMO_CONTRASENA}</span> caracteres.
            </p>
          </div>

          <div className="flex flex-col gap-2">
            <CampoContrasena
              id="registro-repetir"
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
              aria-describedby={noCoinciden ? 'registro-repetir-error' : undefined}
            />
            <MensajeError sobreNoche id="registro-repetir-error">{noCoinciden && 'Las contraseñas no coinciden.'}</MensajeError>
          </div>
        </div>

        <div className="flex flex-col gap-[11px]">
          <Aviso sobreNoche>{errores.general}</Aviso>
          <Boton type="submit" variante="claro" grande className="w-full" disabled={enviando}>
            {enviando ? 'Mandando el código…' : 'Continuar'}
          </Boton>
          <p className="text-center text-[13px] leading-[1.45] text-pizarra-400">Al continuar aceptás los términos del servicio.</p>
        </div>
      </form>
    </Tarjeta>
  );
}
