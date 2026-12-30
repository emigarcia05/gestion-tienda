"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Calculator, Settings2 } from "lucide-react";
import ClassicFilteredTableLayout from "@/components/shared/ClassicFilteredTableLayout";
import TablaFinAnaCosFina, { type FinAnaCosFinaFila } from "@/components/finanzas/TablaFinAnaCosFina";
import GestionarMarcasFinAnaCosFinaModal from "@/components/finanzas/GestionarMarcasFinAnaCosFinaModal";
import GestionarPagosFinAnaCosFinaModal from "@/components/finanzas/GestionarPagosFinAnaCosFinaModal";
import GestionarCuotasFinAnaCosFinaModal from "@/components/finanzas/GestionarCuotasFinAnaCosFinaModal";
import GestionarMetodosFinAnaCosFinaModal from "@/components/finanzas/GestionarMetodosFinAnaCosFinaModal";
import CalculoCxTotalFinAnaCosFinaModal from "@/components/finanzas/CalculoCxTotalFinAnaCosFinaModal";
import FilterBar, {
  FILTER_INLINE_ACTION_SLOT_CLASS,
  FILTER_SELECT_WRAPPER_CLASS,
  FiltroIndividualContainer,
  FilaFiltrosDesplegables,
  FilterRowSelection,
  LimpiarFiltrosButton,
} from "@/components/FilterBar";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { filtrarPagosCostosFinancieros, type FinAnaCosFinaPagoItem } from "@/lib/finAnaCosFinaPagos";
import type { FinAnaCosFinaTerminalMarcaItem } from "@/lib/finAnaCosFinaTerminalesMarcas";
import type { CobrosCuotaItem } from "@/lib/cobrosCuotas";
import {
  BTN_H10_PX4_GAP_2_CLASS,
  FILTROS_CONTENEDOR_TIENDA_CARD_CLASS,
  FLEX_WRAP_ITEMS_CENTER_JUSTIFY_END_GAP_2_CLASS,
  MIN_W_0_FLEX_1_CLASS,
  SHRINK_0_GAP_2_CLASS,
} from "@/lib/ui-classes";

interface Props {
  filas: FinAnaCosFinaFila[];
  marcas: FinAnaCosFinaTerminalMarcaItem[];
  pagos: FinAnaCosFinaPagoItem[];
  cuotas: CobrosCuotaItem[];
  esEditor: boolean;
}

function etiquetaFiltroMayusculas(texto: string): string {
  return texto.toLocaleUpperCase("es");
}

