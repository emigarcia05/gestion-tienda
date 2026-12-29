import { z } from "zod";
import { normalizarTextoMayusculasEsAr } from "@/lib/textoMayusculas";

/** Ítem del catálogo `tesoreria_titulares`. */
export interface TesoreriaTitularItem {
  id: string;
  nombre: string;
}

/** Nombre persistido en `tesoreria_cajas.titular`. */
export const titularCajaTesoreriaSchema = z
  .string()
  .trim()
  .min(1, "Seleccioná un titular válido.")
  .max(200, "El titular es demasiado largo.");

export function normalizarNombreTitularCaja(nombre: string): string {
  return normalizarTextoMayusculasEsAr(nombre);
}

/** Catálogo de `personal` (titular financiero) + valor actual si es legado. */
export function opcionesTitularTesoreria(
  catalogo: readonly string[],
  valorActual?: string | null
): string[] {
  const nombres = [...catalogo];
  const actual = valorActual ? normalizarNombreTitularCaja(valorActual) : "";
  if (actual && !nombres.includes(actual)) {
    nombres.unshift(actual);
  }
  return nombres;
}
