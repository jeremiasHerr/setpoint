import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import bcrypt from 'bcryptjs';
import express from 'express';
import { afterAll, beforeAll, describe, expect, it as base, vi } from 'vitest';

// Los límites del ingreso y de los mails (decisión 228), contra Postgres: usa la base del docker compose
// (`docker compose up -d db`) y se saltean si no hay DATABASE_URL o la base no responde. Todo va de a
// muchos pedidos a la vez: es como se saltaban.

const correo = vi.hoisted(() => ({ enviarCorreo: vi.fn(async (_correo: { para: string; asunto: string; texto: string }) => {}) }));
vi.mock('../../src/lib/correo', () => correo);

try {
  process.loadEnvFile('.env');
} catch {
  // Sin .env: vale lo que haya en el entorno.
}

describe.skipIf(!process.env.DATABASE_URL)('límites del acceso, contra la base', async () => {
  const { prisma } = await import('../../src/lib/prisma');
  const conectada = await prisma.$queryRaw`SELECT 1`.then(
    () => true,
    () => false,
  );
  const it = conectada ? base : base.skip;
  const { pedirCodigo, pedirRecuperacion, verificarCodigo } = await import('../../src/modules/auth/auth.service');
  const { hashDeCodigo } = await import('../../src/modules/auth/codigo');
  const { quedaCorreoDelCircuito } = await import('../../src/lib/limite-correos');
  const { crearJugador, editarJugador, reenviarInvitacion } = await import('../../src/modules/jugadores/jugadores.service');
  const { authRouter } = await import('../../src/modules/auth/auth.routes');
  const { manejarErrores } = await import('../../src/middleware/errores');

  const marca = `${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  const de = (nombre: string) => `${nombre}.${marca}@example.com`;
  const aLaVez = <T>(cuantos: number, hacer: (i: number) => Promise<T>) =>
    Promise.allSettled(Array.from({ length: cuantos }, (_, i) => hacer(i)));
  const cuantosSalieron = (resultados: PromiseSettledResult<unknown>[]) => resultados.filter((r) => r.status === 'fulfilled').length;
  const mailsA = (email: string) => correo.enviarCorreo.mock.calls.filter(([c]) => c.para === email).length;

  const ADMIN = de('admin');
  let adminId: number;
  let organizacionId: number;
  const slug = `limites-${marca}`;
  let servidor: Server;
  let url: string;

  beforeAll(async () => {
    if (!conectada) return;
    // El tope de todos los circuitos juntos no puede depender de lo que hayan mandado otras pruebas.
    vi.stubEnv('CORREOS_DE_CIRCUITOS_POR_DIA', '100000');
    adminId = (
      await prisma.usuario.create({ data: { email: ADMIN, nombre: 'Marta', apellido: 'Ríos', passwordHash: await bcrypt.hash('la-correcta', 4) } })
    ).id;
    organizacionId = (
      await prisma.organizacion.create({ data: { nombre: 'Prueba límites', slug, admins: { create: { usuarioId: adminId, rol: 'TITULAR' } } } })
    ).id;
    const app = express().set('trust proxy', 1).use(express.json()).use('/auth', authRouter).use(manejarErrores);
    await new Promise<void>((listo) => {
      servidor = app.listen(0, () => listo());
    });
    url = `http://localhost:${(servidor.address() as AddressInfo).port}/auth`;
  });

  afterAll(async () => {
    vi.unstubAllEnvs();
    if (!conectada) return;
    servidor.close();
    await prisma.codigoIngreso.deleteMany({ where: { email: { contains: marca } } });
    await prisma.envioDeCorreo.deleteMany({ where: { email: { contains: marca } } });
    await prisma.jugador.deleteMany({ where: { organizacionId } });
    await prisma.organizacion.deleteMany({ where: { id: organizacionId } });
    await prisma.usuario.deleteMany({ where: { email: { contains: marca } } });
  });

  async function codigoPara(email: string, codigo: string) {
    await prisma.codigoIngreso.create({ data: { email, codigoHash: hashDeCodigo(email, codigo), venceEn: new Date(Date.now() + 600_000) } });
  }

  it('de muchos intentos a la vez se miran 5, y el código correcto después de esos no entra', async () => {
    const email = de('codigo');
    await codigoPara(email, '999999');
    // El correcto va último: con 5 malos ya anotados, no tiene que servir.
    const malos = await aLaVez(60, (i) => verificarCodigo({ email, codigo: String(i).padStart(6, '0') }));
    const motivos = malos.map((r) => (r.status === 'rejected' ? r.reason.codigo : 'entró'));
    expect(motivos.filter((m) => m === 'CODIGO_INCORRECTO').length).toBeLessThanOrEqual(5);
    expect(motivos).not.toContain('entró');
    await expect(verificarCodigo({ email, codigo: '999999' })).rejects.toMatchObject({ codigo: 'DEMASIADOS_INTENTOS' });
    expect((await prisma.codigoIngreso.findFirstOrThrow({ where: { email } })).intentos).toBe(5);
  });

  it('el quinto intento, si es el correcto, entra', async () => {
    const email = de('quinto');
    await codigoPara(email, '999999');
    for (const codigo of ['000001', '000002', '000003', '000004']) {
      await expect(verificarCodigo({ email, codigo })).rejects.toMatchObject({ codigo: 'CODIGO_INCORRECTO' });
    }
    expect((await verificarCodigo({ email, codigo: '999999' })).usuario.email).toBe(email);
  });

  it('un mismo email no pide más de 5 códigos, tampoco a la vez', async () => {
    const email = de('pedidos');
    expect(cuantosSalieron(await aLaVez(20, () => pedirCodigo({ email })))).toBeLessThanOrEqual(5);
    expect(mailsA(email)).toBeLessThanOrEqual(5);
    // Los que sobraron no quedan guardados: dejarían sin efecto a los que sí se mandaron.
    expect(await prisma.codigoIngreso.count({ where: { email } })).toBe(mailsA(email));
  });

  it('la recuperación manda 3 mails por hora, y dice lo mismo si no hay cuenta', async () => {
    for (let i = 0; i < 3; i++) await pedirRecuperacion({ email: ADMIN });
    await expect(pedirRecuperacion({ email: ADMIN })).rejects.toMatchObject({ codigo: 'DEMASIADOS_PEDIDOS' });
    expect(mailsA(ADMIN)).toBe(3);

    const sinCuenta = de('nadie');
    for (let i = 0; i < 3; i++) await pedirRecuperacion({ email: sinCuenta });
    await expect(pedirRecuperacion({ email: sinCuenta })).rejects.toMatchObject({ codigo: 'DEMASIADOS_PEDIDOS' });
    expect(mailsA(sinCuenta)).toBe(0);
  });

  it('un circuito manda 40 mails por día, y 5 a la misma casilla', async () => {
    const casilla = await aLaVez(12, () => quedaCorreoDelCircuito(organizacionId, de('casilla')).then((queda) => queda || Promise.reject()));
    expect(cuantosSalieron(casilla)).toBeLessThanOrEqual(5);
    await prisma.envioDeCorreo.deleteMany({ where: { organizacionId } });

    for (let i = 0; i < 40; i++) expect(await quedaCorreoDelCircuito(organizacionId, de(`invitado${i}`))).toBe(true);
    expect(await quedaCorreoDelCircuito(organizacionId, de('invitado41'))).toBe(false);
  });

  it('con el tope del día, el email se guarda igual y avisa que el mail no salió', async () => {
    const datos = { nombre: 'Ana', apellido: 'Sosa', categoria: null, telefono: '' };
    const alta = await crearJugador(slug, adminId, { ...datos, email: de('alta') });
    expect(alta).toMatchObject({ email: de('alta'), mailSinMandar: true });
    expect(await editarJugador(slug, adminId, alta.id, { email: de('otro') })).toMatchObject({ email: de('otro'), mailSinMandar: true });
    // Sin tocar el email no hay mail que mandar.
    expect(await editarJugador(slug, adminId, alta.id, { nombre: 'Anita' })).toMatchObject({ mailSinMandar: false });
    await expect(reenviarInvitacion(slug, adminId, alta.id)).rejects.toMatchObject({ codigo: 'TOPE_DE_CORREOS' });
    expect(mailsA(de('alta')) + mailsA(de('otro'))).toBe(0);
  });

  const ingresar = (contrasena: string, ip: string) =>
    fetch(`${url}/ingreso`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': ip },
      body: JSON.stringify({ email: ADMIN, contrasena }),
    }).then((r) => r.status);

  it('después de 30 contraseñas malas, esa conexión espera; el dueño entra desde la suya', async () => {
    const estados = await Promise.all(Array.from({ length: 40 }, () => ingresar('mala-mala', '190.0.0.1')));
    expect(estados.filter((e) => e === 401)).toHaveLength(30);
    expect(estados.filter((e) => e === 429)).toHaveLength(10);
    expect(await ingresar('la-correcta', '190.0.0.2')).toBe(200);
  });

  it('los ingresos que salen bien no gastan el límite', async () => {
    for (let i = 0; i < 35; i++) expect(await ingresar('la-correcta', '190.0.0.3')).toBe(200);
  });

  it('probando la misma cuenta desde muchas conexiones, también se frena', async () => {
    // Ya van 30 malas del caso de arriba: quedan 20 para llegar a 50.
    const estados = [];
    for (let i = 0; i < 25; i++) estados.push(await ingresar('mala-mala', `190.0.1.${i}`));
    expect(estados.filter((e) => e === 401)).toHaveLength(20);
    expect(estados.slice(20).every((e) => e === 429)).toBe(true);
  });
});
