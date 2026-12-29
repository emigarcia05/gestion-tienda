/**
 * Escritura CSV UTF-8 con BOM (Excel) y escape RFC4180.
 * Crea el directorio padre; el cuerpo lo escribe `writeCsvFile`.
 */
import fs from "node:fs/promises";
import path from "node:path";
import { writeCsvFile } from "./csvIo";

export async function writeCsv(
  filePath: string,
  columns: readonly string[],
  rows: Array<Record<string, string>>,
): Promise<void> {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await writeCsvFile(filePath, columns, rows);
}
