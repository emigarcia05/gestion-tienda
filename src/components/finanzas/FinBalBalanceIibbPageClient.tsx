"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Banknote, List, Scale, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  ajustarSaldoBalIibbAction,
  eliminarAjusteBalIibbAction,
  registrarPagoIibbArcaAction,
} from "@/actions/balIibb";
import FilterBar, {
  FILTER_INLINE_ACTION_SLOT_CLASS,
  FILTER_SELECT_WRAPPER_CLASS,
  FiltroIndividualContainer,
  FilaFiltrosDesplegables,
  FilterRowSelection,
  LimpiarFiltrosButton,
  SELECT_TRIGGER_FILTER_CLASS,
} from "@/components/FilterBar";
import ClassicFilteredTableLayout from "@/components/shared/ClassicFilteredTableLayout";
import FacturaComprobanteDetalleModal from "@/components/facturacion/FacturaComprobanteDetalleModal";
import AjustarSaldoBalIvaModal from "@/components/finanzas/AjustarSaldoBalIvaModal";
import CeldaVerComprobante from "@/components/finanzas/CeldaVerComprobante";
import PagoIvaBalIvaModal from "@/components/finanzas/PagoIvaBalIvaModal";
import ToolbarActionButton from "@/components/shared/ToolbarActionButton";
import AppModal from "@/components/shared/AppModal";
import ModalMicroLabel from "@/components/shared/ModalMicroLabel";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
  EmptyTableRow,
} from "@/components/ui/table";
import { APP_ROUTES } from "@/lib/appRoutes";
import { fmtCx, hrefCxMercVend } from "@/lib/balCxMercVend";
import { claseImporteLibro, etiquetaTotalPeriodoLibro } from "@/lib/balLibroPresentacion";
import { MESES_FILTRO_EST_POR_PROD } from "@/lib/estPorProdPeriodo";
import { dateToIsoYmdArgentina, formatIsoYmdDdMmYyyyArgentina } from "@/lib/fechaArgentina";
import {
  TABLE_ROW_ACTION_ICON_CLASS,
  TABLE_ROW_CELL_ICON_ACTIONS_FLEX_CLASS,
  TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS,
  BTN_W_FULL_JUSTIFY_START_CLASS,
  CELDA_CENTRO_TABULAR_CLASS,
  CELDA_FONT_BOLD_UPPER_CLASS,
  CELDA_FONT_MEDIUM_CLASS,
  CELDA_P0_CLASS,
  CELDA_TEXT_LEFT_CLASS,
  COL_SPAN_2_GAP_2_CLASS,
  CONTENEDOR_TABLA_PIE_FIJO_OVERFLOW_CLASS,
  FILTROS_CONTENEDOR_TIENDA_CARD_CLASS,
  FLEX_COL_GAP_1_CLASS,
  FLEX_COL_GAP_3_CLASS,
  SELECT_CONTENT_FILTRO_MAX_H_60_CLASS,
  TABLA_GESTION_W_FULL_CLASS,
  TEXT_SM_FOREGROUND_CLASS,
  TEXT_SM_TABULAR_FOREGROUND_CLASS,
} from "@/lib/ui-classes";
import { cn } from "@/lib/utils";
import type {
  BalanceIibbData,
  FilaBalanceIibb,
  FilaSaldoMensualBalIibb,
} from "@/services/balIibb.service";

const BASE_PATH = APP_ROUTES.finanzas.balance.balanceIibb;

const FILTRO_VACIO = "todos";

function ColgroupBalanceIibb() {
  return (
    <colgroup>
      <col className="w-[10%]" />
      <col className="w-[13%]" />
      <col />
      <col className="w-[14%]" />
      <col className="w-[14%]" />
      <col className="w-[8%]" />
    </colgroup>
  );
}

interface Props {
  data: BalanceIibbData;
  saldosMensuales: FilaSaldoMensualBalIibb[];
  esEditor: boolean;
}

type VistaBalanceIibb = "saldos" | "detalle";


function ColgroupSaldosIibb() {
  return (
    <colgroup>
      <col className="w-[28%]" />
      <col className="w-[24%]" />
      <col className="w-[24%]" />
      <col className="w-[24%]" />
    </colgroup>
  );
}

