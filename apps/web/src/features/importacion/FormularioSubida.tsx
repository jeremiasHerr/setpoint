import { useEffect, useRef, useState, type DragEvent, type FormEvent } from 'react';
import { Boton } from '../../components/Boton';
import { Selector } from '../../components/Selector';
import { Tarjeta } from '../../components/Tarjeta';
import { Numero } from '../../components/Numero';
import { MensajeError } from '../../components/Aviso';
import { MiniaturaRanking, MiniaturaZonas } from './MiniaturasDePlanilla';
import { primerArchivoRepetido, textoDeArchivoRepetido, type QueSeImporta } from './decisiones';

// Lo que se sube: archivos, o el ranking pegado como texto (decisión 141).
export type Subida = { archivos: File[]; texto: string | null };

type Props = {
  para: QueSeImporta;
  categorias: string[];
  enviando: boolean;
  error?: string;
  // Sin categoría (null), se toma la que diga cada planilla (decisión 011).
  alSubir: (subida: Subida, categoria: string | null) => void;
};

// La opción de no elegir: la categoría sale del nombre de la hoja, de un título o del archivo.
const DE_LA_PLANILLA = '';

// Uno o varios archivos por categoría, hasta 10 por vez (decisión 012).
export const ARCHIVOS_MAXIMOS = 10;
// El mismo tope que la API, por archivo.
const MEGAS_MAXIMOS = 2;
// El mismo tope que la API.
const TEXTO_MAXIMO = 50_000;
const EXTENSIONES = ['.xlsx', '.xls', '.csv', '.pdf'];

const esPlanilla = (a: File) => EXTENSIONES.some((e) => a.name.toLowerCase().endsWith(e));

