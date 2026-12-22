"use client";

import { useMemo, useRef, useState } from "react";
import { ArrowLeft, Eye } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import VerDescPromoModal from "@/components/desc-promos/VerDescPromoModal";
import AppModal from "@/components/shared/AppModal";
import ModalMicroLabel from "@/components/shared/ModalMicroLabel";
import MontoArInput from "@/components/shared/MontoArInput";
import PorcentajeCentInput from "@/components/shared/PorcentajeCentInput";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  EmptyTableRow,
} from "@/components/ui/table";
import {
  aCandidataFactura,
  claveFormaPagoCuotaDescPromo,
  formasPagoUnicasDescPromo,
  cuotasParaElegirDescPromo,
  esDescPromoEspecial,
  firmaDescCuota,
  etiquetaAlcanceCondicion,
  etiquetaFormaPagoCuotaDescPromo,
  filtrarPromosDescPromoFactura,
  mediosPagoUnicosDescPromo,
  ordenarPromosPorDescFactura,
  snapshotCobroDescPromo,
  textoDescuentosDescPromo,
  textoVencimientoDescPromo,
  type CuotaCatalogoDescPromo,
  type DescPromoFila,
  type DescPromoFormaPagoRef,
} from "@/lib/descPromo";
import { fmtCelda } from "@/lib/format";
import {
  descuentoPctDesdeTotalFac,
  FACTURA_DESCUENTO_MAX_CENTS,
  totalFacDesdeDescuentoPct,
  type FacturaDescuentoEstado,
} from "@/lib/factura";
import { iconoFormaPagoDesdeNombre } from "@/lib/finAnaCosFinaPagos";
import { montoArNormalizedStringToCents } from "@/lib/montoArMask";
import {
  TABLE_ROW_ACTION_ICON_CLASS,
  TABLE_ROW_CELL_ICON_ACTIONS_FLEX_CLASS,
  TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS,
} from "@/lib/ui-classes";
import { cn } from "@/lib/utils";

const INPUT_CONTROL_CLASS = "tabular-nums border-primary w-full min-w-0";
const SELECCION_PERSONALIZADO = "personalizado";
type VistaDescPromo = "descuentos" | "personalizado";
const VISTAS_DESC_PROMO: { id: VistaDescPromo; etiqueta: string }[] = [
  { id: "descuentos", etiqueta: "DESC. POR FORMA PAGO" },
  { id: "personalizado", etiqueta: "PERSONALIZADO" },
];
const VISTA_BTN_CLASS =
  "h-10 min-w-0 flex-1 rounded-none border-0 shadow-none";
const BOTON_FORMA_PAGO_CLASS =
  "h-16 w-[6.5rem] shrink-0 flex-col gap-1 whitespace-normal border border-primary px-2 py-1.5";
function CeldaAccionesPromo({
  etiqueta,
  onVer,
  rowSpan,
  className,
}: {
  etiqueta: string;
  onVer?: () => void;
  rowSpan?: number;
  className?: string;
}) {
  return (
    <TableCell
      rowSpan={rowSpan}
      className={cn(
        "celda-datos celda-datos--accion-relleno-fila p-0",
        className
      )}
    >
      <div className={cn(TABLE_ROW_CELL_ICON_ACTIONS_FLEX_CLASS, "justify-center")}>
        {onVer ? (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className={TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS}
            title="Ver"
            aria-label={`Ver ${etiqueta}`}
            onClick={(e) => {
              e.stopPropagation();
              onVer();
            }}
          >
            <Eye className={TABLE_ROW_ACTION_ICON_CLASS} aria-hidden />
          </Button>
        ) : null}
      </div>
    </TableCell>
  );
}

function clavePromo(promoId: string): string {
  return `promo:${promoId}`;
}

