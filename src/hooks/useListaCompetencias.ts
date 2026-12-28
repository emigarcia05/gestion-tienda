"use client";

import { useCallback, useEffect, useState } from "react";
import { listCompetenciasAction } from "@/actions/competenciaPrecios";
import type { CompetenciaParaCliente } from "@/services/competencia.service";

/** Lista de competidores al abrir Gestionar Competidores o Comparar Precios. */
export function useListaCompetencias(open: boolean) {
  const [lista, setLista] = useState<CompetenciaParaCliente[]>([]);
  const [loading, setLoading] = useState(false);
  const [busqueda, setBusqueda] = useState("");

  const cargar = useCallback(async () => {
    setLoading(true);
    try {
      const rows = await listCompetenciasAction();
      setLista(rows);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    setBusqueda("");
    void cargar();
  }, [open, cargar]);

  return { lista, loading, busqueda, setBusqueda, cargar };
}
