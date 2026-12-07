import { Router } from 'express';
import { corregirCasilleroSchema, crearJugadorSchema, editarJugadorSchema, unirJugadoresSchema } from '@setpoint/shared';
import { autenticar } from '../../middleware/autenticar';
import { validar } from '../../middleware/validar';
import { corregirCasillero, puntosDelJugador } from './casilleros.service';
import { crearJugador, desvincularCuenta, editarJugador, generarLink, listarPadron, reenviarInvitacion, registrarVisita, simularUnion, unirJugadores } from './jugadores.service';

// Se monta en /api/organizaciones/:slug/jugadores: mergeParams trae el slug del padre.
export const jugadoresRouter = Router({ mergeParams: true });

jugadoresRouter.use(autenticar);

jugadoresRouter.get('/', async (req, res) => {
  const { slug } = req.params as { slug: string };
  res.json(await listarPadron(slug, res.locals.usuarioId));
});

// Abrir el padrón: guarda la visita y devuelve la anterior, para el filtro "Nuevas" (decisión 083).
jugadoresRouter.post('/visita', async (req, res) => {
  const { slug } = req.params as { slug: string };
  res.json(await registrarVisita(slug, res.locals.usuarioId));
});

jugadoresRouter.post('/', validar(crearJugadorSchema), async (req, res) => {
  const { slug } = req.params as { slug: string };
  res.status(201).json(await crearJugador(slug, res.locals.usuarioId, req.body));
});

jugadoresRouter.patch('/:id', validar(editarJugadorSchema), async (req, res) => {
  const { slug, id } = req.params as { slug: string; id: string };
  res.json(await editarJugador(slug, res.locals.usuarioId, Number(id), req.body));
});

// La organización revierte la vinculación de una cuenta de jugador con este perfil del padrón.
jugadoresRouter.delete('/:id/cuenta', async (req, res) => {
  const { slug, id } = req.params as { slug: string; id: string };
  res.json(await desvincularCuenta(slug, res.locals.usuarioId, Number(id)));
});

// Genera el link personal de inscripción, o uno nuevo que reemplaza al anterior (decisión 050).
jugadoresRouter.post('/:id/link', async (req, res) => {
  const { slug, id } = req.params as { slug: string; id: string };
  res.json(await generarLink(slug, res.locals.usuarioId, Number(id)));
});

// Vuelve a mandar el mail con sus torneos al email que ya tiene (decisión 174).
jugadoresRouter.post('/:id/invitacion', async (req, res) => {
  const { slug, id } = req.params as { slug: string; id: string };
  res.json(await reenviarInvitacion(slug, res.locals.usuarioId, Number(id)));
});

// Qué pasaría al unir a un repetido con este jugador, sin escribir nada (decisión 187).
jugadoresRouter.get('/:id/unir/:otroId', async (req, res) => {
  const { slug, id, otroId } = req.params as { slug: string; id: string; otroId: string };
  res.json(await simularUnion(slug, res.locals.usuarioId, Number(id), Number(otroId)));
});

// Pasa al jugador los partidos, inscripciones y puntos del repetido, y lo borra (decisión 187).
jugadoresRouter.post('/:id/unir', validar(unirJugadoresSchema), async (req, res) => {
  const { slug, id } = req.params as { slug: string; id: string };
  res.json(await unirJugadores(slug, res.locals.usuarioId, Number(id), req.body));
});

// Sus casilleros del ranking, y cuáles se pueden corregir a mano (decisión 212).
jugadoresRouter.get('/:id/casilleros', async (req, res) => {
  const { slug, id } = req.params as { slug: string; id: string };
  res.json(await puntosDelJugador(slug, res.locals.usuarioId, Number(id)));
});

jugadoresRouter.put('/:id/casilleros/:etapaId', validar(corregirCasilleroSchema), async (req, res) => {
  const { slug, id, etapaId } = req.params as { slug: string; id: string; etapaId: string };
  res.json(await corregirCasillero(slug, res.locals.usuarioId, Number(id), Number(etapaId), req.body));
});