function SelectorFormaPagoDescuento({
  paso,
  pagos,
  cuotas,
  pagoId,
  onElegirForma,
  onElegirCuota,
  onVolver,
}: {
  paso: "forma" | "cuota";
  pagos: readonly { pagoId: string; nombre: string }[];
  cuotas: readonly { cuotaId: string; cuotas: string }[];
  pagoId: string;
  onElegirForma: (pagoId: string) => void;
  onElegirCuota: (cuotaId: string) => void;
  onVolver: () => void;
}) {
  const pago = pagos.find((item) => item.pagoId === pagoId) ?? null;
  const enCuotas = paso === "cuota";
  const etiqueta = enCuotas ? "Cuotas" : "Forma de pago";

  if (pagos.length === 0) {
    return (
      <p className="text-center text-sm text-muted-foreground">
        No hay formas de pago en los descuentos.
      </p>
    );
  }

  return (
    <div className="flex w-full flex-col gap-2">
      <p
        aria-live="polite"
        className={cn(
          "text-center text-sm font-semibold uppercase tracking-wide text-foreground",
          !(enCuotas && pago) && "invisible"
        )}
      >
        {enCuotas && pago ? pago.nombre : "\u00A0"}
      </p>
      <div className="flex w-full items-center gap-2">
        <div
          role="radiogroup"
          aria-label={etiqueta}
          className="flex min-w-0 flex-1 flex-wrap items-center justify-center gap-2"
        >
          {enCuotas
            ? cuotas.map((cuota) => {
                const texto = cuota.cuotas;
                const Icono = iconoFormaPagoDesdeNombre(texto);
                return (
                  <Button
                    key={cuota.cuotaId}
                    type="button"
                    role="radio"
                    aria-checked={false}
                    variant="outline"
                    className={BOTON_FORMA_PAGO_CLASS}
                    onClick={() => onElegirCuota(cuota.cuotaId)}
                  >
                    <Icono className="size-5 shrink-0" aria-hidden />
                    <span className="line-clamp-2 text-center text-[0.65rem] font-semibold uppercase leading-tight tracking-wide">
                      {texto}
                    </span>
                  </Button>
                );
              })
            : pagos.map((item) => {
                const Icono = iconoFormaPagoDesdeNombre(item.nombre);
                const activo = item.pagoId === pagoId;
                return (
                  <Button
                    key={item.pagoId}
                    type="button"
                    role="radio"
                    aria-checked={activo}
                    variant={activo ? "default" : "outline"}
                    className={BOTON_FORMA_PAGO_CLASS}
                    onClick={() => onElegirForma(item.pagoId)}
                  >
                    <Icono className="size-5 shrink-0" aria-hidden />
                    <span className="line-clamp-2 text-center text-[0.65rem] font-semibold uppercase leading-tight tracking-wide">
                      {item.nombre}
                    </span>
                  </Button>
                );
              })}
        </div>
        <div className="flex w-1/5 shrink-0 justify-end">
          <Button
            type="button"
            variant="outline"
            className={BOTON_FORMA_PAGO_CLASS}
            disabled={!enCuotas}
            onClick={onVolver}
          >
            <ArrowLeft className="size-5 shrink-0" aria-hidden />
            <span className="line-clamp-2 text-center text-[0.65rem] font-semibold uppercase leading-tight tracking-wide">
              Volver
            </span>
          </Button>
        </div>
      </div>
    </div>
  );
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  totalLista: number;
  descuentoActual: FacturaDescuentoEstado | null;
  promosFormaPago: DescPromoFila[];
  cuotasCatalogo?: readonly CuotaCatalogoDescPromo[];
  onAplicar: (descuento: FacturaDescuentoEstado | null) => void;
}

function pctToNorm(pct: number): string {
  if (pct <= 0) return "";
  return (Math.round(pct * 100) / 100).toFixed(2);
}

function pesosToNorm(pesos: number): string {
  if (!Number.isFinite(pesos) || pesos < 0) return "";
  return Math.round(pesos).toFixed(2);
}

function parsePctNorm(norm: string): number {
  const t = norm.trim();
  if (t === "") return 0;
  const n = Number(t);
  return Number.isFinite(n) ? n : 0;
}

function parsePesosNorm(norm: string): number | null {
  const t = norm.trim();
  if (t === "") return null;
  return Math.round(montoArNormalizedStringToCents(t) / 100);
}