export default function FinAnaCosFinaPageClient({
  filas,
  marcas,
  pagos,
  cuotas,
  esEditor,
}: Props) {
  const router = useRouter();
  const pagosHabilitadosIds = useMemo(
    () => new Set(pagos.filter((pago) => pago.habilitada).map((pago) => pago.id)),
    [pagos]
  );
  const pagosCostos = useMemo(
    () => filtrarPagosCostosFinancieros(pagos).filter((pago) => pago.habilitada),
    [pagos]
  );
  const [filasOverrides, setFilasOverrides] = useState<Record<string, FinAnaCosFinaFila>>({});
  const [filtroPago, setFiltroPago] = useState("");
  const [filtroTerminalId, setFiltroTerminalId] = useState("");
  const [filtroCuotaId, setFiltroCuotaId] = useState("");
  const [filtroMetodo, setFiltroMetodo] = useState("");
  const [openGestionarMarcas, setOpenGestionarMarcas] = useState(false);
  const [openGestionarPagos, setOpenGestionarPagos] = useState(false);
  const [openGestionarCuotas, setOpenGestionarCuotas] = useState(false);
  const [openGestionarMetodos, setOpenGestionarMetodos] = useState(false);
  const [openCalculoCxTotal, setOpenCalculoCxTotal] = useState(false);

  const filasState = useMemo(
    () =>
      filas
        .filter((fila) => pagosHabilitadosIds.has(fila.pagoId))
        .map((fila) => filasOverrides[fila.id] ?? fila),
    [filas, filasOverrides, pagosHabilitadosIds]
  );

  const metodosFiltro = useMemo(() => {
    const nombres = new Set<string>();
    for (const fila of filasState) {
      for (const nombre of fila.metodoNombres) {
        const limpio = nombre.trim();
        if (limpio) nombres.add(limpio);
      }
    }
    return [...nombres].sort((a, b) => a.localeCompare(b, "es"));
  }, [filasState]);

  const filasFiltradas = useMemo(
    () =>
      filasState.filter((fila) => {
        if (filtroPago && fila.pagoId !== filtroPago) return false;
        if (filtroTerminalId && fila.terminalId !== filtroTerminalId) return false;
        if (filtroCuotaId && fila.cuotaId !== filtroCuotaId) return false;
        if (filtroMetodo && !fila.metodoNombres.some((nombre) => nombre.trim() === filtroMetodo)) {
          return false;
        }
        return true;
      }),
    [filasState, filtroPago, filtroTerminalId, filtroCuotaId, filtroMetodo]
  );

  function limpiarFiltros() {
    setFiltroPago("");
    setFiltroTerminalId("");
    setFiltroCuotaId("");
    setFiltroMetodo("");
  }

  function handleFilaActualizada(fila: FinAnaCosFinaFila) {
    setFilasOverrides((prev) => ({ ...prev, [fila.id]: fila }));
  }

  function handleCatalogoMarcasChanged() {
    setFilasOverrides({});
    router.refresh();
  }

  function handleCatalogoPagosChanged() {
    setFilasOverrides({});
    router.refresh();
  }

  function handleCatalogoCuotasChanged() {
    setFilasOverrides({});
    router.refresh();
  }

  return (
    <>
      <ClassicFilteredTableLayout
        title="Administrador"
        subtitle="Cobros & Cx Financiero"
        actions={
          <div className={FLEX_WRAP_ITEMS_CENTER_JUSTIFY_END_GAP_2_CLASS}>
            <Button
              type="button"
              onClick={() => setOpenCalculoCxTotal(true)}
              className={BTN_H10_PX4_GAP_2_CLASS}
            >
              <Calculator className="size-4 shrink-0" aria-hidden />
              Cálculo Cx. Total
            </Button>
            <Button
              type="button"
              onClick={() => setOpenGestionarPagos(true)}
              className={BTN_H10_PX4_GAP_2_CLASS}
            >
              <Settings2 className="size-4 shrink-0" aria-hidden />
              Gestionar Formas De Pago
            </Button>
            <Button
              type="button"
              onClick={() => setOpenGestionarMarcas(true)}
              className={BTN_H10_PX4_GAP_2_CLASS}
            >
              <Settings2 className="size-4 shrink-0" aria-hidden />
              Gestionar Entidades
            </Button>
            <Button
              type="button"
              onClick={() => setOpenGestionarCuotas(true)}
              className={BTN_H10_PX4_GAP_2_CLASS}
            >
              <Settings2 className="size-4 shrink-0" aria-hidden />
              Gestionar Cuotas
            </Button>
            <Button
              type="button"
              onClick={() => setOpenGestionarMetodos(true)}
              className={BTN_H10_PX4_GAP_2_CLASS}
            >
              <Settings2 className="size-4 shrink-0" aria-hidden />
              Gestionar Métodos
            </Button>
          </div>
        }
        filters={
          <FilterBar className={FILTROS_CONTENEDOR_TIENDA_CARD_CLASS}>
            <FilterRowSelection className="flex-nowrap">
              <div className={MIN_W_0_FLEX_1_CLASS}>
                <FilaFiltrosDesplegables columnas={4}>
                <FiltroIndividualContainer
                  className={FILTER_SELECT_WRAPPER_CLASS}
                  activo={Boolean(filtroPago)}
                  onLimpiar={() => setFiltroPago("")}
                >
                  <Select value={filtroPago ?? ""} onValueChange={(value) => setFiltroPago(value)}>
                    <SelectTrigger className="input-filtro-unificado" aria-label="Forma de pago">
                      <SelectValue placeholder="FORMA PAGO" />
                    </SelectTrigger>
                    <SelectContent
                      position="popper"
                      side="bottom"
                      align="start"
                      className="select-content-filtro"
                    >
                      {pagosCostos.map((pago) => (
                        <SelectItem key={pago.id} value={pago.id}>
                          {etiquetaFiltroMayusculas(pago.nombre)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FiltroIndividualContainer>
                <FiltroIndividualContainer
                  className={FILTER_SELECT_WRAPPER_CLASS}
                  activo={Boolean(filtroTerminalId)}
                  onLimpiar={() => setFiltroTerminalId("")}
                >
                  <Select
                    value={filtroTerminalId ?? ""}
                    onValueChange={(value) => setFiltroTerminalId(value)}
                  >
                    <SelectTrigger className="input-filtro-unificado" aria-label="Entidad">
                      <SelectValue placeholder="ENTIDAD" />
                    </SelectTrigger>
                    <SelectContent
                      position="popper"
                      side="bottom"
                      align="start"
                      className="select-content-filtro"
                    >
                      {marcas.map((marca) => (
                        <SelectItem key={marca.id} value={marca.id}>
                          {etiquetaFiltroMayusculas(marca.nombre)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FiltroIndividualContainer>
                <FiltroIndividualContainer
                  className={FILTER_SELECT_WRAPPER_CLASS}
                  activo={Boolean(filtroCuotaId)}
                  onLimpiar={() => setFiltroCuotaId("")}
                >
                  <Select
                    value={filtroCuotaId ?? ""}
                    onValueChange={(value) => setFiltroCuotaId(value)}
                  >
                    <SelectTrigger className="input-filtro-unificado" aria-label="Cuotas">
                      <SelectValue placeholder="CUOTAS" />
                    </SelectTrigger>
                    <SelectContent
                      position="popper"
                      side="bottom"
                      align="start"
                      className="select-content-filtro"
                    >
                      {cuotas.map((cuota) => (
                        <SelectItem key={cuota.id} value={cuota.id}>
                          {etiquetaFiltroMayusculas(cuota.cuotas)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FiltroIndividualContainer>
                <FiltroIndividualContainer
                  className={FILTER_SELECT_WRAPPER_CLASS}
                  activo={Boolean(filtroMetodo)}
                  onLimpiar={() => setFiltroMetodo("")}
                >
                  <Select
                    value={filtroMetodo ?? ""}
                    onValueChange={(value) => setFiltroMetodo(value)}
                  >
                    <SelectTrigger className="input-filtro-unificado" aria-label="Método">
                      <SelectValue placeholder="MÉTODO" />
                    </SelectTrigger>
                    <SelectContent
                      position="popper"
                      side="bottom"
                      align="start"
                      className="select-content-filtro"
                    >
                      {metodosFiltro.map((nombre) => (
                        <SelectItem key={nombre} value={nombre}>
                          {etiquetaFiltroMayusculas(nombre)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FiltroIndividualContainer>
                </FilaFiltrosDesplegables>
              </div>
              <div className={cn(FILTER_INLINE_ACTION_SLOT_CLASS, SHRINK_0_GAP_2_CLASS)}>
                <LimpiarFiltrosButton onClick={limpiarFiltros} />
              </div>
            </FilterRowSelection>
          </FilterBar>
        }
        filtersAriaLabel="Filtros de costos financieros"
      >
        <TablaFinAnaCosFina
          filas={filasFiltradas}
          esEditor={esEditor}
          onFilaActualizada={handleFilaActualizada}
        />
      </ClassicFilteredTableLayout>

      <GestionarPagosFinAnaCosFinaModal
        open={openGestionarPagos}
        onOpenChange={setOpenGestionarPagos}
        pagosIniciales={pagos}
        entidadesIniciales={marcas}
        esEditor={esEditor}
        onCatalogoChanged={handleCatalogoPagosChanged}
      />

      <GestionarMarcasFinAnaCosFinaModal
        open={openGestionarMarcas}
        onOpenChange={setOpenGestionarMarcas}
        marcasIniciales={marcas}
        esEditor={esEditor}
        onCatalogoChanged={handleCatalogoMarcasChanged}
      />

      <GestionarCuotasFinAnaCosFinaModal
        open={openGestionarCuotas}
        onOpenChange={setOpenGestionarCuotas}
        cuotasIniciales={cuotas}
        esEditor={esEditor}
        onCatalogoChanged={handleCatalogoCuotasChanged}
      />

      <CalculoCxTotalFinAnaCosFinaModal open={openCalculoCxTotal} onOpenChange={setOpenCalculoCxTotal} />
      <GestionarMetodosFinAnaCosFinaModal
        open={openGestionarMetodos}
        onOpenChange={setOpenGestionarMetodos}
        esEditor={esEditor}
        onCatalogoChanged={handleCatalogoMarcasChanged}
      />

    </>
  );
}
