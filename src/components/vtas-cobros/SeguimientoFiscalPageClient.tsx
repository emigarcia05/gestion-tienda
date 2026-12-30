"use client";

import type { ReactNode } from "react";
import { useRouter } from "next/navigation";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  EmptyTableRow,
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { APP_ROUTES } from "@/lib/appRoutes";
import { fmtCx, hrefCxMercVend } from "@/lib/balCxMercVend";
import { accionEquilibrioRelacionIva, relacionIvaPct, type RangoRelacionObjetivoIva } from "@/lib/balIva";
import { cn } from "@/lib/utils";
import FacturaFiscalObligatoriaTabla from "@/components/vtas-cobros/FacturaFiscalObligatoriaTabla";
import PtoVtaFacturaTabla from "@/components/vtas-cobros/PtoVtaFacturaTabla";
import type { SumasBalIva } from "@/services/balIva.service";
import type { FacturaFiscalObligatoriaFila } from "@/services/facturaFiscalObligatoria.service";
import type { PtoVtaFacturaFila } from "@/services/ptoVtaFactura.service";
import type { SeguimientoFiscalData } from "@/services/seguimientoFiscal.service";
import {
  BLOCK_FONT_SEMIBOLD_TABULAR_CLASS,
  BLOCK_TEXT_065_FONT_SEMIBOLD_CLASS,
  CELDA_FONT_BOLD_UPPER_CLASS,
  CELDA_NUMERO_DERECHA_CLASS,
  CELDA_PX2_PY1_LEADING_TIGHT_CLASS,
  CELDA_TEXT_LEFT_FONT_MEDIUM_CLASS,
  COL_SPAN_2_GAP_2_CLASS,
  FILTROS_CONTENEDOR_TIENDA_CARD_CLASS,
  SELECT_CONTENT_FILTRO_MAX_H_60_CLASS,
  TABLA_GESTION_W_FULL_CLASS,
  TITULO_SECCION_CLASS,
} from "@/lib/ui-classes";

const BASE_PATH = APP_ROUTES.administrador.cobrosDesc.seguimientoFiscal;

const ETIQUETA_SIN_TITULAR = "SIN TITULAR";

type Recomendacion = { accion: "FACTURAR" | "COBRAR"; monto: number } | null;

/** COBRO > VTAS. FISCALES → falta facturar; COBRO < VTAS. FISCALES → falta cobrar. */
function recomendacion(cobro: number, ventasFiscales: number): Recomendacion {
  const diferencia = Math.round((cobro - ventasFiscales) * 100) / 100;
  if (diferencia > 0) return { accion: "FACTURAR", monto: diferencia };
  if (diferencia < 0) return { accion: "COBRAR", monto: -diferencia };
  return null;
}

function CeldaAccion({ cobro, ventasFiscales }: { cobro: number; ventasFiscales: number }) {
  const r = recomendacion(cobro, ventasFiscales);
  if (!r) return <TableCell className="celda-datos" />;
  return (
    <TableCell className="celda-datos px-2 py-1 text-center leading-tight">
      <span className={BLOCK_FONT_SEMIBOLD_TABULAR_CLASS}>{fmtCx(r.monto)}</span>
      <span className={BLOCK_TEXT_065_FONT_SEMIBOLD_CLASS}>{r.accion}</span>
    </TableCell>
  );
}

/** Cuadrante de la matriz 2×2: barra con el nombre + contenido. */
function Cuadrante({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className="flex min-h-0 flex-col gap-2" aria-label={titulo}>
      <h2 className={cn(TITULO_SECCION_CLASS, "shrink-0")}>
        {titulo}
      </h2>
      <div className="contenedor-tabla-gestion min-h-0">{children}</div>
    </section>
  );
}

function FilaSaldoIva({
  concepto,
  sumas,
  objetivo,
}: {
  concepto: string;
  sumas: SumasBalIva;
  objetivo: RangoRelacionObjetivoIva | null;
}) {
  const relacion = relacionIvaPct(sumas.debito, sumas.credito);
  const accion = accionEquilibrioRelacionIva(sumas.debito, sumas.credito, objetivo);
  return (
    <TableRow>
      <TableCell className={CELDA_TEXT_LEFT_FONT_MEDIUM_CLASS}>{concepto}</TableCell>
      {accion ? (
        <TableCell className={CELDA_PX2_PY1_LEADING_TIGHT_CLASS}>
          <span className={BLOCK_FONT_SEMIBOLD_TABULAR_CLASS}>{fmtCx(accion.monto)}</span>
          <span className={BLOCK_TEXT_065_FONT_SEMIBOLD_CLASS}>{accion.etiqueta}</span>
        </TableCell>
      ) : (
        <TableCell className="celda-datos" />
      )}
      <TableCell className={cn(CELDA_NUMERO_DERECHA_CLASS, relacion != null && relacion < 0 && "text-destructive")}>
        {relacion == null ? "" : `${relacion}%`}
      </TableCell>
      <TableCell className={cn(CELDA_NUMERO_DERECHA_CLASS, "font-semibold", sumas.saldo < 0 && "text-destructive")}>
        {fmtCx(sumas.saldo)}
      </TableCell>
    </TableRow>
  );
}

interface Props {
  data: SeguimientoFiscalData;
  ptoVtaFactura: PtoVtaFacturaFila[];
  facturaObligatoria: FacturaFiscalObligatoriaFila[];
  esEditor: boolean;
}

