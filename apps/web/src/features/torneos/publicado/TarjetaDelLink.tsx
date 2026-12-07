import { BarraDeMarcas } from '../../../components/BarraDeMarcas';
import { BotonAfuera } from '../../../components/Boton';
import { Numero } from '../../../components/Numero';
import { BotonCopiarLink } from '../../inicio/BotonCopiarLink';
import { urlDeWhatsApp } from '../../padron/linkPersonal';
import { diaConSemanaCorto } from '../texto';
import type { LinkDeCategoria } from './mensaje';

type Props = {
  links: LinkDeCategoria[];
  // El mensaje como va a salir, con los links: es lo que abre WhatsApp.
  mensaje: string;
  cierreInscripcion: string | null;
};

function IconoWhatsApp() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M21 12a8.5 8.5 0 0 1-12.6 7.4L3 21l1.6-5.2A8.5 8.5 0 1 1 21 12z" />
    </svg>
  );
}

// La tarjeta noche con el link de cada categoría y lo que se hace con él (decisión 210). El último
// tramo del link, el nombre del torneo, va en lima: es lo que se reconoce en el grupo.
export function TarjetaDelLink({ links, mensaje, cierreInscripcion }: Props) {
  const varias = links.length > 1;

  return (
    <section
      aria-label="El link de inscripción"
      className="flex flex-col gap-5 rounded-superficie bg-noche px-5 py-6 text-white sm:px-7"
    >
      <div className="flex flex-col">
        <span className="text-[13px] font-medium text-pizarra-400">
          {varias ? 'Los links de inscripción' : 'El link de inscripción'}
        </span>
        <ul className="flex flex-col">
          {links.map((link) => {
            const corte = link.visible.lastIndexOf('/') + 1;
            return (
              <li
                key={link.id}
                className="flex flex-col gap-3 border-b border-borde-noche py-4 last:border-b-0 last:pb-0"
              >
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4">
                  <div className="flex min-w-0 flex-col gap-1">
                    {varias && (
                      <span className="flex flex-wrap items-baseline gap-x-3 text-[15px] font-semibold">
                        {link.categoria}
                        <VerLaPagina url={link.url} className="text-sm font-normal">
                          Ver la página
                        </VerLaPagina>
                      </span>
                    )}
                    <Numero className="text-[17px] break-all sm:text-xl">
                      {link.visible.slice(0, corte)}
                      <span className="text-lona">{link.visible.slice(corte)}</span>
                    </Numero>
                  </div>
                  <BotonCopiarLink torneo={link} variante="noche" className="shrink-0" />
                </div>
                <div className="flex flex-col gap-2">
                  <BarraDeMarcas
                    tramos={[{ cantidad: link.cupo, estado: 'libre-en-noche' }]}
                    rotulo={`${link.cupo} lugares libres`}
                  />
                  <span className="text-sm text-pizarra-400">
                    <Numero className="text-white">{link.cupo}</Numero> lugares
                    {cierreInscripcion && (
                      <>
                        {' · cierra el '}
                        <Numero className="text-white">
                          {diaConSemanaCorto(cierreInscripcion)}
                        </Numero>
                      </>
                    )}
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
      <div className="flex flex-wrap items-center gap-2.5">
        <BotonAfuera
          href={urlDeWhatsApp('', mensaje)}
          variante="claro"
          grande
          className="font-semibold"
        >
          <IconoWhatsApp />
          Mandar al grupo por WhatsApp
        </BotonAfuera>
        {!varias && (
          <VerLaPagina
            url={links[0].url}
            className="inline-flex h-12 items-center px-1.5 text-[15px]"
          >
            Ver la página del torneo
          </VerLaPagina>
        )}
      </div>
    </section>
  );
}

// La página pública que ven los jugadores, en otra pestaña: la organización no pierde esta pantalla.
function VerLaPagina({
  url,
  className,
  children,
}: {
  url: string;
  className: string;
  children: string;
}) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className={`rounded-control text-pizarra-400 underline underline-offset-4 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${className}`}
    >
      {children}
    </a>
  );
}
