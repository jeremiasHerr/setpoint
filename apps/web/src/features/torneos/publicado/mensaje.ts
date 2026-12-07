import { rutaDelTorneo, type Convocatoria } from '@setpoint/shared';
import { diaLargo, importe } from '../../torneo-publico/convocatoria';

// El mensaje que la organización manda al grupo al publicar un torneo (decisión 210): uno solo,
// con el link de cada categoría.

export type LinkDeCategoria = {
  id: number;
  slugPublico: string | null;
  categoria: string;
  cupo: number;
  // Completo, con https: es el que va en el mensaje y el que abre WhatsApp como link.
  url: string;
  // Sin el protocolo, para mostrarlo: setpoint.com.ar/inscripcion/polenta/primavera-26.
  visible: string;
};

export function linksDeLaConvocatoria(
  slug: string,
  convocatoria: Convocatoria,
  origen = window.location.origin,
): LinkDeCategoria[] {
  return convocatoria.torneos.map((torneo) => {
    const ruta = rutaDelTorneo(slug, torneo);
    const cupo =
      convocatoria.categorias.find(
        (c) => c.categoria.toLowerCase() === torneo.categoria.toLowerCase(),
      )?.cupo ?? 0;
    return {
      id: torneo.id,
      slugPublico: torneo.slugPublico,
      categoria: torneo.categoria,
      cupo,
      url: `${origen}${ruta}`,
      visible: `${origen.replace(/^https?:\/\//, '')}${ruta}`,
    };
  });
}

export function mensajeInicial(convocatoria: Convocatoria, links: LinkDeCategoria[]) {
  const pago = convocatoria.precio > 0;
  const costo = pago ? `Son ${importe(convocatoria.precio)}` : 'Es gratis';
  const cierre = convocatoria.cierreInscripcion
    ? ` Cierra el ${diaLargo(convocatoria.cierreInscripcion)}.`
    : '';
  const orden = pago ? ', por orden de pago' : '';
  const accion = pago ? 'Anotate y pagá acá' : 'Anotate acá';

  if (links.length === 1) {
    const [link] = links;
    // "General" es la categoría con la que arranca un torneo suelto (decisión 089): no se nombra.
    const categoria = link.categoria === 'General' ? '' : `, ${link.categoria}`;
    return `Se abrió la inscripción a ${convocatoria.nombre}${categoria}. ${costo} y hay ${link.cupo} lugares${orden}.${cierre}\n${accion}: ${link.url}`;
  }
  const lineas = links.map((l) => `${l.categoria} (${l.cupo} lugares): ${l.url}`);
  const lugares = pago ? ' y los lugares van por orden de pago' : '';
  return `Se abrió la inscripción a ${convocatoria.nombre}. ${costo}${lugares}.${cierre}\n${accion}, en tu categoría:\n${lineas.join('\n')}`;
}

// Sin el link no se puede anotar nadie: los que se borraron del texto vuelven al final.
export function conLosLinks(mensaje: string, links: LinkDeCategoria[]) {
  const faltan = links.filter((l) => !mensaje.includes(l.url));
  if (faltan.length === 0) return { texto: mensaje, faltaban: false };
  const agregado = faltan
    .map((l) => (links.length > 1 ? `${l.categoria}: ${l.url}` : l.url))
    .join('\n');
  return {
    texto: mensaje.trim() ? `${mensaje.trim()}\n${agregado}` : agregado,
    faltaban: true,
  };
}