function estadoInicial(
  totalLista: number,
  descuentoActual: FacturaDescuentoEstado | null
): {
  pctNorm: string;
  totalNorm: string;
  lastEdited: "pct" | "total" | null;
  seleccion: string;
  vista: VistaDescPromo;
} {
  const vacioLista = {
    pctNorm: "",
    totalNorm: totalLista > 0 ? pesosToNorm(totalLista) : "",
    lastEdited: null as "pct" | "total" | null,
  };
  if (descuentoActual?.fuente === "promo_forma_pago") {
    const promoId = descuentoActual.promoCandidatas?.[0]?.id;
    if (promoId) {
      return {
        ...vacioLista,
        seleccion: clavePromo(promoId),
        vista: "descuentos",
      };
    }
  }
  if (descuentoActual == null || descuentoActual.porcentaje <= 0) {
    return {
      ...vacioLista,
      seleccion: SELECCION_PERSONALIZADO,
      vista: "descuentos",
    };
  }
  const pct = descuentoActual.porcentaje;
  if (
    descuentoActual.fuente === "total_fac" &&
    descuentoActual.totalFacObjetivo != null
  ) {
    return {
      pctNorm: pctToNorm(pct),
      totalNorm: pesosToNorm(descuentoActual.totalFacObjetivo),
      lastEdited: "total",
      seleccion: SELECCION_PERSONALIZADO,
      vista: "personalizado",
    };
  }
  return {
    pctNorm: pctToNorm(pct),
    totalNorm: pesosToNorm(totalFacDesdeDescuentoPct(totalLista, pct)),
    lastEdited: "pct",
    seleccion: SELECCION_PERSONALIZADO,
    vista: "personalizado",
  };
}

/**
 * Modal de descuento de Factura · Crear: DESC. POR FORMA PAGO / PERSONALIZADO.
 * El padre remonta con `key` al abrir.
 */
