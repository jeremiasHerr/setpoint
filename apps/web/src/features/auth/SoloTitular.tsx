import { Navigate, Outlet } from 'react-router-dom';
import { esTitular, leerSesion } from './sesion';

// Las pantallas del circuito y del padrón: un colaborador que llega por un link vuelve al inicio (decisión
// 227). Sin sesión no decide nada: cada pantalla manda a ingresar.
export function SoloTitular() {
  const sesion = leerSesion();
  return sesion && !esTitular(sesion) ? <Navigate to="/inicio" replace /> : <Outlet />;
}
