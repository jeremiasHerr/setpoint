import { useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Boton } from './components/Boton';
import { Campo } from './components/Campo';
import { Chip } from './components/Chip';
import { EncabezadoOrganizador } from './components/EncabezadoOrganizador';
import { Esqueleto } from './components/Esqueleto';
import { IconoLink, IconoOpciones } from './components/Iconos';
import { Numero } from './components/Numero';
import { Tarjeta } from './components/Tarjeta';

const navegacion = [
  { etiqueta: 'Jugadores', href: '#padron' },
  { etiqueta: 'Torneos', href: '#torneos' },
  { etiqueta: 'Tablero', href: '#tablero' },
];

const categorias = ['Todas', 'Segunda', 'Tercera'];

function Seccion({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-[13px] text-pizarra-500">{titulo}</h2>
      {children}
    </section>
  );
}

export function Catalogo() {
  const [categoria, setCategoria] = useState('Todas');
  const navegar = useNavigate();

  return (
    <div className="min-h-screen bg-papel">
      <EncabezadoOrganizador organizacion="Liga Amateur del Valle" navegacion={navegacion} activo="Jugadores" />

      <main className="mx-auto flex max-w-4xl flex-col gap-10 px-7 py-8">
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-display font-semibold tracking-[-0.02em]">Componentes</h1>
          <p className="text-[15px] text-pizarra-500">La base compartida de la web. Todo sale de los tokens de design.md.</p>
        </div>

        <Seccion titulo="acceso">
          <div className="flex flex-wrap items-center gap-3">
            <Boton variante="organizador" onClick={() => navegar('/ingresar')}>
              Ingresar
            </Boton>
            <Boton onClick={() => navegar('/registro')}>Registrar organización</Boton>
            <Boton onClick={() => navegar('/recuperar-contrasena')}>Recuperar contraseña</Boton>
          </div>
        </Seccion>

        <Seccion titulo="organizador">
          <div className="flex flex-wrap items-center gap-3">
            <Boton variante="organizador" onClick={() => navegar('/inicio')}>
              Inicio
            </Boton>
            <Boton onClick={() => navegar('/circuito')}>Tu circuito</Boton>
          </div>
        </Seccion>

        <Seccion titulo="boton">
          <div className="flex flex-wrap items-center gap-3">
            <Boton variante="principal">Pagar la inscripción</Boton>
            <Boton variante="organizador">Agregar jugador</Boton>
            <Boton>Importar planilla</Boton>
            <Boton variante="organizador" disabled>
              Guardar resultado
            </Boton>
            <Boton soloIcono="Copiar link">
              <IconoLink />
            </Boton>
            <Boton variante="suave" soloIcono="Más">
              <IconoOpciones />
            </Boton>
          </div>
        </Seccion>

        <Seccion titulo="campo">
          <div className="grid grid-cols-2 gap-3.5">
            <Campo id="catalogo-nombre" rotulo="Nombre del circuito o grupo" placeholder="Liga Amateur del Valle" />
            <Campo id="catalogo-importe" rotulo="Importe" numerico defaultValue="$45.000" />
          </div>
        </Seccion>

        <Seccion titulo="chip">
          <div className="flex gap-2">
            {categorias.map((c) => (
              <Chip key={c} activo={c === categoria} onClick={() => setCategoria(c)}>
                {c}
              </Chip>
            ))}
          </div>
        </Seccion>

        <Seccion titulo="tarjeta">
          <div className="grid grid-cols-2 gap-5">
            <Tarjeta className="flex flex-col gap-1.5 p-5">
              <span className="text-[15px] font-semibold">Otoño 26 · Tercera</span>
              <span className="text-sm text-pizarra-500">
                <Numero>32</Numero> inscriptos · <Numero>8</Numero> zonas
              </span>
            </Tarjeta>
            <Tarjeta variante="noche" className="flex flex-col gap-2">
              <span className="text-sm text-pizarra-400">Tu ranking</span>
              <Numero className="text-5xl font-medium tracking-[-0.04em] text-white">165</Numero>
              <span className="text-sm text-pizarra-400">puntos · puesto 1 de Tercera</span>
            </Tarjeta>
          </div>
        </Seccion>

        <Seccion titulo="numero">
          <div className="flex flex-wrap items-baseline gap-6 text-[15px]">
            <span>
              <Numero className="font-semibold">95</Numero> puntos
            </span>
            <Numero>sáb 14 nov · 10:00</Numero>
            <Numero>6-4 3-6 10-8</Numero>
            <Numero className="text-pizarra-500">quedan 6 días</Numero>
          </div>
        </Seccion>

        <Seccion titulo="esqueleto · pagina, lista y bloque">
          <div className="grid items-start gap-8 lg:grid-cols-3">
            <Esqueleto forma="pagina" />
            <Esqueleto forma="lista" />
            <Esqueleto forma="bloque" />
          </div>
        </Seccion>
      </main>
    </div>
  );
}
