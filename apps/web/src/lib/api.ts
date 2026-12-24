import { borrarSesion, leerSesion } from '../features/auth/sesion';

export class ErrorApi extends Error {
  codigo: string;
  campos: Record<string, string>;

  constructor(codigo: string, campos: Record<string, string> = {}) {
    super(codigo);
    this.codigo = codigo;
    this.campos = campos;
  }
}

type Metodo = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

// En la versión publicada la API está en otro dominio (decisión 086). En desarrollo y en el
// docker-compose va vacía: /api lo pasa a la API el proxy de Vite o nginx.
const API_URL = import.meta.env.VITE_API_URL ?? '';

// Llama a la API con el token de la sesión, si hay. Los errores llegan como ErrorApi con el código de la API.
// Un FormData viaja como multipart: el navegador arma el Content-Type con su separador.
async function llamar(metodo: Metodo, ruta: string, cuerpo?: unknown, tokenDelJugador?: string): Promise<Response> {
  const token = tokenDelJugador ?? leerSesion()?.token;
  const esFormulario = cuerpo instanceof FormData;
  let respuesta: Response;
  try {
    respuesta = await fetch(`${API_URL}${ruta}`, {
      method: metodo,
      headers: {
        ...(cuerpo !== undefined && !esFormulario && { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: cuerpo === undefined ? undefined : esFormulario ? cuerpo : JSON.stringify(cuerpo),
    });
  } catch {
    throw new ErrorApi('SIN_CONEXION');
  }

  if (!respuesta.ok) {
    const datos = await respuesta.json().catch(() => null);
    // Token vencido o inválido: la sesión guardada ya no sirve.
    if (respuesta.status === 401 && !tokenDelJugador) borrarSesion();
    throw new ErrorApi(datos?.error ?? 'ERROR_INTERNO', datos?.campos);
  }
  return respuesta;
}

// `tokenDelJugador` es la sesión que deja el código al inscribirse, distinta de la del administrador.
export async function pedir<T>(metodo: Metodo, ruta: string, cuerpo?: unknown, tokenDelJugador?: string): Promise<T> {
  const respuesta = await llamar(metodo, ruta, cuerpo, tokenDelJugador);
  return (await respuesta.json().catch(() => null)) as T;
}

// Baja un archivo de la API con ese nombre. Un link común no alcanza: la API pide el token en un
// encabezado, y un link no lo manda.
export async function bajarArchivo(ruta: string, nombre: string) {
  const respuesta = await llamar('GET', ruta);
  const url = URL.createObjectURL(await respuesta.blob());
  const link = document.createElement('a');
  link.href = url;
  // Windows no acepta estos signos en un nombre, y «Verano 26/27» los tiene.
  link.download = nombre.replace(/[\\/:*?"<>|]/g, '-');
  link.click();
  // La descarga ya arrancó, pero Safari lee la URL un instante después del clic.
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
