import { Router } from 'express';
import { configuracionCircuitoSchema } from '@setpoint/shared';
import { autenticar } from '../../middleware/autenticar';
import { validar } from '../../middleware/validar';
import { panelDelCircuito } from '../torneos/panel.service';
import { guardarCircuito, obtenerCircuito } from './circuito.service';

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
