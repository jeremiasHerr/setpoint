import { useEffect, useId, useRef, type ReactNode } from 'react';
import { MensajeError } from './Aviso';
import { Boton } from './Boton';

type Props = {
  abierta: boolean;
  titulo: ReactNode;
  // Lo que haga falta elegir antes de confirmar, como la devolución al dar de baja.
  children?: ReactNode;
  // Lo que va a pasar, dicho antes de que pase (design.md §2), con los números reales. Una por línea.
  consecuencias?: ReactNode[];
  // Sin acción queda un solo botón, con textoCancelar: el aviso de que algo ya se hizo.
  accion?: string;
  accionEnCurso: string;
  enCurso: boolean;
  // Mientras falte elegir algo, no se puede confirmar.
  falta?: boolean;
  error?: ReactNode;
  textoCancelar?: string;
  // El id del <form> que va en children: la acción lo envía, y Enter en un campo también.
  formulario?: string;
  alCancelar: () => void;
  alConfirmar: () => void;
};

// La confirmación de una acción que no se deshace (decisión 096): un diálogo modal con el fondo
// desenfocado. Es el <dialog> del navegador, que ya atrapa el foco, cierra con Escape y deja inerte
// lo de atrás. El foco arranca en lo primero que se puede tocar, nunca en el botón que confirma: un
// Enter apurado no confirma. Mientras la acción está en curso no se cierra.
export function Confirmacion({
  abierta,
  titulo,
  children,
  consecuencias = [],
  accion,
  accionEnCurso,
  enCurso,
  falta = false,
  error,
  textoCancelar = 'Cancelar',
  formulario,
  alCancelar,
  alConfirmar,
}: Props) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const idTitulo = useId();

  useEffect(() => {
    const elemento = dialogo.current;
    if (!elemento) return;
    if (abierta && !elemento.open) elemento.showModal();
    if (!abierta && elemento.open) elemento.close();
  }, [abierta]);

  function cancelar() {
    if (!enCurso) alCancelar();
  }

  return (
    <dialog
      ref={dialogo}
      aria-labelledby={idTitulo}
      // Escape: lo cierra la pantalla, para que su estado siga siendo el que manda.
      onCancel={(evento) => {
        evento.preventDefault();
        cancelar();
      }}
      // Si el navegador cierra el <dialog> directamente (por ejemplo, doble Escape), sincroniza el estado.
      onClose={() => {
        if (abierta) cancelar();
      }}
      // El clic en el fondo desenfocado le llega al <dialog> mismo: también cancela.
      onClick={(evento) => evento.target === evento.currentTarget && cancelar()}
      className="m-auto w-[min(560px,calc(100%-32px))] overflow-hidden rounded-superficie border border-linea bg-papel p-0 text-noche backdrop:bg-noche/40 backdrop:backdrop-blur-[4px]"
    >
      {abierta && (
        <>
          <div className="flex flex-col gap-4 px-6 pt-6 pb-5">
            <h2 id={idTitulo} className="text-xl font-semibold tracking-[-0.025em]">
              {titulo}
            </h2>
            {children}
            {consecuencias.length > 0 && (
              <ul className="flex flex-col gap-2">
                {consecuencias.map((consecuencia, i) => (
                  <li key={i} className="flex gap-2.5 text-[15px] leading-normal text-pizarra-700">
                    <span aria-hidden="true" className="mt-[9px] size-[5px] shrink-0 rounded-full bg-noche" />
                    <span>{consecuencia}</span>
                  </li>
                ))}
              </ul>
            )}
            {error && <MensajeError>{error}</MensajeError>}
          </div>
          <div className="flex flex-wrap justify-end gap-2.5 border-t border-linea bg-niebla px-6 py-4">
            <Boton onClick={cancelar} disabled={enCurso}>
              {textoCancelar}
            </Boton>
            {accion && (
              <Boton
                variante="organizador"
                className="font-semibold"
                type={formulario ? 'submit' : 'button'}
                form={formulario}
                onClick={formulario ? undefined : alConfirmar}
                disabled={enCurso || falta}
              >
                {enCurso ? accionEnCurso : accion}
              </Boton>
            )}
          </div>
        </>
      )}
    </dialog>
  );
}
