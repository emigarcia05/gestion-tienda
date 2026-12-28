/** Clave de vínculo forma × entidad × sucursal (`cobros_vinc_cajas`). */
export function claveVinculoCobro(
  pagoId: string,
  entidadId: string | null,
  sucursalId: string
): string {
  return `${pagoId}|${entidadId ?? ""}|${sucursalId}`;
}
