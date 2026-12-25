import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, beforeAll, beforeEach, describe, expect, it as base, vi } from 'vitest';

// Contra Postgres: los colaboradores del circuito (decisión 227). Se saltea si no hay DATABASE_URL o la
// base no responde. Crea sus organizaciones y las borra al terminar. Los mails no salen: se guardan acá.

const { correos } = vi.hoisted(() => ({ correos: [] as { para: string; asunto: string; texto: string }[] }));
vi.mock('../../src/lib/correo', () => ({
  enviarCorreo: async (correo: { para: string; asunto: string; texto: string }) => void correos.push(correo),
}));

try {
  process.loadEnvFile('.env');
} catch {
  // Sin .env: vale lo que haya en el entorno.
}

const codigoDelMail = () => /invitacion\/([\w-]+)/.exec(correos.at(-1)!.texto)![1];

describe.skipIf(!process.env.DATABASE_URL)('los colaboradores, contra la base', async () => {
  const { prisma } = await import('../../src/lib/prisma');
  const conectada = await prisma.$queryRaw`SELECT 1`.then(
    () => true,
    () => false,
  );
  const it = conectada ? base : base.skip;

  const { cancelarInvitacion, invitarColaborador, listarColaboradores, quitarColaborador } = await import(
    '../../src/modules/organizaciones/colaboradores.service'
  );
  const { aceptarInvitacion, verInvitacion } = await import('../../src/modules/auth/invitacion.service');
  const { ingresar } = await import('../../src/modules/auth/auth.service');
  const { guardarCircuito, obtenerCircuito } = await import('../../src/modules/organizaciones/circuito.service');
  const { desconectar, empezarConexion } = await import('../../src/modules/mercadopago/cuenta.service');
  const { crearJugador, editarJugador, generarLink, listarPadron } = await import('../../src/modules/jugadores/jugadores.service');
  const { corregirCasillero } = await import('../../src/modules/jugadores/casilleros.service');
  const { listarRevisiones } = await import('../../src/modules/revisiones/revisiones.service');
  const { listarConvocatorias } = await import('../../src/modules/torneos/torneos.service');

  const marca = `${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  const slug = `prueba-colaboradores-${marca}`;
  const otro = `prueba-colaboradores-otro-${marca}`;
  const email = (quien: string) => `${quien}.${marca}@example.com`;
  const CONTRASENA = 'una-de-prueba';
  let titular = 0;
  let otroTitular = 0;

  beforeAll(async () => {
    if (!conectada) return;
    const crear = async (nombre: string, elSlug: string) => {
      const usuario = await prisma.usuario.create({ data: { email: email(nombre), nombre, apellido: 'Salinas', passwordHash: 'x' } });
      await prisma.organizacion.create({
        data: { nombre: `Circuito de ${nombre}`, slug: elSlug, admins: { create: { usuarioId: usuario.id, rol: 'TITULAR' } } },
      });
      return usuario.id;
    };
    titular = await crear('eduardo', slug);
    otroTitular = await crear('silvina', otro);
    const { id } = await prisma.organizacion.findUniqueOrThrow({ where: { slug } });
    await prisma.cuentaCobro.create({
      data: { organizacionId: id, tipo: 'PROPIA', accessToken: 'cifrado', mpNombre: 'la-cuenta-del-titular', conectadaEn: new Date() },
    });
    await prisma.jugador.create({
      data: { organizacionId: id, nombre: 'Ana', apellido: 'Paz', telefono: '2994000000', email: email('ana'), codigoLink: `link-${marca}` },
    });
  });

  beforeEach(() => void (correos.length = 0));

  afterAll(async () => {
    if (conectada) {
      const deLaPrueba = { organizacion: { slug: { in: [slug, otro] } } };
      await prisma.jugador.deleteMany({ where: deLaPrueba });
      await prisma.cuentaCobro.deleteMany({ where: deLaPrueba });
      await prisma.organizacion.deleteMany({ where: { slug: { in: [slug, otro] } } });
      await prisma.usuario.deleteMany({ where: { email: { endsWith: `.${marca}@example.com` } } });
    }
    await prisma.$disconnect();
  });

  // Invita a alguien y acepta por él, con una cuenta nueva.
  async function sumar(quien: string) {
    await invitarColaborador(slug, titular, { email: email(quien) });
    return aceptarInvitacion(codigoDelMail(), { nombre: quien, apellido: 'Roa', contrasena: CONTRASENA });
  }

  it('la invitación llega solo por email, y al aceptarla entra como colaborador', async () => {
    const lista = await invitarColaborador(slug, titular, { email: email('carla') });
    expect(lista.invitaciones).toMatchObject([{ email: email('carla'), vencida: false }]);
    expect(correos).toMatchObject([{ para: email('carla') }]);
    const codigo = codigoDelMail();
    // Quien tiene el código elige la contraseña de esa cuenta: no lo ve ni el titular.
    expect(JSON.stringify(lista)).not.toContain(codigo);

    expect(await verInvitacion(codigo)).toEqual({ organizacion: 'Circuito de eduardo', email: email('carla'), cuenta: 'nueva' });
    await expect(aceptarInvitacion(codigo, { contrasena: CONTRASENA })).rejects.toMatchObject({
      message: 'DATOS_INVALIDOS',
      campos: { nombre: expect.any(String), apellido: expect.any(String) },
    });
    const sesion = await aceptarInvitacion(codigo, { nombre: 'Carla', apellido: 'Roa', contrasena: CONTRASENA });
    expect(sesion).toMatchObject({ esTitular: false, organizacion: { slug } });
    expect(await ingresar({ email: email('carla'), contrasena: CONTRASENA })).toMatchObject({ esTitular: false, organizacion: { slug } });

    // Una sola vez.
    await expect(verInvitacion(codigo)).rejects.toMatchObject({ message: 'INVITACION_INVALIDA' });
    expect(await listarColaboradores(slug, titular)).toMatchObject({ colaboradores: [{ nombre: 'Carla', email: email('carla') }], invitaciones: [] });
  });

  it('gestiona los torneos, y no toca Mercado Pago, el circuito, el padrón ni a los colaboradores', async () => {
    const { usuario } = await sumar('dario');
    expect(await listarConvocatorias(slug, usuario.id)).toEqual([]);

    const { mercadopago: _, ...configuracion } = await obtenerCircuito(slug, titular);
    const [jugador] = await listarPadron(slug, titular);
    const soloDelTitular: [string, () => Promise<unknown>][] = [
      ['conectar Mercado Pago', () => empezarConexion(slug, usuario.id)],
      ['desconectar Mercado Pago', () => desconectar(slug, usuario.id)],
      ['configurar el circuito', () => guardarCircuito(slug, usuario.id, configuracion)],
      ['sumar un jugador', () => crearJugador(slug, usuario.id, { nombre: 'X', apellido: 'Y', categoria: null, telefono: '', email: '' })],
      ['editar un jugador', () => editarJugador(slug, usuario.id, jugador.id, { nombre: 'X' })],
      ['compartir un link personal', () => generarLink(slug, usuario.id, jugador.id)],
      ['corregir puntos', () => corregirCasillero(slug, usuario.id, jugador.id, 1, { puntos: 100 })],
      ['revisar vinculaciones', () => listarRevisiones(slug, usuario.id)],
      ['ver a los colaboradores', () => listarColaboradores(slug, usuario.id)],
      ['invitar', () => invitarColaborador(slug, usuario.id, { email: email('nadie') })],
      ['sacar a otro', () => quitarColaborador(slug, usuario.id, 1)],
      ['cancelar una invitación', () => cancelarInvitacion(slug, usuario.id, 1)],
    ];
    for (const [que, accion] of soloDelTitular) {
      await expect(accion(), que).rejects.toMatchObject({ estado: 403, message: 'SOLO_TITULAR' });
    }
    expect(correos).toHaveLength(1);
    expect((await obtenerCircuito(slug, titular)).mercadopago.conectada?.nombre).toBe('la-cuenta-del-titular');
  });

  it('sabe si se puede cobrar, no de quién es la cuenta, y del padrón ve solo lo que hace falta para inscribir', async () => {
    const { usuario } = await sumar('elsa');
    expect((await obtenerCircuito(slug, usuario.id)).mercadopago.conectada).toMatchObject({ nombre: null });

    const padron = await listarPadron(slug, usuario.id);
    expect(padron).toMatchObject([{ nombre: 'Ana', apellido: 'Paz', telefono: '', email: '', codigoLink: null }]);
    expect((await listarPadron(slug, titular))[0]).toMatchObject({ telefono: '2994000000', codigoLink: `link-${marca}` });
  });

  it('sacarlo le corta el acceso en el momento, y al titular no se lo puede sacar', async () => {
    const { usuario } = await sumar('fabian');
    const { colaboradores } = await listarColaboradores(slug, titular);
    const suyo = colaboradores.find((c) => c.email === email('fabian'))!;

    // Desde otro circuito no se lo encuentra.
    await quitarColaborador(otro, otroTitular, suyo.id);
    expect(await listarConvocatorias(slug, usuario.id)).toEqual([]);

    await quitarColaborador(slug, titular, suyo.id);
    await expect(listarConvocatorias(slug, usuario.id)).rejects.toMatchObject({ message: 'SIN_PERMISO' });
    await expect(ingresar({ email: email('fabian'), contrasena: CONTRASENA })).rejects.toMatchObject({ message: 'SIN_ORGANIZACION' });

    const elTitular = await prisma.adminOrganizacion.findFirstOrThrow({ where: { usuarioId: titular } });
    await quitarColaborador(slug, titular, elTitular.id);
    expect(await listarConvocatorias(slug, titular)).toEqual([]);

    // Si vuelve, entra con la contraseña que ya tenía: el link no sirve para cambiársela.
    await invitarColaborador(slug, titular, { email: email('fabian') });
    const codigo = codigoDelMail();
    expect(await verInvitacion(codigo)).toMatchObject({ cuenta: 'con_contrasena' });
    await expect(aceptarInvitacion(codigo, { contrasena: 'otra-distinta' })).rejects.toMatchObject({ message: 'CONTRASENA_INCORRECTA' });
    expect(await aceptarInvitacion(codigo, { contrasena: CONTRASENA })).toMatchObject({ esTitular: false });
  });

  it('un jugador con cuenta solo elige la contraseña, y conserva su nombre', async () => {
    await prisma.usuario.create({ data: { email: email('gina'), nombre: 'Gina', apellido: 'Luna' } });
    await invitarColaborador(slug, titular, { email: email('gina') });
    const codigo = codigoDelMail();
    expect(await verInvitacion(codigo)).toMatchObject({ cuenta: 'conocida' });
    const sesion = await aceptarInvitacion(codigo, { nombre: 'Otro', apellido: 'Nombre', contrasena: CONTRASENA });
    expect(sesion.usuario).toMatchObject({ nombre: 'Gina', apellido: 'Luna' });
  });

  it('invitar de nuevo renueva el link; cancelada o vencida, no sirve', async () => {
    await invitarColaborador(slug, titular, { email: email('hugo') });
    const primero = codigoDelMail();
    await invitarColaborador(slug, titular, { email: email('hugo') });
    const segundo = codigoDelMail();
    await expect(verInvitacion(primero)).rejects.toMatchObject({ message: 'INVITACION_INVALIDA' });

    await prisma.invitacionColaborador.updateMany({ where: { email: email('hugo') }, data: { venceEn: new Date(Date.now() - 1000) } });
    await expect(aceptarInvitacion(segundo, { nombre: 'Hugo', apellido: 'Roa', contrasena: CONTRASENA })).rejects.toMatchObject({
      message: 'INVITACION_INVALIDA',
    });
    const { invitaciones } = await listarColaboradores(slug, titular);
    expect(invitaciones).toMatchObject([{ vencida: true }]);
    expect((await cancelarInvitacion(slug, titular, invitaciones[0].id)).invitaciones).toEqual([]);
  });

  it('no invita a quien ya administra este circuito u otro, ni a más de diez', async () => {
    await expect(invitarColaborador(slug, titular, { email: email('eduardo') })).rejects.toMatchObject({ message: 'YA_ADMINISTRA' });
    await expect(invitarColaborador(slug, titular, { email: email('silvina') })).rejects.toMatchObject({ message: 'ADMINISTRA_OTRO_CIRCUITO' });

    for (let i = 0; i < 10; i++) await invitarColaborador(otro, otroTitular, { email: email(`invitado${i}`) });
    await expect(invitarColaborador(otro, otroTitular, { email: email('uno-mas') })).rejects.toMatchObject({ message: 'DEMASIADOS_COLABORADORES' });
    // A uno de los diez se le puede mandar de nuevo.
    await expect(invitarColaborador(otro, otroTitular, { email: email('invitado3') })).resolves.toMatchObject({ colaboradores: [] });
  });
});

describe('lo que es solo del titular', () => {
  // Una ruta nueva de estos módulos que pida el permiso de los torneos se lo abriría a los colaboradores.
  base('ningún servicio de Mercado Pago, la importación o las revisiones se abre a un colaborador', () => {
    const archivos = ['mercadopago', 'padron', 'revisiones'].flatMap((modulo) => {
      const carpeta = join(__dirname, '../../src/modules', modulo);
      return readdirSync(carpeta, { recursive: true, encoding: 'utf8' })
        .filter((a) => a.endsWith('.ts'))
        .map((a) => join(carpeta, a));
    });
    expect(archivos.length).toBeGreaterThan(5);
    expect(archivos.filter((a) => readFileSync(a, 'utf8').includes('organizacionAdministrada('))).toEqual([]);
  });
});
