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
import { etiquetaMesEstPorProd } from "@/lib/estPorProdPeriodo";
import { dateToIsoYmdArgentina, formatIsoYmdDdMmYyyyArgentina } from "@/lib/fechaArgentina";
import {
  TABLE_ROW_ACTION_ICON_CLASS,
  TABLE_ROW_CELL_ICON_ACTIONS_FLEX_CLASS,
  TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS,
} from "@/lib/ui-classes";
import { cn } from "@/lib/utils";
import type {
  BalanceIibbData,
  FilaBalanceIibb,
  FilaSaldoMensualBalIibb,
} from "@/services/balIibb.service";

const BASE_PATH = APP_ROUTES.finanzas.balance.balanceIibb;

const FILTRO_VACIO = "todos";

const MESES_FILTRO = Array.from({ length: 12 }, (_, i) => {
  const mes = i + 1;
  return { value: String(mes), label: etiquetaMesEstPorProd(mes).toLocaleUpperCase("es-AR") };
});

const TD_NUM = "celda-datos celda-numero tabular-nums text-right";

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

function claseImporte(n: number) {
  return cn(TD_NUM, n < 0 && "text-destructive");
}

function etiquetaTotal(mes: number | null, anio: number | null): string {
  if (mes != null && anio != null) return "TOTAL DEL MES";
  if (anio != null) return "TOTAL DEL AÑO";
  return "TOTAL";
}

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
  const etiquetaPie = etiquetaTotal(filtros.mes, filtros.anio);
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
            className="w-full justify-start"
            onClick={() => setVista((actual) => (actual === "saldos" ? "detalle" : "saldos"))}
          />
          <ToolbarActionButton
            label="Ajustar Saldo"
            icon={<Scale />}
            className="w-full justify-start"
            disabled={!esEditor}
            title={esEditor ? undefined : "Solo un editor puede ajustar el saldo."}
            onClick={() => setAjusteAbierto(true)}
          />
          <ToolbarActionButton
            label="Pago IIBB"
            icon={<Banknote />}
            className="w-full justify-start"
            disabled={!esEditor}
            title={esEditor ? undefined : "Solo un editor puede pagar IIBB."}
            onClick={() => setPagoAbierto(true)}
          />
        </>
      }
      filters={
        <FilterBar className="filtros-contenedor-tienda bg-card">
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
                    className="select-content-filtro max-h-60"
                  >
                    <SelectItem value={FILTRO_VACIO}>MES</SelectItem>
                    {MESES_FILTRO.map((mes) => (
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
                    className="select-content-filtro max-h-60"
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
              <div className={cn(FILTER_INLINE_ACTION_SLOT_CLASS, "col-span-2 gap-2")}>
                <LimpiarFiltrosButton onClick={() => irAFiltros(null, null)} />
              </div>
            </FilaFiltrosDesplegables>
          </FilterRowSelection>
        </FilterBar>
      }
    >
      {vista === "saldos" ? (
        <div className="contenedor-tabla-gestion contenedor-tabla-gestion--pie-fijo flex min-h-0 flex-1 flex-col overflow-hidden">
          <div className="contenedor-tabla-gestion--pie-fijo-scroll">
          <Table variant="compact" className="tabla-gestion-compacta w-full">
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
                    <TableCell className="celda-datos font-medium">{fila.etiqueta}</TableCell>
                    <TableCell className={claseImporte(fila.debito)}>{fmtCx(fila.debito)}</TableCell>
                    <TableCell className={claseImporte(fila.saldo)}>{fmtCx(fila.saldo)}</TableCell>
                    <TableCell className={claseImporte(fila.saldoAcumulado)}>
                      {fmtCx(fila.saldoAcumulado)}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
          </div>
          <div className="contenedor-tabla-gestion--pie-fijo-pie">
            <Table variant="compact" className="tabla-gestion-compacta w-full">
              <ColgroupSaldosIibb />
              <TableFooter>
                <TableRow className="hover:bg-transparent">
                  <TableCell className="celda-datos font-bold uppercase">{etiquetaPie}</TableCell>
                  <TableCell className={cn(claseImporte(totalesSaldos.debito), "font-bold")}>
                    {fmtCx(totalesSaldos.debito)}
                  </TableCell>
                  <TableCell className={cn(claseImporte(totalesSaldos.saldo), "font-bold")}>
                    {fmtCx(totalesSaldos.saldo)}
                  </TableCell>
                  <TableCell className={cn(claseImporte(acumuladoVisible), "font-bold")}>
                    {fmtCx(acumuladoVisible)}
                  </TableCell>
                </TableRow>
              </TableFooter>
            </Table>
          </div>
        </div>
      ) : (
      <div className="contenedor-tabla-gestion contenedor-tabla-gestion--pie-fijo flex min-h-0 flex-1 flex-col overflow-hidden">
        <div className="contenedor-tabla-gestion--pie-fijo-scroll">
        <Table variant="compact" className="tabla-gestion-compacta w-full">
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
                  <TableCell className="celda-datos text-center tabular-nums">
                    {formatIsoYmdDdMmYyyyArgentina(f.fechaIso)}
                  </TableCell>
                  <TableCell className="celda-datos text-left">{f.movimiento}</TableCell>
                  <TableCell className="celda-datos text-left">{f.descripcion}</TableCell>
                  <TableCell className={claseImporte(f.debito)}>{fmtCx(f.debito)}</TableCell>
                  <TableCell className={claseImporte(f.saldo)}>{fmtCx(f.saldo)}</TableCell>
                  {f.esAjuste && esEditor ? (
                    <TableCell className="celda-datos p-0">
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
          <Table variant="compact" className="tabla-gestion-compacta w-full">
            <ColgroupBalanceIibb />
            <TableFooter>
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={3} className="celda-datos font-bold uppercase">
                  {etiquetaPie}
                </TableCell>
                <TableCell className={cn(claseImporte(data.totalDebito), "font-bold")}>
                  {fmtCx(data.totalDebito)}
                </TableCell>
                <TableCell className={cn(claseImporte(data.saldoFinal), "font-bold")}>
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
            <div className="flex flex-col gap-3">
              <p className="text-sm text-foreground">
                ¿Querés borrar este ajuste de saldo? Esta acción no se puede deshacer.
              </p>
              <div className="flex flex-col gap-1">
                <ModalMicroLabel>FECHA</ModalMicroLabel>
                <p className="text-sm text-foreground">
                  {formatIsoYmdDdMmYyyyArgentina(ajusteParaEliminar.fechaIso)}
                </p>
              </div>
              <div className="flex flex-col gap-1">
                <ModalMicroLabel>DÉBITO</ModalMicroLabel>
                <p className="text-sm tabular-nums text-foreground">{fmtCx(ajusteParaEliminar.debito)}</p>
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
          etiquetaSaldo="SALDO IIBB"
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
