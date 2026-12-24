import type { DevolucionDeLaBaja, InscripcionDelTorneo, InscripcionesDelTorneo, MedioPago } from '@setpoint/shared';
import type { HojaDeExcel } from '../../lib/excel';

// Los inscriptos de un torneo en un Excel (decisión 225): lo mismo que muestra la pantalla Inscripciones,
// sin teléfonos ni emails. Lógica pura.

const MEDIO: Record<MedioPago, string> = {
  mercadopago: 'Mercado Pago',
  efectivo: 'Efectivo',
  transferencia: 'Transferencia',
  otro: 'Otro',
};

const DEVOLUCION: Record<DevolucionDeLaBaja, string> = {
  pendiente: 'Pendiente',
  hecha: 'Hecha',
  no_corresponde: 'No corresponde',
};

const medio = (m: MedioPago | null) => (m ? MEDIO[m] : null);

// Primero quienes pagaron y después las reservas, cada grupo por apellido: es la lista con la que se
// entregan las pelotas, no la de la pantalla, que pone arriba al último en llegar.
const enOrden = (a: InscripcionDelTorneo, b: InscripcionDelTorneo) =>
  Number(b.estado === 'pagada') - Number(a.estado === 'pagada') ||
  a.apellido.localeCompare(b.apellido, 'es') ||
  a.nombre.localeCompare(b.nombre, 'es');

// La hoja de inscriptos va siempre; la lista de espera y las bajas, solo si hay alguien.
export function hojasDeInscriptos({ inscripciones, listaDeEspera, bajas }: InscripcionesDelTorneo): HojaDeExcel[] {
  const hojas: HojaDeExcel[] = [
    {
      nombre: 'Inscriptos',
      encabezado: ['Apellido', 'Nombre', 'Estado', 'Medio de pago', 'Pagó', 'Se inscribió'],
      filas: [...inscripciones].sort(enOrden).map((i) => [
        i.apellido,
        i.nombre,
        i.estado === 'pagada' ? 'Pagada' : 'Reservando',
        // El medio de una reserva es el que se está intentando: todavía no pagó con nada.
        i.estado === 'pagada' ? medio(i.medio) : null,
        i.monto === null ? null : { plata: i.monto },
        { dia: i.fecha },
      ]),
    },
  ];
  if (listaDeEspera.length > 0) {
    hojas.push({
      nombre: 'Lista de espera',
      encabezado: ['Puesto', 'Apellido', 'Nombre', 'Se anotó'],
      filas: listaDeEspera.map((e) => [e.posicion, e.apellido, e.nombre, { dia: e.fecha }]),
    });
  }
  if (bajas.length > 0) {
    hojas.push({
      nombre: 'Bajas',
      encabezado: ['Apellido', 'Nombre', 'Se dio de baja', 'Medio de pago', 'Había pagado', 'Devolución'],
      filas: bajas.map((b) => [b.apellido, b.nombre, { dia: b.fecha }, medio(b.medio), { plata: b.monto }, DEVOLUCION[b.devolucion]]),
    });
  }
  return hojas;
}
