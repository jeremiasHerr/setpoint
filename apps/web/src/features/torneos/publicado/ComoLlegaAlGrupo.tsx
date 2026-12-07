import { Numero } from '../../../components/Numero';

type Props = {
  // El título y la descripción de la vista previa del link, como los arma la función de Cloudflare
  // (decisiones 144 y 205), con la imagen del logo.
  titulo: string;
  descripcion: string;
  mensaje: string;
  organizacion: string;
};

// Un celular con el chat del grupo, para ver cómo llega el mensaje antes de mandarlo (decisión 210).
// Es un dibujo: no se puede tocar, y los lectores de pantalla lo leen como una figura con el mensaje.
export function ComoLlegaAlGrupo({ titulo, descripcion, mensaje, organizacion }: Props) {
  const iniciales = organizacion
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');

  return (
    <figure className="m-0 flex flex-col items-center gap-3">
      <figcaption className="self-start text-[15px] font-semibold">Así lo ve el grupo</figcaption>
      <div className="h-[640px] w-[320px] rounded-[46px] bg-noche-900 p-3">
        <div className="flex h-full w-full flex-col overflow-hidden rounded-[36px] bg-linea-suave">
          <div
            aria-hidden="true"
            className="flex h-[30px] items-center justify-between bg-papel px-[22px] font-mono text-xs"
          >
            <span>21:04</span>
            <span className="h-[18px] w-[70px] rounded-full bg-noche-900" />
            <span className="w-5" />
          </div>
          <div className="flex h-[54px] items-center gap-2.5 border-b border-linea bg-papel px-3.5">
            <span
              aria-hidden="true"
              className="flex size-[34px] items-center justify-center rounded-full bg-cal text-[13px] font-semibold"
            >
              {iniciales}
            </span>
            <span className="truncate text-sm font-semibold">{organizacion}</span>
          </div>
          <div className="flex min-h-0 flex-1 flex-col justify-end gap-2 overflow-hidden px-3 py-4">
            <div className="flex w-[250px] flex-col gap-1.5 self-end rounded-[10px] bg-lona-fondo p-[5px]">
              <div className="overflow-hidden rounded-[7px] bg-papel">
                <img
                  src="/vista-previa-logo.jpg"
                  alt=""
                  width={1200}
                  height={630}
                  className="block h-auto w-full"
                />
                <div className="flex flex-col gap-0.5 bg-niebla px-[9px] pt-[7px] pb-2">
                  <span className="text-[13px] font-semibold">{titulo}</span>
                  <span className="line-clamp-2 text-xs leading-[1.35] text-pizarra-450">
                    {descripcion}
                  </span>
                  <span className="text-[11.5px] text-pizarra-450">{window.location.host}</span>
                </div>
              </div>
              <p className="m-0 px-[5px] text-[13px] leading-[1.4] break-words whitespace-pre-line">
                {mensaje}
              </p>
              <Numero className="self-end px-[5px] pb-0.5 text-[11px] text-pizarra-450">
                21:04
              </Numero>
            </div>
          </div>
          <div aria-hidden="true" className="flex h-14 items-center gap-2 bg-papel px-2.5">
            <span className="flex h-9 flex-1 items-center rounded-full bg-niebla px-3.5 text-[13px] text-pizarra-450">
              Mensaje
            </span>
            <span className="size-9 rounded-full bg-noche-900" />
          </div>
        </div>
      </div>
    </figure>
  );
}