export default function SeguimientoFiscalPageClient({
  data,
  ptoVtaFactura,
  facturaObligatoria,
  esEditor,
}: Props) {
  const router = useRouter();
  const { filas, filtros, periodoDefault, balanceIva, relacionObjetivo } = data;

  function irAPeriodo(periodo: string) {
    router.push(hrefCxMercVend(BASE_PATH, periodo === periodoDefault ? {} : { periodo }));
  }

  return (
    <ClassicFilteredTableLayout
      title="Administrador"
      subtitle="Seguimiento Fiscal"
      contentWidth="full"
      filters={
        <FilterBar className={FILTROS_CONTENEDOR_TIENDA_CARD_CLASS}>
          <FilterRowSelection>
            <FilaFiltrosDesplegables columnas={5}>
              <FiltroIndividualContainer
                className={FILTER_SELECT_WRAPPER_CLASS}
                activo={filtros.periodo !== periodoDefault}
                onLimpiar={() => irAPeriodo(periodoDefault)}
              >
                <Select value={filtros.periodo} onValueChange={irAPeriodo}>
                  <SelectTrigger
                    id="filtro-seguimiento-fiscal-fecha"
                    className={SELECT_TRIGGER_FILTER_CLASS}
                    aria-label="Fecha"
                  >
                    <SelectValue placeholder="FECHA" />
                  </SelectTrigger>
                  <SelectContent
                    position="popper"
                    side="bottom"
                    align="start"
                    className={SELECT_CONTENT_FILTRO_MAX_H_60_CLASS}
                  >
                    {data.periodos.map((p) => (
                      <SelectItem key={p.value} value={p.value}>
                        {p.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FiltroIndividualContainer>
              <div className={cn(FILTER_INLINE_ACTION_SLOT_CLASS, COL_SPAN_2_GAP_2_CLASS)}>
                <LimpiarFiltrosButton onClick={() => irAPeriodo(periodoDefault)} />
              </div>
            </FilaFiltrosDesplegables>
          </FilterRowSelection>
        </FilterBar>
      }
    >
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 lg:grid-cols-2 lg:grid-rows-2">
        <Cuadrante titulo="BALANCE COBROS / FACTURAS">
          <Table variant="compact" className={TABLA_GESTION_W_FULL_CLASS}>
            <colgroup>
              <col />
              <col className="w-[18%]" />
              <col className="w-[18%]" />
              <col className="w-[22%]" />
            </colgroup>
            <TableHeader>
              <TableRow>
                <TableHead>TITULAR</TableHead>
                <TableHead className="text-right">COBRO</TableHead>
                <TableHead className="text-right">VTAS. FISCALES</TableHead>
                <TableHead className="text-center">ACCIÓN</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filas.length === 0 ? (
                <EmptyTableRow
                  colSpan={4}
                  message="No hay cobros con seguimiento fiscal ni ventas fiscales en este mes."
                />
              ) : (
                filas.map((fila) => (
                  <TableRow key={fila.titular ?? "__sin_titular__"}>
                    <TableCell
                      className={cn(
                        CELDA_TEXT_LEFT_FONT_MEDIUM_CLASS,
                        fila.titular == null && "text-muted-foreground"
                      )}
                    >
                      {fila.titular ?? ETIQUETA_SIN_TITULAR}
                    </TableCell>
                    <TableCell className={CELDA_NUMERO_DERECHA_CLASS}>{fmtCx(fila.cobro)}</TableCell>
                    <TableCell className={CELDA_NUMERO_DERECHA_CLASS}>{fmtCx(fila.ventasFiscales)}</TableCell>
                    <CeldaAccion cobro={fila.cobro} ventasFiscales={fila.ventasFiscales} />
                  </TableRow>
                ))
              )}
            </TableBody>
            <TableFooter>
              <TableRow className="hover:bg-transparent">
                <TableCell className={CELDA_FONT_BOLD_UPPER_CLASS}>TOTAL DEL MES</TableCell>
                <TableCell className={cn(CELDA_NUMERO_DERECHA_CLASS, "font-bold")}>{fmtCx(data.totalCobro)}</TableCell>
                <TableCell className={cn(CELDA_NUMERO_DERECHA_CLASS, "font-bold")}>
                  {fmtCx(data.totalVentasFiscales)}
                </TableCell>
                <CeldaAccion cobro={data.totalCobro} ventasFiscales={data.totalVentasFiscales} />
              </TableRow>
            </TableFooter>
          </Table>
        </Cuadrante>
        <Cuadrante titulo="BALANCE IVA">
          <Table variant="compact" className={TABLA_GESTION_W_FULL_CLASS}>
            <colgroup>
              <col />
              <col className="w-[34%]" />
              <col className="w-[22%]" />
              <col className="w-[22%]" />
            </colgroup>
            <TableHeader>
              <TableRow>
                <TableHead />
                <TableHead>ACCIÓN</TableHead>
                <TableHead className="text-right">RELACIÓN</TableHead>
                <TableHead className="text-right">SALDO</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <FilaSaldoIva
                concepto="SALDO MES"
                sumas={balanceIva.mensual}
                objetivo={relacionObjetivo}
              />
              <FilaSaldoIva
                concepto="SALDO ANUAL"
                sumas={balanceIva.anual}
                objetivo={relacionObjetivo}
              />
            </TableBody>
          </Table>
        </Cuadrante>
        <Cuadrante titulo="FACTURA FISCAL OBLIGATORIA">
          <FacturaFiscalObligatoriaTabla filasIniciales={facturaObligatoria} esEditor={esEditor} />
        </Cuadrante>
        <Cuadrante titulo="PTOS VTAS SEGÚN TIPO FAC. & SUC.">
          <PtoVtaFacturaTabla filasIniciales={ptoVtaFactura} esEditor={esEditor} />
        </Cuadrante>
      </div>
    </ClassicFilteredTableLayout>
  );
}
