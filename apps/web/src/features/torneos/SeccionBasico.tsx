import type { DatosConvocatoria } from '@setpoint/shared';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Boton } from '../../components/Boton';
import { Campo } from '../../components/Campo';
import { Chip } from '../../components/Chip';
import { IconoCerrar } from '../../components/Iconos';
import { Selector } from '../../components/Selector';
import { Tarjeta } from '../../components/Tarjeta';
import { MensajeError } from '../../components/Aviso';
import { soyTitular } from '../auth/sesion';
import type { ErroresConvocatoria } from './useConvocatoria';

type Props = {
  nombre: string;
  suelto: boolean;
  etapa: string | null;
  sumaAlRanking: boolean;
  categorias: DatosConvocatoria['categorias'];
  // Lo que ofrece el circuito para elegir.
  usaRanking: boolean;
  etapasDelCircuito: string[];
  categoriasDelCircuito: string[];
  // Cupo con el que entra una categoría recién elegida: grupos × jugadores por grupo.
  cupoPorDefecto: number;
  // Publicado, ya hay inscripciones: no se cambia de tipo ni de categorías.
  categoriasFijas: boolean;
  // Con la inscripción cerrada, solo el nombre: lo demás se muestra en una línea (decisión 215).
  soloNombre?: boolean;
  errores: ErroresConvocatoria;
  alCambiarNombre: (nombre: string) => void;
  alCambiarSuelto: (suelto: boolean) => void;
  // Un torneo del calendario, o ninguno porque no suma (sumaAlRanking false).
  alCambiarEtapa: (etapa: string | null, sumaAlRanking: boolean) => void;
  alCambiarCategorias: (categorias: DatosConvocatoria['categorias']) => void;
};

// El valor de «Ninguno» en el selector del torneo del calendario. Ningún nombre de torneo del
// calendario empieza con un espacio: se guardan sin espacios a los costados.
const NO_SUMA = ' no-suma';

const tipos = [
  { suelto: false, titulo: 'Del circuito', detalle: 'Con las categorías de tu circuito.' },
  { suelto: true, titulo: 'Suelto', detalle: 'Por diversión: no suma al ranking y se anota cualquiera del padrón.' },
];

