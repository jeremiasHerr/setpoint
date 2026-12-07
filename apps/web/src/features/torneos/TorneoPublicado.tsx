import type { Convocatoria } from '@setpoint/shared';
import { useMemo, useState } from 'react';
import { BotonLink } from '../../components/Boton';
import { Migas } from '../../components/Migas';
import { vistaPreviaDelTorneo } from '../torneo-publico/vistaPrevia';
import { ComoLlegaAlGrupo } from './publicado/ComoLlegaAlGrupo';
import { LoQueSigue } from './publicado/LoQueSigue';
import { MensajeAlGrupo } from './publicado/MensajeAlGrupo';
import { conLosLinks, linksDeLaConvocatoria, mensajeInicial } from './publicado/mensaje';
import { TarjetaDelLink } from './publicado/TarjetaDelLink';

type Props = { slug: string; organizacion: string; convocatoria: Convocatoria };

// Después de publicar, lo que sigue y el link para el grupo (decisión 210): un solo mensaje con el
// link de cada categoría, que se puede cambiar antes de mandarlo, y cómo llega al grupo.
export function TorneoPublicado({ slug, organizacion, convocatoria }: Props) {
  const links = useMemo(() => linksDeLaConvocatoria(slug, convocatoria), [slug, convocatoria]);
  const original = useMemo(() => mensajeInicial(convocatoria, links), [convocatoria, links]);
  const [escrito, setEscrito] = useState(original);
  const { texto: mensaje, faltaban } = conLosLinks(escrito, links);

  // WhatsApp muestra la vista previa del primer link del mensaje.
  const vistaPrevia = vistaPreviaDelTorneo({
    nombre: convocatoria.nombre,
    categoria: links[0].categoria,
    inscripcion: 'abierta',
    cierreInscripcion: convocatoria.cierreInscripcion,
    precio: convocatoria.precio,
    cupo: links[0].cupo,
    ocupados: 0,
    listaDeEspera: null,
    organizacion: { nombre: organizacion },
  });

  return (
    <main className="mx-auto flex w-full max-w-[1180px] flex-col gap-8 px-4 pt-[26px] pb-14 md:px-7">
      <div className="flex flex-col gap-2.5">
        <Migas anteriores={[{ etiqueta: 'Inicio', ruta: '/inicio' }]}>{convocatoria.nombre}</Migas>
        <h1 className="font-display text-[32px] leading-[1.05] font-semibold tracking-[-0.025em] md:text-[44px]">
          Publicaste {convocatoria.nombre}
        </h1>
        <p className="max-w-[64ch] text-[17px] leading-normal text-pizarra-500">
          La inscripción está abierta. Mandá {links.length > 1 ? 'los links' : 'el link'} al grupo:
          cada uno se anota
          {convocatoria.precio > 0 ? ' y paga' : ''} desde ahí, y te aparece solo en Inscripciones.
        </p>
      </div>

      <LoQueSigue convocatoria={convocatoria} />

      <div className="grid grid-cols-1 items-start gap-14 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex min-w-0 flex-col gap-6">
          <TarjetaDelLink
            links={links}
            mensaje={mensaje}
            cierreInscripcion={convocatoria.cierreInscripcion}
          />
          <MensajeAlGrupo
            mensaje={escrito}
            editado={escrito !== original}
            faltaban={faltaban}
            alCambiar={setEscrito}
            alRestaurar={() => setEscrito(original)}
          />
          <div className="flex flex-wrap gap-2.5">
            <BotonLink to={`/torneos/${links[0].id}/inscripciones`}>
              Ver las inscripciones
            </BotonLink>
            <BotonLink to="/inicio">Ir al inicio</BotonLink>
          </div>
        </div>
        <div className="hidden lg:block">
          <ComoLlegaAlGrupo
            titulo={vistaPrevia.titulo}
            descripcion={vistaPrevia.descripcion}
            mensaje={mensaje}
            organizacion={organizacion}
          />
        </div>
      </div>
    </main>
  );
}