export default function FacturaDescuentoModal({
  open,
  onOpenChange,
  totalLista,
  descuentoActual,
  promosFormaPago,
  cuotasCatalogo = [],
  onAplicar,
}: Props) {
  const inicial = estadoInicial(totalLista, descuentoActual);
  const [pctNorm, setPctNorm] = useState(inicial.pctNorm);
  const [totalNorm, setTotalNorm] = useState(inicial.totalNorm);
  const [lastEdited, setLastEdited] = useState<"pct" | "total" | null>(
    inicial.lastEdited
  );
  const [seleccion, setSeleccion] = useState(inicial.seleccion);
  const [vista, setVista] = useState<VistaDescPromo>(inicial.vista);
  const [verPromo, setVerPromo] = useState<DescPromoFila | null>(null);
  const [filtroPago, setFiltroPago] = useState(
    descuentoActual?.fuente === "promo_forma_pago"
      ? descuentoActual.promoPagoIdSeleccionado ?? ""
      : ""
  );
  const [filtroCuota, setFiltroCuota] = useState(
    descuentoActual?.fuente === "promo_forma_pago"
      ? descuentoActual.promoCuotaIdSeleccionado ?? ""
      : ""
  );
  const [pasoForma, setPasoForma] = useState<"forma" | "cuota">("forma");
  const descuentoAlAbrirRef = useRef(descuentoActual);
  const cierreConfirmadoRef = useRef(false);

  const promosCatalogo = useMemo(
    () => promosFormaPago.filter((fila) => !esDescPromoEspecial(fila)),
    [promosFormaPago]
  );
  /** Tabla: generales + DESC. POR STOCK (alcance ITEMS, pero se listan). */
  const promosTabla = useMemo(
    () =>
      promosFormaPago.filter(
        (fila) => !esDescPromoEspecial(fila) || fila.duracion === "STOCK"
      ),
    [promosFormaPago]
  );
  const opcionesPago = useMemo(
    () => mediosPagoUnicosDescPromo(promosTabla),
    [promosTabla]
  );
  const opcionesCuota = useMemo(
    () => cuotasParaElegirDescPromo(promosTabla, cuotasCatalogo, filtroPago),
    [promosTabla, cuotasCatalogo, filtroPago]
  );
  const promosFiltradas = useMemo(
    () =>
      filtroPago
        ? filtrarPromosDescPromoFactura(promosTabla, filtroPago, filtroCuota)
        : promosTabla,
    [promosTabla, filtroPago, filtroCuota]
  );

  const promosOrdenadas = useMemo(
    () => ordenarPromosPorDescFactura(promosFiltradas),
    [promosFiltradas]
  );
  const esVistaPersonalizada = vista === "personalizado";

  function cambiarVista(next: VistaDescPromo) {
    setVista(next);
    if (next === "personalizado") {
      setSeleccion(SELECCION_PERSONALIZADO);
      return;
    }
    setPasoForma("forma");
    if (seleccion === SELECCION_PERSONALIZADO) {
      setSeleccion("");
    }
  }

  function aplicarYCerrar(pagoId: string, cuotaId?: string) {
    const aplicado = aplicarMedioPago(pagoId, cuotaId);
    if (!aplicado) onAplicar(null);
    cierreConfirmadoRef.current = true;
    onOpenChange(false);
  }

  function elegirForma(pagoId: string) {
    const cuotas = cuotasParaElegirDescPromo(promosTabla, cuotasCatalogo, pagoId);
    const firmas = new Set(cuotas.map((cuota) => firmaDescCuota(promosFormaPago, pagoId, cuota.cuotaId)));
    if (cuotas.length > 1 && firmas.size > 1) {
      setVista("descuentos");
      setFiltroPago(pagoId);
      setFiltroCuota("");
      setPasoForma("cuota");
      return;
    }
    const unica = cuotas.length === 1 ? cuotas[0].cuotaId : undefined;
    aplicarYCerrar(pagoId, unica);
  }

  function elegirCuota(cuotaId: string) {
    if (!filtroPago || !cuotaId) return;
    aplicarYCerrar(filtroPago, cuotaId);
  }

  function volverForma() {
    if (pasoForma !== "cuota") return;
    setPasoForma("forma");
    setFiltroCuota("");
  }

  function aplicarMedioPago(pagoId: string, cuotaId?: string): boolean {
    setVista("descuentos");
    setFiltroPago(pagoId);
    setFiltroCuota(cuotaId ?? "");
    const filas = filtrarPromosDescPromoFactura(
      promosCatalogo,
      pagoId,
      cuotaId
    );
    const especiales = filtrarPromosDescPromoFactura(
      promosFormaPago.filter(esDescPromoEspecial),
      pagoId,
      cuotaId
    );
    if (filas.length === 0 && especiales.length === 0) return false;
    const formas = formasPagoUnicasDescPromo(filas.length > 0 ? filas : especiales);
    const elegida = cuotaId
      ? formas.find((fp) => fp.pagoId === pagoId && fp.cuotaId === cuotaId)
      : formas.find((fp) => fp.pagoId === pagoId);
    onAplicar({
      fuente: "promo_forma_pago",
      porcentaje: 0,
      totalFacObjetivo: null,
      promoAgrupacion: "forma_pago",
      // Especiales (alcance ITEMS) compiten por prioridad en cada línea; van al final porque
      // `estadoInicial` toma la primera candidata como selección del catálogo.
      promoCandidatas: [...filas, ...especiales].map(aCandidataFactura),
      promoPagoIdSeleccionado: pagoId,
      promoCuotaIdSeleccionado: elegida?.cuotaId ?? cuotaId ?? null,
      ...snapshotCobroDescPromo(formas),
    });
    return true;
  }

  function handleCancelar() {
    cierreConfirmadoRef.current = true;
    onAplicar(descuentoAlAbrirRef.current);
    onOpenChange(false);
  }

  function handlePctChange(next: string) {
    setPctNorm(next);
    setLastEdited("pct");
    const pct = parsePctNorm(next);
    if (next.trim() === "") {
      setTotalNorm(totalLista > 0 ? pesosToNorm(totalLista) : "");
      return;
    }
    setTotalNorm(pesosToNorm(totalFacDesdeDescuentoPct(totalLista, pct)));
  }

  function handleTotalChange(next: string) {
    setTotalNorm(next);
    setLastEdited("total");
    const pesos = parsePesosNorm(next);
    if (pesos == null) {
      setPctNorm("");
      return;
    }
    setPctNorm(pctToNorm(descuentoPctDesdeTotalFac(totalLista, pesos)));
  }

  function handleAplicar() {
    const pctVacio = pctNorm.trim() === "";
    const totalVacio = totalNorm.trim() === "";

    if (pctVacio && totalVacio) {
      cierreConfirmadoRef.current = true;
      onAplicar(null);
      onOpenChange(false);
      return;
    }

    const usarTotalFac =
      lastEdited === "total" ||
      (lastEdited !== "pct" && !totalVacio && pctVacio);

    if (usarTotalFac) {
      const pesos = parsePesosNorm(totalNorm);
      if (pesos == null) {
        toast.error("Ingresá un DESC. TOTAL válido.");
        return;
      }
      if (pesos > totalLista) {
        toast.error("El DESC. TOTAL no puede superar el TOTAL $.");
        return;
      }
      if (pesos >= totalLista) {
        cierreConfirmadoRef.current = true;
        onAplicar(null);
        onOpenChange(false);
        return;
      }
      cierreConfirmadoRef.current = true;
      onAplicar({
        fuente: "total_fac",
        porcentaje: descuentoPctDesdeTotalFac(totalLista, pesos),
        totalFacObjetivo: pesos,
      });
      onOpenChange(false);
      return;
    }

    const pct = parsePctNorm(pctNorm);
    if (pct <= 0) {
      cierreConfirmadoRef.current = true;
      onAplicar(null);
      onOpenChange(false);
      return;
    }
    if (pct > 100) {
      toast.error("El DESC. % no puede superar 100.");
      return;
    }
    cierreConfirmadoRef.current = true;
    onAplicar({
      fuente: "porcentaje",
      porcentaje: pct,
      totalFacObjetivo: null,
    });
    onOpenChange(false);
  }

  return (
    <>
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) {
          onOpenChange(true);
          return;
        }
        if (verPromo != null) {
          return;
        }
        if (!cierreConfirmadoRef.current) {
          onAplicar(descuentoAlAbrirRef.current);
          cierreConfirmadoRef.current = true;
        }
        onOpenChange(false);
      }}
    >
      <AppModal
        size="xl"
        padding="sm"
        scrollBody={false}
        className="h-[calc(100dvh-2rem)] max-h-[calc(100dvh-2rem)]"
        bodyClassName="flex-1"
        title="DESCUENTO"
        actions={
          <>
            <Button type="button" variant="outline" onClick={handleCancelar}>
              Cancelar
            </Button>
            {esVistaPersonalizada ? (
              <Button type="button" onClick={handleAplicar}>
                Aplicar
              </Button>
            ) : null}
          </>
        }
      >
        <div className="flex h-full min-h-0 flex-col gap-4">
          <div
            className="flex w-full min-w-0 shrink-0 overflow-hidden rounded-md border border-primary"
            role="radiogroup"
            aria-label="Vista del descuento"
          >
            {VISTAS_DESC_PROMO.map((opcion, i) => (
              <div key={opcion.id} className="flex min-w-0 flex-1">
                {i > 0 ? (
                  <div
                    className="w-px shrink-0 self-stretch bg-primary"
                    aria-hidden
                  />
                ) : null}
                <Button
                  type="button"
                  role="radio"
                  aria-checked={vista === opcion.id}
                  variant={vista === opcion.id ? "default" : "outline"}
                  className={VISTA_BTN_CLASS}
                  onClick={() => cambiarVista(opcion.id)}
                >
                  {opcion.etiqueta}
                </Button>
              </div>
            ))}
          </div>

          {esVistaPersonalizada ? null : (
            <SelectorFormaPagoDescuento
              paso={pasoForma}
              pagos={opcionesPago}
              cuotas={opcionesCuota}
              pagoId={filtroPago}
              onElegirForma={elegirForma}
              onElegirCuota={elegirCuota}
              onVolver={volverForma}
            />
          )}
          {esVistaPersonalizada ? (
            <div className="flex min-h-0 flex-1 flex-col gap-4">
              <label className="grid grid-cols-[7rem_1fr] items-center gap-3">
                <ModalMicroLabel>DESC. %</ModalMicroLabel>
                <PorcentajeCentInput
                  id="factura-desc-pct"
                  valueNormalized={pctNorm}
                  onValueNormalizedChange={handlePctChange}
                  maxCents={FACTURA_DESCUENTO_MAX_CENTS}
                  treatEmptyNormalizedAsBlank
                  pctSuffixAlwaysVisible
                  className={cn(INPUT_CONTROL_CLASS, "h-9")}
                  aria-label="Descuento porcentaje"
                />
              </label>
              <label className="grid grid-cols-[7rem_1fr] items-center gap-3">
                <ModalMicroLabel>DESC. TOTAL</ModalMicroLabel>
                <MontoArInput
                  id="factura-desc-total"
                  valueNormalized={totalNorm}
                  onValueNormalizedChange={handleTotalChange}
                  treatEmptyNormalizedAsBlank
                  soloPesosEnteros
                  className={cn(INPUT_CONTROL_CLASS, "h-9")}
                  aria-label="Descuento total factura"
                />
              </label>
            </div>
          ) : (
            <>
          <div
            className="contenedor-tabla-gestion min-h-0 flex-1 overflow-auto rounded-md border border-primary"
            aria-label="Descuentos"
          >
            <Table
              variant="compact"
              className="tabla-gestion-compacta tabla-desc-promo-grupos w-full"
            >
              <colgroup>
                <col className="w-[12%]" />
                <col className="w-[28%]" />
                <col className="w-[12%]" />
                <col className="w-[28%]" />
                <col className="w-[20%]" />
              </colgroup>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-center">ACCIONES</TableHead>
                  <TableHead>NOMBRE DEL DESC.</TableHead>
                  <TableHead className="text-center">DESC.</TableHead>
                  <TableHead>FORMA PAGO</TableHead>
                  <TableHead>ALCANCE</TableHead>
                </TableRow>
              </TableHeader>
              {promosOrdenadas.length === 0 ? (
                <TableBody>
                  <EmptyTableRow
                    colSpan={5}
                    message={
                      filtroPago
                        ? "NO HAY DESCUENTOS."
                        : "NO HAY DESCUENTOS ACTIVOS."
                    }
                  />
                </TableBody>
              ) : (
                promosOrdenadas.map((promo, indicePromo) => {
                  const clave = clavePromo(promo.id);
                  const formas: DescPromoFormaPagoRef[] =
                    promo.formasPago.length > 0 ? promo.formasPago : [];
                  const nFilas = Math.max(formas.length, 1);
                  const vencimiento = textoVencimientoDescPromo(promo);
                  return (
                    <TableBody
                      key={clave}
                      className={
                        indicePromo % 2 === 0
                          ? "tabla-desc-promo-grupo--impar"
                          : "tabla-desc-promo-grupo--par"
                      }
                    >
                      {Array.from({ length: nFilas }, (_, i) => {
                        const fp = formas[i] ?? null;
                        const claveFila = `${clave}-${fp ? claveFormaPagoCuotaDescPromo(fp.pagoId, fp.cuotaId) : i}`;
                        return (
                          <TableRow key={claveFila}>
                            {i === 0 ? (
                              <CeldaAccionesPromo
                                etiqueta={promo.nombre}
                                rowSpan={nFilas}
                                className="tabla-desc-promo-grupo-fin"
                                onVer={() => setVerPromo(promo)}
                              />
                            ) : null}
                            {i === 0 ? (
                              <TableCell
                                rowSpan={nFilas}
                                className="celda-datos font-bold uppercase tabla-desc-promo-grupo-fin"
                              >
                                <span className="block">{fmtCelda(promo.nombre)}</span>
                                {vencimiento ? (
                                  <span className="mt-0.5 block text-[0.65rem] font-normal text-muted-foreground tabular-nums">
                                    {vencimiento}
                                  </span>
                                ) : null}
                              </TableCell>
                            ) : null}
                            {i === 0 ? (
                              <TableCell
                                rowSpan={nFilas}
                                className="celda-datos text-center tabular-nums tabla-desc-promo-grupo-fin"
                              >
                                {fmtCelda(textoDescuentosDescPromo(promo))}
                              </TableCell>
                            ) : null}
                            <TableCell
                              className={cn(
                                "celda-datos uppercase",
                                i === nFilas - 1
                                  ? "tabla-desc-promo-grupo-fin"
                                  : "tabla-desc-promo-subdiv"
                              )}
                            >
                              {fmtCelda(
                                fp ? etiquetaFormaPagoCuotaDescPromo(fp) : ""
                              )}
                            </TableCell>
                            {i === 0 ? (
                              <TableCell
                                rowSpan={nFilas}
                                className="celda-datos uppercase tabla-desc-promo-grupo-fin"
                              >
                                {fmtCelda(etiquetaAlcanceCondicion(promo))}
                              </TableCell>
                            ) : null}
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  );
                })
              )}
            </Table>
          </div>
            </>
          )}
        </div>
      </AppModal>
    </Dialog>
    <VerDescPromoModal
      open={verPromo != null}
      onOpenChange={(next) => {
        if (!next) setVerPromo(null);
      }}
      item={verPromo}
    />
    </>
  );
}