export function SeccionBasico({
  nombre,
  suelto,
  etapa,
  sumaAlRanking,
  categorias,
  usaRanking,
  etapasDelCircuito,
  categoriasDelCircuito,
  cupoPorDefecto,
  categoriasFijas,
  soloNombre = false,
  errores,
  alCambiarNombre,
  alCambiarSuelto,
  alCambiarEtapa,
  alCambiarCategorias,
}: Props) {
  const hayCircuito = categoriasDelCircuito.length > 0;

  return (
    <Tarjeta className="flex flex-col gap-4 p-5">
      <h2 className="text-[17px] font-semibold">Lo básico</h2>

      <div className="flex flex-col gap-2">
        <Campo
          id="torneo-nombre"
          rotulo="Nombre"
          // Con "Ej.:" para que no se lea como un nombre ya cargado.
          placeholder={suelto ? 'Ej.: Torneo de fin de año' : 'Ej.: Torneo Primavera 26'}
          maxLength={80}
          value={nombre}
          onChange={(e) => alCambiarNombre(e.target.value)}
          aria-invalid={errores.nombre ? true : undefined}
          aria-describedby={errores.nombre ? 'torneo-nombre-error' : undefined}
        />
        <MensajeError id="torneo-nombre-error">{errores.nombre}</MensajeError>
      </div>

      {soloNombre && (
        <p className="text-sm text-pizarra-500">
          {suelto ? 'Torneo suelto' : 'Del circuito'}
          {etapa && `, suma a ${etapa}`}. {categorias.length === 1 ? 'Categoría' : 'Categorías'}:{' '}
          {categorias.map((c) => c.categoria).join(', ')}.
        </p>
      )}

      {/* Sin categorías en el circuito no hay a qué sumarlo: es suelto sí o sí (decisión 089). */}
      {soloNombre ? null : hayCircuito ? (
        <div className="flex flex-col gap-2">
          <h3 className="text-[13px] font-semibold text-pizarra-500">¿De qué es este torneo?</h3>
          <div role="radiogroup" aria-label="Tipo de torneo" className="grid gap-2.5 sm:grid-cols-2">
            {tipos.map((tipo) => {
              const elegido = tipo.suelto === suelto;
              return (
                <button
                  key={tipo.titulo}
                  type="button"
                  role="radio"
                  aria-checked={elegido}
                  disabled={categoriasFijas && !elegido}
                  onClick={() => !elegido && alCambiarSuelto(tipo.suelto)}
                  className={`flex flex-col gap-1 rounded-tarjeta p-3.5 text-left disabled:opacity-40 ${
                    elegido ? 'border-2 border-noche px-[13px] py-[13px]' : 'border border-linea hover:bg-niebla'
                  }`}
                >
                  <span className="flex items-center gap-2 text-sm font-semibold">
                    <span
                      className={`size-2.5 rounded-full ${elegido ? 'bg-lona-texto ring-1 ring-noche' : 'border border-pizarra-400'}`}
                    />
                    {tipo.titulo}
                  </span>
                  <span className="text-[13px] leading-[1.4] text-pizarra-500">
                    {/* Con ranking, el del circuito se siembra con él, sume o no (decisiones 207 y 216). */}
                    {tipo.detalle}
                    {!tipo.suelto && usaRanking && ' Se siembra con el ranking.'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <p className="rounded-control bg-niebla px-3.5 py-3 text-[13px] leading-[1.45] text-pizarra-500">
          <span className="font-semibold text-noche">Torneo suelto.</span> No suma a ningún ranking y se anota cualquiera
          del padrón. Cuando armes tu circuito, vas a poder sumarle torneos.
        </p>
      )}

      {soloNombre ? null : suelto ? (
        <CategoriasSueltas
          categorias={categorias}
          categoriasDelCircuito={categoriasDelCircuito}
          cupoPorDefecto={cupoPorDefecto}
          fijas={categoriasFijas}
          error={errores.categorias}
          alCambiar={alCambiarCategorias}
        />
      ) : (
        <>
          {/* Sin ranking no hay casilleros: no suma a ninguno. Con ranking, el del circuito suma a
              uno, o a ninguno si se elige a propósito, como un Master (decisiones 207 y 216). Nada
              viene elegido, y se exige al publicar. */}
          {usaRanking && (
            <div className="flex flex-col gap-2">
              <Selector
                id="torneo-etapa"
                rotulo="Torneo del calendario"
                value={sumaAlRanking ? (etapa ?? '') : NO_SUMA}
                vacio={sumaAlRanking && etapa === null}
                onChange={(e) =>
                  e.target.value === NO_SUMA ? alCambiarEtapa(null, false) : alCambiarEtapa(e.target.value || null, true)
                }
                aria-invalid={errores.etapa ? true : undefined}
                aria-describedby={[!sumaAlRanking && 'torneo-etapa-no-suma', errores.etapa && 'torneo-etapa-error'].filter(Boolean).join(' ') || undefined}
              >
                {/* La indicación no se puede volver a elegir: no figura en la lista. */}
                <option value="" disabled hidden>
                  {etapasDelCircuito.length > 0 ? 'Elegí el torneo del calendario' : 'Todavía no cargaste ninguno'}
                </option>
                {etapasDelCircuito.map((nombreEtapa) => (
                  <option key={nombreEtapa} value={nombreEtapa} className="text-noche">
                    {nombreEtapa}
                  </option>
                ))}
                <option value={NO_SUMA} className="text-noche">
                  Ninguno: no suma puntos
                </option>
              </Selector>
              {!sumaAlRanking && (
                <p id="torneo-etapa-no-suma" className="text-xs text-pizarra-500">
                  Se siembra con el ranking de su categoría, pero no le da puntos a nadie. Como un Master.
                </p>
              )}
              {sumaAlRanking && etapasDelCircuito.length === 0 && (
                <p className="text-xs text-pizarra-500">
                  {soyTitular() ? (
                    <>
                      Cargalos en{' '}
                      <Link to="/circuito" className="font-semibold text-noche underline underline-offset-2">
                        Tu circuito
                      </Link>
                      , o hacé este torneo suelto.
                    </>
                  ) : (
                    'Los carga quien administra el circuito. Mientras, podés hacer este torneo suelto.'
                  )}
                </p>
              )}
              <MensajeError id="torneo-etapa-error">{errores.etapa}</MensajeError>
            </div>
          )}
          <CategoriasDelCircuito
            categorias={categorias}
            categoriasDelCircuito={categoriasDelCircuito}
            cupoPorDefecto={cupoPorDefecto}
            fijas={categoriasFijas}
            error={errores.categorias}
            alCambiar={alCambiarCategorias}
          />
        </>
      )}
    </Tarjeta>
  );
}

type PropsCategorias = {
  categorias: DatosConvocatoria['categorias'];
  categoriasDelCircuito: string[];
  cupoPorDefecto: number;
  fijas: boolean;
  error?: string;
  alCambiar: (categorias: DatosConvocatoria['categorias']) => void;
};

function CategoriasDelCircuito({ categorias, categoriasDelCircuito, cupoPorDefecto, fijas, error, alCambiar }: PropsCategorias) {
  function alternar(categoria: string) {
    if (fijas) return;
    if (categorias.some((c) => c.categoria === categoria)) {
      alCambiar(categorias.filter((c) => c.categoria !== categoria));
      return;
    }
    // Se reconstruye desde las del circuito para conservar su orden.
    alCambiar(
      categoriasDelCircuito.flatMap((nombreCategoria) => {
        const elegida = categorias.find((c) => c.categoria === nombreCategoria);
        if (elegida) return [elegida];
        return nombreCategoria === categoria ? [{ categoria, cupo: cupoPorDefecto }] : [];
      }),
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-[13px] font-semibold text-pizarra-500">Categorías que se disputan</h3>
      <div className="flex flex-wrap gap-2">
        {categoriasDelCircuito.map((categoria) => (
          <Chip
            key={categoria}
            activo={categorias.some((c) => c.categoria === categoria)}
            disabled={fijas}
            className="disabled:cursor-not-allowed disabled:opacity-60"
            onClick={() => alternar(categoria)}
          >
            {categoria}
          </Chip>
        ))}
      </div>
      <MensajeError id="torneo-categorias-error">{error}</MensajeError>
    </div>
  );
}

const LARGO_MAXIMO_CATEGORIA = 40;

// Las de un torneo suelto se escriben acá y son solo suyas: no aparecen en Tu circuito (decisión 089).
function CategoriasSueltas({
  categorias,
  categoriasDelCircuito,
  cupoPorDefecto,
  fijas,
  error,
  alCambiar,
}: PropsCategorias & { fijas: boolean }) {
  const [nueva, setNueva] = useState('');
  const [problema, setProblema] = useState<string | null>(null);

  function agregar() {
    const nombre = nueva.trim();
    if (!nombre) return;
    const igual = (otra: string) => otra.toLowerCase() === nombre.toLowerCase();
    if (categorias.some((c) => igual(c.categoria))) {
      setProblema('Ya está en el torneo');
      return;
    }
    if (categoriasDelCircuito.some(igual)) {
      setProblema('Esa ya es una categoría de tu circuito: usá otro nombre');
      return;
    }
    alCambiar([...categorias, { categoria: nombre, cupo: cupoPorDefecto }]);
    setNueva('');
    setProblema(null);
  }

  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-[13px] font-semibold text-pizarra-500">Categorías</h3>
      {categorias.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {categorias.map(({ categoria }) => (
            <span
              key={categoria}
              className="inline-flex h-[34px] items-center gap-1.5 rounded-full border border-noche bg-noche pr-2 pl-[13px] text-sm font-medium text-white"
            >
              {categoria}
              {!fijas && (
                <button
                  type="button"
                  aria-label={`Quitar ${categoria}`}
                  onClick={() => alCambiar(categorias.filter((c) => c.categoria !== categoria))}
                  className="flex size-5 items-center justify-center rounded-full text-pizarra-400 hover:bg-borde-noche hover:text-white"
                >
                  <IconoCerrar className="size-2.5 stroke-[2.6]" />
                </button>
              )}
            </span>
          ))}
        </div>
      )}
      {!fijas && (
        <div className="flex gap-2">
          <input
            id="torneo-categoria-nueva"
            aria-label="Nueva categoría"
            placeholder="Libre, +40, Mixto…"
            maxLength={LARGO_MAXIMO_CATEGORIA}
            value={nueva}
            onChange={(e) => {
              setNueva(e.target.value);
              setProblema(null);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                agregar();
              }
            }}
            className="h-10 min-w-0 flex-1 rounded-control border border-borde-campo px-3.5 text-[15px] outline-none placeholder:text-pizarra-450 focus:border-2 focus:border-noche focus:px-[13px]"
          />
          <Boton onClick={agregar} disabled={!nueva.trim()}>
            Agregar
          </Boton>
        </div>
      )}
      <p className="text-xs text-pizarra-500">Si no dividís por nivel, alcanza con una.</p>
      <MensajeError id="torneo-categorias-error">{problema ?? error}</MensajeError>
    </div>
  );
}
