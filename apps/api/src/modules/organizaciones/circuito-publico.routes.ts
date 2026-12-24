import { Router } from 'express';
import { circuitoPublico } from './circuito-publico.service';

// Se monta en /api/publico/:slug. Sin login, como todo lo que cuelga de /api/publico (decisión 033).
export const circuitoPublicoRouter = Router({ mergeParams: true });

circuitoPublicoRouter.get('/', async (req, res) => {
  const { slug } = req.params as { slug: string };
  res.json(await circuitoPublico(slug));
});
