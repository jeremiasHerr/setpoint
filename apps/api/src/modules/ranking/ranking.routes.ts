import { Router } from 'express';
import { armarExcel, TIPO_EXCEL } from '../../lib/excel';
import { organizacionAdministrada } from '../../lib/permisos';
import { autenticar } from '../../middleware/autenticar';
import { ErrorHttp } from '../../middleware/errores';
import { hojasDelRanking } from './excel-del-ranking';
import { rankingPublico } from './ranking-publico.service';

// Se monta en /api/organizaciones/:slug/ranking. Para consultarlo está la ruta pública: acá va lo que hace
// quien administra.
export const rankingRouter = Router({ mergeParams: true });

rankingRouter.use(autenticar);

// El ranking de todas las categorías en un .xlsx (decisión 225).
rankingRouter.get('/excel', async (req, res) => {
  const { slug } = req.params as { slug: string };
  await organizacionAdministrada(slug, res.locals.usuarioId);
  const hojas = hojasDelRanking(await rankingPublico(slug));
  // Sin ranking o sin categorías no hay ninguna hoja, y un libro vacío no se puede abrir.
  if (hojas.length === 0) throw new ErrorHttp(409, 'SIN_RANKING');
  res.type(TIPO_EXCEL).attachment('ranking.xlsx').send(armarExcel(hojas));
});
