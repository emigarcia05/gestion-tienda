"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  listarEntidadesFinTesoreriaAction,
  listarSucursalesTesoreriaAction,
} from "@/actions/cajasTesoreria";
import type { FinTesoreriaEntidadItem } from "@/lib/cajasTesoreriaEntidades";
import type { SucursalTesoreriaOption } from "@/services/cajasTesoreria.service";

/** Entidades y sucursales de los modales Nueva Caja / Editar Caja. */
export function useCatalogosCajaTesoreria(open: boolean): {
  entidades: FinTesoreriaEntidadItem[];
  sucursales: SucursalTesoreriaOption[];
} {
  const [entidades, setEntidades] = useState<FinTesoreriaEntidadItem[]>([]);
  const [sucursales, setSucursales] = useState<SucursalTesoreriaOption[]>([]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    void Promise.all([
      listarEntidadesFinTesoreriaAction(),
      listarSucursalesTesoreriaAction(),
    ]).then(([resEntidades, resSucursales]) => {
      if (cancelled) return;
      if (!resEntidades.ok) {
        toast.error(resEntidades.error ?? "No se pudieron cargar las entidades.");
        setEntidades([]);
      } else {
        setEntidades(resEntidades.data);
      }
      if (!resSucursales.ok) {
        toast.error(resSucursales.error ?? "No se pudieron cargar las sucursales.");
        setSucursales([]);
      } else {
        setSucursales(resSucursales.data);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [open]);

  return { entidades, sucursales };
}