export default function FinBalBalanceIibbPageClient({
  data,
  saldosMensuales,
  esEditor,
}: Props) {
  const router = useRouter();
  const { filas, filtros } = data;
  const saldosVisibles = saldosMensuales.filter((fila) => {
    const anioFila = Number(fila.periodo.slice(0, 4));
    const mesFila = Number(fila.periodo.slice(5, 7));
    if (filtros.anio != null && anioFila !== filtros.anio) return false;
    if (filtros.mes != null && mesFila !== filtros.mes) return false;
    return true;
  });
  const totalesSaldos = saldosVisibles.reduce(
    (acc, fila) => {
      acc.debito += fila.debito;
      acc.saldo += fila.saldo;
      return acc;
    },
    { debito: 0, saldo: 0 }
  );
  const acumuladoVisible = saldosVisibles[0]?.saldoAcumulado ?? 0;
  const etiquetaPie = etiquetaTotalPeriodoLibro(filtros.mes, filtros.anio);
  const [vista, setVista] = useState<VistaBalanceIibb>("saldos");
  const [comprobanteVtaIdVer, setComprobanteVtaIdVer] = useState<string | null>(null);
  const [ajusteParaEliminar, setAjusteParaEliminar] = useState<FilaBalanceIibb | null>(null);
  const [eliminando, setEliminando] = useState(false);
  const [ajusteAbierto, setAjusteAbierto] = useState(false);
  const [pagoAbierto, setPagoAbierto] = useState(false);
  const hoyIso = dateToIsoYmdArgentina(new Date());
  const mesHoy = Number(hoyIso.slice(5, 7));
  const anioHoy = Number(hoyIso.slice(0, 4));

  function irAFiltros(mes: number | null, anio: number | null) {
    router.push(
      hrefCxMercVend(BASE_PATH, {
        mes: mes == null ? "" : String(mes),
        anio: anio == null ? "" : String(anio),
      })
    );
  }

  async function handleConfirmarBorrado() {
    if (!ajusteParaEliminar) return;
    setEliminando(true);
    try {
      const res = await eliminarAjusteBalIibbAction({ id: ajusteParaEliminar.id });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success("Ajuste borrado.");
      setAjusteParaEliminar(null);
      router.refresh();
    } finally {
      setEliminando(false);
    }
  }

  return (
    <ClassicFilteredTableLayout
      title="FIN & CONT."
      subtitle="Balance IIBB"
      contentWidth="full"
      actions={
        <>
          <ToolbarActionButton
            label={vista === "saldos" ? "Ver Detalle Mensual" : "Ver Saldo Mensuales"}
            icon={<List />}
            className={BTN_W_FULL_JUSTIFY_START_CLASS}
            onClick={() => setVista((actual) => (actual === "saldos" ? "detalle" : "saldos"))}
          />
          <ToolbarActionButton
            label="Ajustar Saldo"
            icon={<Scale />}
            className={BTN_W_FULL_JUSTIFY_START_CLASS}
            disabled={!esEditor}
            title={esEditor ? undefined : "Solo un editor puede ajustar el saldo."}
            onClick={() => setAjusteAbierto(true)}
          />
          <ToolbarActionButton
            label="Pago IIBB"
            icon={<Banknote />}
            className={BTN_W_FULL_JUSTIFY_START_CLASS}
            disabled={!esEditor}
            title={esEditor ? undefined : "Solo un editor puede pagar IIBB."}
            onClick={() => setPagoAbierto(true)}
          />
        </>
      }
      filters={
        <FilterBar className={FILTROS_CONTENEDOR_TIENDA_CARD_CLASS}>
          <FilterRowSelection>
            <FilaFiltrosDesplegables columnas={5}>
              <FiltroIndividualContainer
                className={FILTER_SELECT_WRAPPER_CLASS}
                activo={filtros.mes != null}
                onLimpiar={() => irAFiltros(null, filtros.anio)}
              >
                <Select
                  value={filtros.mes == null ? FILTRO_VACIO : String(filtros.mes)}
                  onValueChange={(value) =>
                    irAFiltros(value === FILTRO_VACIO ? null : Number(value), filtros.anio)
                  }
                >
                  <SelectTrigger
                    id="filtro-balance-iibb-mes"
                    className={SELECT_TRIGGER_FILTER_CLASS}
                    aria-label="Mes"
                  >
                    <SelectValue placeholder="MES" />
                  </SelectTrigger>
                  <SelectContent
                    position="popper"
                    side="bottom"
                    align="start"
                    className={SELECT_CONTENT_FILTRO_MAX_H_60_CLASS}
                  >
                    <SelectItem value={FILTRO_VACIO}>MES</SelectItem>
                    {MESES_FILTRO_EST_POR_PROD.map((mes) => (
                      <SelectItem key={mes.value} value={mes.value}>
                        {mes.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FiltroIndividualContainer>
              <FiltroIndividualContainer
                className={FILTER_SELECT_WRAPPER_CLASS}
                activo={filtros.anio != null}
                onLimpiar={() => irAFiltros(filtros.mes, null)}
              >
                <Select
                  value={filtros.anio == null ? FILTRO_VACIO : String(filtros.anio)}
                  onValueChange={(value) =>
                    irAFiltros(filtros.mes, value === FILTRO_VACIO ? null : Number(value))
                  }
                >
                  <SelectTrigger
                    id="filtro-balance-iibb-anio"
                    className={SELECT_TRIGGER_FILTER_CLASS}
                    aria-label="Año"
                  >
                    <SelectValue placeholder="AÑO" />
                  </SelectTrigger>
                  <SelectContent
                    position="popper"
                    side="bottom"
                    align="start"
                    className={SELECT_CONTENT_FILTRO_MAX_H_60_CLASS}
                  >
                    <SelectItem value={FILTRO_VACIO}>AÑO</SelectItem>
                    {data.anios.map((anio) => (
                      <SelectItem key={anio} value={String(anio)}>
                        {anio}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FiltroIndividualContainer>
              <div className={cn(FILTER_INLINE_ACTION_SLOT_CLASS, COL_SPAN_2_GAP_2_CLASS)}>
                <LimpiarFiltrosButton onClick={() => irAFiltros(null, null)} />
              </div>
            </FilaFiltrosDesplegables>
          </FilterRowSelection>
        </FilterBar>
      }
    >
      {vista === "saldos" ? (
        <div className={CONTENEDOR_TABLA_PIE_FIJO_OVERFLOW_CLASS}>
          <div className="contenedor-tabla-gestion--pie-fijo-scroll">
          <Table variant="compact" className={TABLA_GESTION_W_FULL_CLASS}>
            <ColgroupSaldosIibb />
            <TableHeader>
              <TableRow>
                <TableHead>MES - AÑO</TableHead>
                <TableHead className="text-right">DÉBITO</TableHead>
                <TableHead className="text-right">SALDO</TableHead>
                <TableHead className="text-right">SALDO ACUMULADO</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {saldosVisibles.length === 0 ? (
                <EmptyTableRow colSpan={4} message="No hay meses de IIBB registrados." />
              ) : (
                saldosVisibles.map((fila) => (
                  <TableRow key={fila.periodo}>
                    <TableCell className={CELDA_FONT_MEDIUM_CLASS}>{fila.etiqueta}</TableCell>
                    <TableCell className={claseImporteLibro(fila.debito)}>{fmtCx(fila.debito)}</TableCell>
                    <TableCell className={claseImporteLibro(fila.saldo)}>{fmtCx(fila.saldo)}</TableCell>
                    <TableCell className={claseImporteLibro(fila.saldoAcumulado)}>
                      {fmtCx(fila.saldoAcumulado)}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
          </div>
          <div className="contenedor-tabla-gestion--pie-fijo-pie">
            <Table variant="compact" className={TABLA_GESTION_W_FULL_CLASS}>
              <ColgroupSaldosIibb />
              <TableFooter>
                <TableRow className="hover:bg-transparent">
                  <TableCell className={CELDA_FONT_BOLD_UPPER_CLASS}>{etiquetaPie}</TableCell>
                  <TableCell className={cn(claseImporteLibro(totalesSaldos.debito), "font-bold")}>
                    {fmtCx(totalesSaldos.debito)}
                  </TableCell>
                  <TableCell className={cn(claseImporteLibro(totalesSaldos.saldo), "font-bold")}>
                    {fmtCx(totalesSaldos.saldo)}
                  </TableCell>
                  <TableCell className={cn(claseImporteLibro(acumuladoVisible), "font-bold")}>
                    {fmtCx(acumuladoVisible)}
                  </TableCell>
                </TableRow>
              </TableFooter>
            </Table>
          </div>
        </div>
      ) : (
      <div className={CONTENEDOR_TABLA_PIE_FIJO_OVERFLOW_CLASS}>
        <div className="contenedor-tabla-gestion--pie-fijo-scroll">
        <Table variant="compact" className={TABLA_GESTION_W_FULL_CLASS}>
          <ColgroupBalanceIibb />
          <TableHeader>
            <TableRow>
              <TableHead className="text-center">FECHA</TableHead>
              <TableHead>MOVIMIENTO</TableHead>
              <TableHead>DESCRIPCIÓN</TableHead>
              <TableHead className="text-right">DÉBITO</TableHead>
              <TableHead className="text-right">SALDO</TableHead>
              <TableHead className="text-center">ACCIONES</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filas.length === 0 ? (
              <EmptyTableRow colSpan={6} message="No hay movimientos de IIBB." />
            ) : (
              filas.map((f) => (
                <TableRow key={f.id}>
                  <TableCell className={CELDA_CENTRO_TABULAR_CLASS}>
                    {formatIsoYmdDdMmYyyyArgentina(f.fechaIso)}
                  </TableCell>
                  <TableCell className={CELDA_TEXT_LEFT_CLASS}>{f.movimiento}</TableCell>
                  <TableCell className={CELDA_TEXT_LEFT_CLASS}>{f.descripcion}</TableCell>
                  <TableCell className={claseImporteLibro(f.debito)}>{fmtCx(f.debito)}</TableCell>
                  <TableCell className={claseImporteLibro(f.saldo)}>{fmtCx(f.saldo)}</TableCell>
                  {f.esAjuste && esEditor ? (
                    <TableCell className={CELDA_P0_CLASS}>
                      <div className={TABLE_ROW_CELL_ICON_ACTIONS_FLEX_CLASS}>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className={TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS}
                          aria-label="Borrar ajuste"
                          title="Borrar ajuste"
                          onClick={() => setAjusteParaEliminar(f)}
                        >
                          <Trash2 className={TABLE_ROW_ACTION_ICON_CLASS} aria-hidden />
                        </Button>
                      </div>
                    </TableCell>
                  ) : (
                    <CeldaVerComprobante
                      onVer={
                        f.comprobanteVtaId ? () => setComprobanteVtaIdVer(f.comprobanteVtaId) : undefined
                      }
                    />
                  )}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
        </div>
        <div className="contenedor-tabla-gestion--pie-fijo-pie">
          <Table variant="compact" className={TABLA_GESTION_W_FULL_CLASS}>
            <ColgroupBalanceIibb />
            <TableFooter>
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={3} className={CELDA_FONT_BOLD_UPPER_CLASS}>
                  {etiquetaPie}
                </TableCell>
                <TableCell className={cn(claseImporteLibro(data.totalDebito), "font-bold")}>
                  {fmtCx(data.totalDebito)}
                </TableCell>
                <TableCell className={cn(claseImporteLibro(data.saldoFinal), "font-bold")}>
                  {fmtCx(data.saldoFinal)}
                </TableCell>
                <TableCell className="celda-datos" aria-hidden />
              </TableRow>
            </TableFooter>
          </Table>
        </div>
      </div>
      )}
      <FacturaComprobanteDetalleModal
        open={comprobanteVtaIdVer !== null}
        onOpenChange={(open) => {
          if (!open) setComprobanteVtaIdVer(null);
        }}
        comprobanteId={comprobanteVtaIdVer}
      />
      <Dialog
        open={ajusteParaEliminar != null}
        onOpenChange={(open) => (!open && !eliminando ? setAjusteParaEliminar(null) : null)}
      >
        {ajusteParaEliminar ? (
          <AppModal
            title="CONFIRMAR BORRADO"
            size="sm"
            actions={
              <>
                <Button
                  type="button"
                  variant="outline"
                  disabled={eliminando}
                  onClick={() => setAjusteParaEliminar(null)}
                >
                  Cancelar
                </Button>
                <Button type="button" disabled={eliminando} onClick={() => void handleConfirmarBorrado()}>
                  {eliminando ? "Borrando..." : "Borrar"}
                </Button>
              </>
            }
          >
            <div className={FLEX_COL_GAP_3_CLASS}>
              <p className={TEXT_SM_FOREGROUND_CLASS}>
                ¿Querés borrar este ajuste de saldo? Esta acción no se puede deshacer.
              </p>
              <div className={FLEX_COL_GAP_1_CLASS}>
                <ModalMicroLabel>FECHA</ModalMicroLabel>
                <p className={TEXT_SM_FOREGROUND_CLASS}>
                  {formatIsoYmdDdMmYyyyArgentina(ajusteParaEliminar.fechaIso)}
                </p>
              </div>
              <div className={FLEX_COL_GAP_1_CLASS}>
                <ModalMicroLabel>DÉBITO</ModalMicroLabel>
                <p className={TEXT_SM_TABULAR_FOREGROUND_CLASS}>{fmtCx(ajusteParaEliminar.debito)}</p>
              </div>
            </div>
          </AppModal>
        ) : null}
      </Dialog>
      {ajusteAbierto ? (
        <AjustarSaldoBalIvaModal
          open
          anios={data.anios}
          mesInicial={filtros.mes ?? mesHoy}
          anioInicial={filtros.anio ?? anioHoy}
          saldos={saldosMensuales}
          soloDebito
          guardar={ajustarSaldoBalIibbAction}
          onOpenChange={setAjusteAbierto}
          onGuardado={() => router.refresh()}
        />
      ) : null}
      {pagoAbierto ? (
        <PagoIvaBalIvaModal
          open
          title="PAGO IIBB"
          mensajeOk="Pago de IIBB registrado."
          guardar={registrarPagoIibbArcaAction}
          onOpenChange={setPagoAbierto}
          onGuardado={() => router.refresh()}
        />
      ) : null}
    </ClassicFilteredTableLayout>
  );
}
