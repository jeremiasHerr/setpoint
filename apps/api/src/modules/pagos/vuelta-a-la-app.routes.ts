import { Router } from 'express';
import { VUELTA_DEL_PAGO_EN_LA_APP } from '@setpoint/shared';

// Adónde vuelve MercadoPago cuando el checkout se abrió desde la app (decisión 198). La página abre
// la app, que cierra la pestaña del checkout y confirma la inscripción consultando a la API: la
// confirmación viene del webhook, nunca de acá. No lee nada de lo que MercadoPago agrega a la URL.
//
// No es una redirección: el navegador puede frenar el salto a la app si no lo pidió un toque, y
// entonces queda el botón, que sí es un toque. Va con los colores de design.md y las marcas del
// logo, como el splash de la app (decisión 107), sin fuentes que cargar, porque se ve un instante.
const NOCHE = '#101A2C';
const PIZARRA_400 = '#9AA5B8';
const PAPEL = '#FFFFFF';
const PELOTA = '#CDF546';

// Las marcas de docs/logos/marcas-logo-sobre-negro.svg, sin el nombre.
const MARCAS = `<svg class="marcas" viewBox="0 0 131 110" role="img" aria-label="Setpoint">
  <rect x="0" y="24.91" width="22.83" height="85.09" rx="4.15" fill="${PAPEL}"/>
  <rect x="35.28" y="24.91" width="22.83" height="85.09" rx="4.15" fill="${PAPEL}"/>
  <rect x="70.57" y="24.91" width="22.83" height="85.09" rx="4.15" fill="${PAPEL}"/>
  <rect x="107.92" y="0" width="22.83" height="85.09" rx="4.15" fill="${PELOTA}"/>
</svg>`;

const PAGINA = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Volviendo a Setpoint</title>
<style>
  body { margin: 0; min-height: 100vh; display: flex; align-items: center; justify-content: center;
    background: ${NOCHE}; color: ${PAPEL}; font-family: 'Instrument Sans', sans-serif; }
  main { max-width: 320px; padding: 24px; }
  .marcas { display: block; height: 36px; margin-bottom: 32px; }
  h1 { margin: 0 0 8px; font-size: 24px; line-height: 1.2; }
  p { margin: 0 0 24px; font-size: 16px; line-height: 1.45; color: ${PIZARRA_400}; }
  a { display: block; padding: 17px 16px; border-radius: 8px; background: ${PAPEL}; color: ${NOCHE};
    font-size: 17px; font-weight: 600; text-align: center; text-decoration: none; }
  a:focus-visible { outline: 3px solid ${PAPEL}; outline-offset: 3px; }
</style>
</head>
<body>
<main>
  ${MARCAS}
  <h1>Volviendo a Setpoint</h1>
  <p>Si la app no se abre sola, tocá el botón. Ahí ves si se confirmó tu inscripción.</p>
  <a href="${VUELTA_DEL_PAGO_EN_LA_APP}">Volver a la app</a>
</main>
<script>location.replace(${JSON.stringify(VUELTA_DEL_PAGO_EN_LA_APP)});</script>
</body>
</html>`;

export const vueltaALaAppRouter = Router();

vueltaALaAppRouter.get('/', (_req, res) => {
  res.type('html').send(PAGINA);
});
