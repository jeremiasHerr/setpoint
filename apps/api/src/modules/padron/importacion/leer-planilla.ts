import * as XLSX from "xlsx";

export type Celda = string | number | null;
export type FilaPlanilla = {
    fila: number;
    celdas: Celda[];
}

function limpiarCelda(valor: unknown): Celda {
    if(valor === null || valor === undefined) return null;
    
    if(typeof valor === "number") return valor;

    const texto = String(valor).trim();
    return texto === "" ? null : texto;
}

// xlsx lee un CSV como Windows-1252, y un CSV en UTF-8 sale con «MartÃ­n». Se decodifica antes: UTF-8 si
// es válido (sin el BOM) y, si no, Latin-1, que es como guarda Excel en español.
function abrirLibro(archivo: Buffer, nombreArchivo?: string): XLSX.WorkBook {
    if (!nombreArchivo || !/\.csv$/i.test(nombreArchivo)) return XLSX.read(archivo, {type: "buffer"});
    let texto: string;
    try {
        texto = new TextDecoder("utf-8", { fatal: true }).decode(archivo);
    } catch {
        texto = archivo.toString("latin1");
    }
    return XLSX.read(texto.replace(/^\uFEFF/, ""), {type: "string"});
}

// La primera hoja del libro, con su nombre: muchas veces es la categoría ("Tercera").
export function leerHoja(archivo: Buffer, nombreArchivo?: string): { nombre: string; filas: FilaPlanilla[] } {
    const libro = abrirLibro(archivo, nombreArchivo);
    const nombre = libro.SheetNames[0];
    return { nombre, filas: filasDeLaHoja(libro.Sheets[nombre]) };
}

// Todas las hojas con datos, en el orden del libro: cada una se procesa por separado (decisión 012).
export function leerHojas(archivo: Buffer, nombreArchivo?: string): { nombre: string; filas: FilaPlanilla[] }[] {
    const libro = abrirLibro(archivo, nombreArchivo);
    return libro.SheetNames
        .map((nombre) => ({ nombre, filas: filasDeLaHoja(libro.Sheets[nombre]) }))
        .filter((hoja) => hoja.filas.length > 0);
}

export function leerPlanilla(archivo: Buffer): FilaPlanilla[] {
    return leerHoja(archivo).filas;
}

function filasDeLaHoja(hoja: XLSX.WorkSheet): FilaPlanilla[] {
    const ref = hoja["!ref"];
    if (!ref) return [];

    const rango = XLSX.utils.decode_range(ref);

    const matriz = XLSX.utils.sheet_to_json<unknown[]>(hoja, {
        header: 1,
        defval:null,
        blankrows: true,
    });
    
    const filas: FilaPlanilla[] = matriz.map((celdas, i) => ({
        fila: rango.s.r + i + 1,
        celdas: celdas.map(limpiarCelda),
    }));

    return filas.filter((f) => f.celdas.some((c) => c !== null));

}