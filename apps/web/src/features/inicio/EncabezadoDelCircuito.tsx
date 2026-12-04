import { BotonLink } from '../../components/Boton';
import { IconoMas } from '../../components/IconoMas';
import { Numero } from '../../components/Numero';
import type { TorneosDeInicio } from './tiposDeInicio';

// Arriba del inicio: de quién son los torneos de abajo, con lo que falta jugar y «Nuevo torneo»
// (decisión 193). Los jugadores, el ranking y los cobros se mudaron al panel «El circuito».
export function EncabezadoDelCircuito({ torneos }: { torneos: TorneosDeInicio }) {
  const cifras = [
    { rotulo: 'Por jugar', valor: torneos.porJugar, alerta: false },
    { rotulo: 'Vencidos', valor: torneos.vencidos, alerta: torneos.vencidos > 0 },
  ];

  return (
    <section className="px-4 pt-8 md:px-7">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between md:gap-x-10">
        <h1 className="min-w-0 font-display text-[30px] leading-[1.05] font-semibold tracking-[-0.02em] text-noche md:text-[38px]">
          {torneos.organizacion}
        </h1>

        <div className="flex flex-wrap items-end gap-x-7 gap-y-4">
          {cifras.map(({ rotulo, valor, alerta }) => (
            <div key={rotulo} className="flex flex-col gap-0.5">
              <span className="text-[14.5px] text-pizarra-450">{rotulo}</span>
              {/* El rojo es solo vencimiento (design.md). */}
              <Numero className={`text-[30px] leading-tight font-medium ${alerta ? 'text-rojo-texto' : 'text-noche'}`}>{valor}</Numero>
            </div>
          ))}
          <BotonLink variante="principal" className="h-12 w-full text-[15px] font-semibold md:h-11 md:w-auto" to="/torneos/nuevo">
            <IconoMas className="size-3.5 stroke-[2.6]" />
            Nuevo torneo
          </BotonLink>
        </div>
      </div>
    </section>
  );
}
