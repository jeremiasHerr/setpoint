import { Router } from 'express';
import { configuracionCircuitoSchema, invitarColaboradorSchema } from '@setpoint/shared';
import { autenticar } from '../../middleware/autenticar';
import { limitePorIp } from '../../middleware/limite';
import { validar } from '../../middleware/validar';
import { panelDelCircuito } from '../torneos/panel.service';
import { guardarCircuito, obtenerCircuito } from './circuito.service';
import { cancelarInvitacion, invitarColaborador, listarColaboradores, quitarColaborador } from './colaboradores.service';

export const organizacionesRouter = Router();

organizacionesRouter.use(autenticar);

// El panel «El circuito» del inicio (decisión 193).
organizacionesRouter.get('/:slug/panel', async (req, res) => {
  res.json(await panelDelCircuito(req.params.slug, res.locals.usuarioId));
});

organizacionesRouter.get('/:slug/circuito', async (req, res) => {
  const { slug } = req.params as { slug: string };
  res.json(await obtenerCircuito(slug, res.locals.usuarioId));
});

organizacionesRouter.put('/:slug/circuito', validar(configuracionCircuitoSchema), async (req, res) => {
  const { slug } = req.params as { slug: string };
  res.json(await guardarCircuito(slug, res.locals.usuarioId, req.body));
});

// Quienes ayudan a organizar (decisión 227). Solo el titular, y cada una devuelve la lista como quedó.
organizacionesRouter.get('/:slug/colaboradores', async (req, res) => {
  const { slug } = req.params as { slug: string };
  res.json(await listarColaboradores(slug, res.locals.usuarioId));
});

// Manda un email: el límite frena a quien quiera llenarle la casilla a otro.
organizacionesRouter.post('/:slug/colaboradores', limitePorIp, validar(invitarColaboradorSchema), async (req, res) => {
  const { slug } = req.params as { slug: string };
  res.status(201).json(await invitarColaborador(slug, res.locals.usuarioId, req.body));
});

organizacionesRouter.delete('/:slug/colaboradores/invitaciones/:id', async (req, res) => {
  const { slug, id } = req.params as { slug: string; id: string };
  res.json(await cancelarInvitacion(slug, res.locals.usuarioId, Number(id)));
});

organizacionesRouter.delete('/:slug/colaboradores/:id', async (req, res) => {
  const { slug, id } = req.params as { slug: string; id: string };
  res.json(await quitarColaborador(slug, res.locals.usuarioId, Number(id)));
});
