import type { DatosAceptarInvitacion } from '@setpoint/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useParams } from 'react-router-dom';
import { FormularioInvitacion } from '../components/acceso/FormularioInvitacion';
import { PantallaAcceso } from '../components/acceso/PantallaAcceso';
import { Tarjeta } from '../components/Tarjeta';
import { aceptarInvitacion, verInvitacion } from '../features/auth/api';
import { guardarSesion } from '../features/auth/sesion';
import { ErrorApi } from '../lib/api';

function mensajeDe(error: Error | null) {
  if (!error) return undefined;
  switch (error instanceof ErrorApi ? error.codigo : '') {
    case 'INVITACION_INVALIDA':
      return 'Esta invitación venció o ya se usó. Pedile otra a quien te invitó.';
    case 'ADMINISTRA_OTRO_CIRCUITO':
      return 'Ya organizás otro circuito con este email. Pedile a quien te invitó que use otro.';
    case 'CONTRASENA_INCORRECTA':
      return 'La contraseña no es correcta.';
    case 'DATOS_INVALIDOS':
      return undefined;
    case 'DEMASIADOS_PEDIDOS':
      return 'Hubo muchos intentos seguidos. Probá de nuevo en unos minutos.';
    case 'SIN_CONEXION':
      return 'No pudimos conectarnos. Revisá tu conexión y probá de nuevo.';
    default:
      return 'Algo salió mal. Probá de nuevo en unos minutos.';
  }
}

// El link del email de la invitación (decisión 227). Aceptarla deja la sesión iniciada; si había otra en
// este navegador, la reemplaza.
export function InvitacionPage() {
  const { codigo = '' } = useParams();
  const navegar = useNavigate();
  const queryClient = useQueryClient();
  const invitacion = useQuery({
    queryKey: ['invitacion', codigo],
    queryFn: () => verInvitacion(codigo),
    retry: false,
    // Al volver a la pestaña no hay nada nuevo que pedir, y una aceptada daría error mientras se va.
    staleTime: Infinity,
  });
  const aceptar = useMutation({
    mutationFn: (datos: DatosAceptarInvitacion) => aceptarInvitacion(codigo, datos),
    onSuccess: (sesion) => {
      // Lo que haya quedado de otra sesión. La invitación no: volvería a pedirse, y ya está usada.
      queryClient.removeQueries({ predicate: ({ queryKey }) => queryKey[0] !== 'invitacion' });
      guardarSesion(sesion);
      navegar('/inicio', { replace: true });
    },
  });

  return (
    <PantallaAcceso titulo="Te invitaron a organizar" pregunta="¿Ya la aceptaste?" enlace={{ texto: 'Ingresar', a: '/ingresar' }}>
      <div className="mx-auto w-full max-w-[460px]">
        {invitacion.data && (
          <FormularioInvitacion
            invitacion={invitacion.data}
            alEnviar={(datos) => aceptar.mutate(datos)}
            enviando={aceptar.isPending}
            campos={aceptar.error instanceof ErrorApi ? aceptar.error.campos : {}}
            error={mensajeDe(aceptar.error)}
          />
        )}
        {invitacion.error && (
          <Tarjeta variante="noche" className="flex flex-col gap-1.5 border border-borde-noche shadow-[0_30px_80px_-20px_rgba(11,18,32,0.85)]">
            <h1 className="font-display text-2xl font-semibold tracking-[-0.02em]">No pudimos abrir la invitación</h1>
            <p className="text-[15px] text-pizarra-400">{mensajeDe(invitacion.error)}</p>
          </Tarjeta>
        )}
      </div>
    </PantallaAcceso>
  );
}
