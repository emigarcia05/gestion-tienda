import * as XLSX from "xlsx";
import { armarHojaPxListasExcel } from "@/lib/pxListasPreciosExcel";
import { listarItemsPxListasActivos } from "@/services/pxListasPreciosPage.service";

function fechaArchivoArgentina(ahora = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Argentina/Buenos_Aires",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(ahora);
}

/** Libro con los productos activos y el PX / % de cada lista. */
export async function armarExcelPxListasActivas(): Promise<{ filename: string; bytes: Buffer }> {
  const datos = await listarItemsPxListasActivos();
  const hoja = armarHojaPxListasExcel(datos);
  const ws = XLSX.utils.aoa_to_sheet(hoja.filas);
  ws["!cols"] = hoja.anchos;
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Px Listas");
  const bytes = XLSX.write(wb, { type: "buffer", bookType: "xlsx" }) as Buffer;
  return { filename: `px-listas-${fechaArchivoArgentina()}.xlsx`, bytes };
}
