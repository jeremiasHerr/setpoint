import type { Cuenta, TelefonoDeLaCuenta } from '@setpoint/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { pedir } from '../../lib/api';
import { useSesion } from '../auth/SesionProvider';
import { claveCuenta } from './useCuenta';

// El jugador guarda su teléfono en la cuenta (decisión 177). La API devuelve la cuenta actualizada,
// y se pone en la caché en lugar de volver a pedirla.
export function useGuardarTelefono() {
  const { sesion } = useSesion();
  const cliente = useQueryClient();

  return useMutation({
    mutationFn: (datos: TelefonoDeLaCuenta) => pedir<Cuenta>('PUT', '/api/auth/cuenta/telefono', datos, sesion?.token),
    onSuccess: (cuenta) => cliente.setQueryData(claveCuenta(sesion?.token), cuenta),
  });
}
