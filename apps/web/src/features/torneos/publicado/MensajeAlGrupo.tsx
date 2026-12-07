type Props = {
  mensaje: string;
  editado: boolean;
  // Si se borró algún link: se vuelve a sumar al final, y se avisa.
  faltaban: boolean;
  alCambiar: (mensaje: string) => void;
  alRestaurar: () => void;
};

// El texto que abre WhatsApp, para cambiarlo antes de mandarlo (decisión 210).
export function MensajeAlGrupo({ mensaje, editado, faltaban, alCambiar, alRestaurar }: Props) {
  return (
    <section className="flex flex-col gap-2.5">
      <div className="flex min-h-11 items-center justify-between gap-3">
        <label htmlFor="mensaje-al-grupo" className="text-[15px] font-semibold">
          El mensaje que se manda
        </label>
        {editado && (
          <button
            type="button"
            onClick={alRestaurar}
            className="h-11 rounded-control px-1 text-sm font-medium text-pizarra-500 underline underline-offset-4 hover:text-noche focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-noche"
          >
            Volver al mensaje original
          </button>
        )}
      </div>
      <textarea
        id="mensaje-al-grupo"
        rows={6}
        value={mensaje}
        onChange={(e) => alCambiar(e.target.value)}
        aria-describedby="mensaje-al-grupo-ayuda"
        className="w-full resize-y rounded-control border border-borde-campo bg-papel px-4 py-3.5 text-base leading-normal text-noche focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-noche"
      />
      <p id="mensaje-al-grupo-ayuda" className="text-sm text-pizarra-450" aria-live="polite">
        {faltaban ? (
          <span className="font-medium text-noche">
            Sin el link no se pueden anotar: lo sumamos al final.
          </span>
        ) : (
          'Escribilo como quieras. El botón abre WhatsApp con este texto y elegís el grupo.'
        )}
      </p>
    </section>
  );
}
