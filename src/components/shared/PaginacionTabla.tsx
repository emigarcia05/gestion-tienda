"use client";

import PaginacionBarra from "@/components/shared/PaginacionBarra";

/**
 * Paginación estándar para tablas: encabezado fijo + 100 ítems por página.
 * Construye enlaces con basePath + params; el parámetro "pagina" se actualiza en cada enlace.
 */
interface Props {
  basePath: string;
  /** Parámetros actuales de la URL (sin "pagina"); se incluyen en cada enlace. */
  params: Record<string, string>;
  paginaActual: number;
  totalPaginas: number;
  total: number;
  pageSize: number;
}

function buildHref(basePath: string, params: Record<string, string>, pagina: number): string {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v != null && v !== "") p.set(k, v);
  }
  p.set("pagina", String(pagina));
  const qs = p.toString();
  return qs ? `${basePath}?${qs}` : basePath;
}

export default function PaginacionTabla({
  basePath,
  params,
  paginaActual,
  totalPaginas,
  total: _total,
  pageSize: _pageSize,
}: Props) {
  return (
    <PaginacionBarra
      modo="url"
      paginaActual={paginaActual}
      totalPaginas={totalPaginas}
      hrefDePagina={(pagina) => buildHref(basePath, params, pagina)}
    />
  );
}
