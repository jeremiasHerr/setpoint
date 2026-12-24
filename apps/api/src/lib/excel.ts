import * as XLSX from 'xlsx';

// Archivos .xlsx para bajar (decisión 225). Quien los usa arma las hojas como filas de celdas, sin saber
// nada del formato: un texto, un número, una fecha, plata o nada.

export type CeldaDeExcel = string | number | null | { dia: string } | { plata: number };

export type HojaDeExcel = {
  nombre: string;
  encabezado: string[];
  filas: CeldaDeExcel[][];
};

export const TIPO_EXCEL = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

// Excel cuenta los días desde el 30/12/1899. Con el número y no con un Date, la zona horaria del
// servidor no puede correr la fecha un día.
const DIAS_HASTA_1970 = 25_569;
const numeroDeDia = (dia: string) => Date.parse(`${dia}T00:00:00Z`) / 86_400_000 + DIAS_HASTA_1970;

// El texto va siempre como texto: un nombre que empieza con «=» no es una fórmula.
function aCelda(celda: CeldaDeExcel): XLSX.CellObject | null {
  if (celda === null) return null;
  if (typeof celda === 'string') return { t: 's', v: celda };
  if (typeof celda === 'number') return { t: 'n', v: celda };
  if ('dia' in celda) return { t: 'n', v: numeroDeDia(celda.dia), z: 'dd/mm/yyyy' };
  return { t: 'n', v: celda.plata, z: Number.isInteger(celda.plata) ? '"$"#,##0' : '"$"#,##0.00' };
}

// Excel no abre un libro con dos hojas iguales, con más de 31 letras o con : \ / ? * [ ] en el nombre.
export function nombresDeHoja(nombres: string[]): string[] {
  const usados = new Set<string>();
  return nombres.map((nombre) => {
    const limpio = nombre.replace(/[:\\/?*[\]]/g, '-').replace(/^'+|'+$/g, '').trim() || 'Hoja';
    let elegido = limpio.slice(0, 31).trim();
    for (let n = 2; usados.has(elegido.toLowerCase()); n++) {
      const sufijo = ` (${n})`;
      elegido = `${limpio.slice(0, 31 - sufijo.length).trim()}${sufijo}`;
    }
    usados.add(elegido.toLowerCase());
    return elegido;
  });
}

const LARGO_DE_UNA_FECHA = 10;
const largo = (celda: CeldaDeExcel) =>
  celda === null ? 0 : typeof celda === 'object' ? LARGO_DE_UNA_FECHA : String(celda).length;

// Cada hoja lleva el encabezado en la primera fila, con el filtro puesto, y las columnas del ancho de lo
// que tienen: se ordena y se imprime sin acomodar nada.
export function armarExcel(hojas: HojaDeExcel[]): Buffer {
  const libro = XLSX.utils.book_new();
  const nombres = nombresDeHoja(hojas.map((h) => h.nombre));

  hojas.forEach(({ encabezado, filas }, i) => {
    const hoja = XLSX.utils.aoa_to_sheet([encabezado, ...filas].map((fila) => fila.map(aCelda)));
    hoja['!cols'] = encabezado.map((titulo, c) => ({
      wch: Math.max(titulo.length + 3, ...filas.map((fila) => largo(fila[c]) + 2)),
    }));
    hoja['!autofilter'] = { ref: XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: filas.length, c: encabezado.length - 1 } }) };
    XLSX.utils.book_append_sheet(libro, hoja, nombres[i]);
  });

  return XLSX.write(libro, { type: 'buffer', bookType: 'xlsx' }) as Buffer;
}