function tamanio(bytes: number) {
  return bytes >= 1024 * 1024
    ? `${(bytes / 1024 / 1024).toFixed(1).replace('.', ',')} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

const link =
  'font-semibold text-noche underline decoration-1 underline-offset-[3px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-noche';

type Modo = 'archivos' | 'texto';

// No hace falta configurar el circuito antes: las categorías y los torneos del calendario que la
// planilla trae y el circuito no tiene se crean al confirmar (decisión 011).
export function FormularioSubida({ para, categorias, enviando, error, alSubir }: Props) {
  const deTorneo = para === 'torneo';
  const [modo, setModo] = useState<Modo>('archivos');
  const [categoria, setCategoria] = useState(DE_LA_PLANILLA);
  const [archivos, setArchivos] = useState<File[]>([]);
  // Qué archivo está elegido dos veces, mirado sobre esta lista: mientras no se miró, no se puede subir.
  const [revisado, setRevisado] = useState<{ archivos: File[]; repetido: string | null }>();
  const [texto, setTexto] = useState('');
  const [arrastrando, setArrastrando] = useState(false);
  const [noEra, setNoEra] = useState<string | null>(null);
  // Entrar a un hijo del área dispara dragleave en el anterior: se cuentan las entradas y las salidas.
  const entradas = useRef(0);
  const campoTexto = useRef<HTMLTextAreaElement>(null);
  const pedirFoco = useRef(false);
  const demasiados = archivos.length > ARCHIVOS_MAXIMOS;
  const largo = texto.trim().length;
  const textoLargo = largo > TEXTO_MAXIMO;
  const repetido = revisado?.archivos === archivos ? revisado.repetido : null;
  const comprobado = revisado?.archivos === archivos;
  const listo = modo === 'archivos' ? archivos.length > 0 && !demasiados && comprobado && repetido === null : largo > 0 && !textoLargo;
  // Con varios archivos, cada uno dice su categoría: elegir una sola no tendría sentido.
  const unaFuente = modo === 'texto' || archivos.length <= 1;

  useEffect(() => {
    let vigente = true;
    primerArchivoRepetido(archivos).then(
      (nombre) => vigente && setRevisado({ archivos, repetido: nombre }),
      // Si no se pudo leer un archivo, no se frena: la API hace el mismo control.
      () => vigente && setRevisado({ archivos, repetido: null }),
    );
    return () => {
      vigente = false;
    };
  }, [archivos]);

  // «Pegalo acá» lleva el foco al campo, que recién existe después de cambiar de modo.
  useEffect(() => {
    if (pedirFoco.current && modo === 'texto') campoTexto.current?.focus();
    pedirFoco.current = false;
  }, [modo]);

  // Elegir o soltar suma a la lista; lo que no es una planilla no entra y se avisa.
  function sumar(nuevos: File[]) {
    const buenos = nuevos.filter(esPlanilla);
    const otros = nuevos.filter((a) => !esPlanilla(a));
    setNoEra(
      otros.length === 0
        ? null
        : otros.length === 1
          ? `«${otros[0].name}» no es una planilla: subí un Excel, un CSV o un PDF.`
          : `${otros.length} archivos no son planillas: subí Excel, CSV o PDF.`,
    );
    if (buenos.length > 0) setArchivos((antes) => [...antes, ...buenos]);
  }

  function soltar(e: DragEvent) {
    e.preventDefault();
    entradas.current = 0;
    setArrastrando(false);
    sumar([...e.dataTransfer.files]);
  }

  function quitar(i: number) {
    setArchivos((antes) => antes.filter((_, j) => j !== i));
    setNoEra(null);
  }

  function enviar(evento: FormEvent) {
    evento.preventDefault();
    if (!listo) return;
    const elegida = !deTorneo && unaFuente && categoria !== DE_LA_PLANILLA ? categoria : null;
    alSubir(modo === 'archivos' ? { archivos, texto: null } : { archivos: [], texto }, elegida);
  }

  const llevaArchivos = (e: DragEvent) => e.dataTransfer.types.includes('Files');
  const eventosDelArea = {
    onDragEnter: (e: DragEvent) => {
      if (!llevaArchivos(e)) return;
      e.preventDefault();
      entradas.current += 1;
      setArrastrando(true);
    },
    onDragOver: (e: DragEvent) => {
      if (llevaArchivos(e)) e.preventDefault();
    },
    onDragLeave: () => {
      entradas.current = Math.max(0, entradas.current - 1);
      if (entradas.current === 0) setArrastrando(false);
    },
    onDrop: soltar,
  };

  const ranking = (
    <div key="ranking" className="flex min-w-0 max-w-[164px] flex-1 flex-col gap-2">
      <MiniaturaRanking />
      <div>
        <b className={`block text-sm ${deTorneo ? 'font-medium text-pizarra-700' : 'font-semibold'}`}>
          {deTorneo ? 'El ranking, si querés' : 'Ranking'}
        </b>
        <span className="block text-[13px] leading-[1.35] text-pizarra-500">Excel, CSV o PDF</span>
      </div>
    </div>
  );
  const zonas = (
    <div key="zonas" className="flex min-w-0 max-w-[164px] flex-1 flex-col gap-2">
      <MiniaturaZonas />
      <div>
        <b className="block text-sm font-semibold">{deTorneo ? 'Zonas del torneo' : 'Zonas de un torneo'}</b>
        <span className="block text-[13px] leading-[1.35] text-pizarra-500">PDF, con los resultados</span>
      </div>
    </div>
  );

  return (
    <Tarjeta className="max-w-[560px] p-[22px]">
      <form onSubmit={enviar} className="flex flex-col gap-5">
        <h2 className="text-[17px] font-semibold">
          {deTorneo ? 'Subí el PDF con las zonas del torneo' : 'Subí el ranking o las zonas de un torneo'}
        </h2>

        {modo === 'archivos' ? (
          <div className="flex flex-col gap-3">
            <div
              {...eventosDelArea}
              className={`flex flex-col items-center gap-[18px] rounded-tarjeta ${
                arrastrando
                  ? 'border-2 border-noche bg-papel px-[19px] pb-[19px] pt-[21px]'
                  : 'border border-linea bg-niebla px-5 pb-5 pt-[22px]'
              }`}
            >
              {archivos.length === 0 ? (
                <div className="flex w-full justify-center gap-3.5 sm:gap-7">{deTorneo ? [zonas, ranking] : [ranking, zonas]}</div>
              ) : (
                <ul className="w-full rounded-control border border-linea bg-papel">
                  {archivos.map((a, i) => (
                    <li
                      key={`${i}-${a.name}`}
                      className="flex h-12 items-center gap-2.5 border-b border-linea-suave pl-3 text-sm last:border-b-0"
                    >
                      <svg
                        width="18"
                        height="18"
                        viewBox="0 0 24 24"
                        fill="none"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                        className="shrink-0 stroke-pizarra-500"
                      >
                        <path d="M6 3h8l4 4v14H6z" />
                        <path d="M14 3v4h4" />
                      </svg>
                      <span className="min-w-0 flex-1 truncate font-medium">{a.name}</span>
                      <Numero className="shrink-0 text-[13px] text-pizarra-500">{tamanio(a.size)}</Numero>
                      <button
                        type="button"
                        onClick={() => quitar(i)}
                        aria-label={`Quitar ${a.name}`}
                        title={`Quitar ${a.name}`}
                        className="grid size-11 shrink-0 place-items-center rounded-control text-pizarra-500 hover:text-noche focus-visible:outline-2 focus-visible:outline-noche"
                      >
                        <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                          <path d="M5 5l10 10M15 5L5 15" />
                        </svg>
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              <div className="flex flex-col items-center gap-2">
                {/* El input queda siempre montado, también mientras se arrastra, para no perder el foco. */}
                <input
                  id="importacion-archivo"
                  type="file"
                  multiple
                  accept=".xlsx,.xls,.csv,.pdf"
                  aria-describedby="importacion-ayuda importacion-error"
                  onChange={(e) => {
                    sumar([...(e.target.files ?? [])]);
                    // Para poder volver a elegir un archivo que se quitó.
                    e.target.value = '';
                  }}
                  className="peer sr-only"
                />
                {arrastrando ? (
                  <p className="flex h-10 items-center text-[15px] font-semibold text-noche">Soltalos para subirlos</p>
                ) : (
                  <div className="flex flex-wrap items-center justify-center gap-2.5">
                    {/* El input nativo queda oculto: su botón viene en el idioma del navegador. */}
                    <label
                      htmlFor="importacion-archivo"
                      className="inline-flex h-10 shrink-0 cursor-pointer items-center whitespace-nowrap rounded-control border border-borde-campo bg-papel px-4 text-[15px] font-semibold peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-noche hover:bg-linea-suave"
                    >
                      {archivos.length > 0 ? 'Sumar otro' : 'Elegir archivos'}
                    </label>
                    <span className="text-sm text-pizarra-500">{archivos.length > 0 ? 'o soltalo acá' : 'o soltalos acá'}</span>
                  </div>
                )}
                <p id="importacion-ayuda" className="text-[13px] text-pizarra-500">
                  Hasta <Numero>{ARCHIVOS_MAXIMOS}</Numero>, de <Numero>{MEGAS_MAXIMOS}</Numero> MB cada uno
                </p>
              </div>
            </div>
            {!deTorneo && (
              <p className="text-[13px] leading-normal text-pizarra-500">
                ¿Lo tenés como texto?{' '}
                <button
                  type="button"
                  className={link}
                  onClick={() => {
                    setModo('texto');
                    pedirFoco.current = true;
                  }}
                >
                  Pegalo acá
                </button>
              </p>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            <label htmlFor="importacion-texto" className="text-[13px] font-semibold text-pizarra-500">
              Ranking
            </label>
            <textarea
              ref={campoTexto}
              id="importacion-texto"
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              rows={10}
              placeholder={'Ranking Tercera 2026\nPrim 25 · Ver 26 · Pretemp 26 · Total\n1. Martín Sanhueza 10 15 50 75\n2. Diego Antileo 15 10 10 35'}
              aria-describedby="importacion-ayuda-texto importacion-error"
              aria-invalid={textoLargo || undefined}
              className="min-h-[200px] resize-y rounded-control border border-borde-campo px-3.5 py-3 text-sm leading-relaxed text-noche outline-none placeholder:text-pizarra-450 focus:border-2 focus:border-noche focus:px-[13px] focus:py-[11px] aria-invalid:border-2 aria-invalid:border-noche"
            />
            <p id="importacion-ayuda-texto" className="text-[13px] leading-normal text-pizarra-500">
              {textoLargo ? (
                'Es demasiado texto: pegá una categoría por vez.'
              ) : (
                <>
                  Un jugador por línea, como en la planilla o en el grupo. ¿Tenés el archivo?{' '}
                  <button type="button" className={link} onClick={() => setModo('archivos')}>
                    Subilo
                  </button>
                </>
              )}
            </p>
          </div>
        )}

        {deTorneo || !unaFuente ? null : categorias.length > 0 ? (
          <Selector
            id="importacion-categoria"
            rotulo="Categoría del ranking"
            value={categoria}
            onChange={(e) => setCategoria(e.target.value)}
          >
            <option value={DE_LA_PLANILLA}>La que diga el ranking</option>
            {categorias.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Selector>
        ) : (
          <p className="rounded-control bg-niebla px-3.5 py-3 text-sm leading-normal text-pizarra-700">
            La categoría la tomamos del nombre de la hoja, de un título o del nombre del archivo, como «Ranking Tercera
            2026.xlsx». Si no la dice, la elegís al revisar.
          </p>
        )}

        <MensajeError id="importacion-error">
          {modo === 'archivos' && noEra
            ? noEra
            : modo === 'archivos' && demasiados
              ? `Elegiste ${archivos.length} archivos: subí hasta ${ARCHIVOS_MAXIMOS} por vez.`
              : modo === 'archivos' && repetido
                ? textoDeArchivoRepetido(repetido)
                : error}
        </MensajeError>

        <div className="flex flex-wrap items-center gap-x-3.5 gap-y-2">
          <Boton type="submit" variante="organizador" disabled={!listo || enviando}>
            {modo === 'texto'
              ? 'Leer el texto'
              : deTorneo
                ? archivos.length > 1
                  ? 'Leer los archivos'
                  : 'Leer el PDF'
                : archivos.length > 1
                  ? 'Leer las planillas'
                  : 'Leer la planilla'}
          </Boton>
          <p className="text-sm text-pizarra-500">No se guarda nada hasta que lo revises.</p>
        </div>
      </form>
    </Tarjeta>
  );
}
