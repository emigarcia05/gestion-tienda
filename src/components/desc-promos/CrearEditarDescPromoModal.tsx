"use client";

import { useEffect, useMemo, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Dialog } from "@/components/ui/dialog";
import AppModal from "@/components/shared/AppModal";
import FiltroMultiSelect, {
  type FiltroMultiSelectOpcion,
} from "@/components/shared/FiltroMultiSelect";
import ModalMicroLabel from "@/components/shared/ModalMicroLabel";
import ModalSiNoChoice from "@/components/shared/ModalSiNoChoice";
import MontoArInput from "@/components/shared/MontoArInput";
import PorcentajeCentInput from "@/components/shared/PorcentajeCentInput";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
  TableHead,
  TableHeader,
  TableRow,
  EmptyTableRow,
} from "@/components/ui/table";
import {
  costosVigentesDescPromoAction,
  crearDescPromoAction,
  editarDescPromoAction,
} from "@/actions/descPromo";
import DescPromoAgregarProductosModal from "@/components/desc-promos/DescPromoAgregarProductosModal";
import {
  esBorradorCantidadUnDecimal,
  fmtCantidad,
  parseCantidadUnDecimal,
} from "@/lib/cantidadUnDecimal";
import { cuotasParaFormaPago, type CobrosCuotaItem } from "@/lib/cobrosCuotas";
import {
  ALCANCES_DESC_PROMO,
  CATEGORIAS_DESC_PROMO,
  costoNuevoLoteDescPromo,
  COSTO_TIPOS_DESC_PROMO,
  ETIQUETA_ALCANCE_DESC_PROMO,
  ETIQUETA_CATEGORIA_DESC_PROMO,
  ETIQUETA_COSTO_TIPO_DESC_PROMO,
  ETIQUETA_MODO_ALCANCE_DESC_PROMO,
  ETIQUETA_TIPO_DESC_PROMO,
  MODOS_ALCANCE_DESC_PROMO,
  TIPOS_DESC_PROMO,
  type AlcanceDescPromoValor,
  type ModoAlcanceDescPromoValor,
  type CategoriaDescPromoValor,
  type CostoTipoDescPromoValor,
  type DescPromoFila,
  type TipoDescPromoValor,
} from "@/lib/descPromo";
import { fmtCelda } from "@/lib/format";
import { montoArNormalizedStringToCents } from "@/lib/montoArMask";
import type { MarcaCatalogoItem, RubroCatalogoItem } from "@/lib/listaProductos";
import { montoArCentsToDisplayWithCurrency } from "@/lib/montoArMask";
import {
  TABLE_ROW_ACTION_ICON_CLASS,
  TABLE_ROW_CELL_ICON_ACTIONS_FLEX_CLASS,
  TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS,
} from "@/lib/ui-classes";
import { cn } from "@/lib/utils";
import type { CrearDescPromoInput } from "@/lib/validations/descPromo";

export type DescPromoOpcionPago = {
  id: string;
  nombre: string;
};

export type DescPromoOpcionProductoUi = {
  codTienda: string;
  descripcion: string;
};

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item: DescPromoFila | null;
  /** Precarga el formulario como alta (no edita el original). */
  duplicar?: boolean;
  productos: DescPromoOpcionProductoUi[];
  pagos: DescPromoOpcionPago[];
  cuotas: CobrosCuotaItem[];
  rubros: RubroCatalogoItem[];
  marcas: MarcaCatalogoItem[];
  onSuccess?: () => void;
}

/** Lote DESC. POR STOCK en edición (strings de los inputs). */
type LoteForm = {
  costoTipo: CostoTipoDescPromoValor;
  /** Normalizado de `PorcentajeCentInput` / `MontoArInput` (`"12.5"`). */
  valorNorm: string;
  cantidadTexto: string;
  /** Unidades ya vendidas (piso de CANT.). */
  consumida: number;
  /** PORCENTAJE ya guardado: costo base congelado. */
  costoBasePrevio: number | null;
};

const LOTE_FORM_VACIO: LoteForm = {
  costoTipo: "PORCENTAJE",
  valorNorm: "",
  cantidadTexto: "",
  consumida: 0,
  costoBasePrevio: null,
};

/** Tope de `PorcentajeCentInput` en centésimas (100,00 %). */
const MAX_CENTS_PCT_COSTO = 10_000;

function parseDescuento(texto: string): number | null {
  if (!texto.trim()) return null;
  if (!/^\d{1,3}$/.test(texto.trim())) return null;
  const n = Number.parseInt(texto, 10);
  if (Number.isNaN(n) || n < 0 || n > 100) return null;
  return n;
}

function digitsDescuento(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 3);
  if (digits === "") return "";
  const n = Number.parseInt(digits, 10);
  return n > 100 ? "100" : String(n);
}

function pagoIdsDesdeItem(item: DescPromoFila | null): string[] {
  if (item == null) return [];
  return [...new Set(item.formasPago.map((fp) => fp.pagoId))];
}

function cuotaIdsPorPagoDesdeItem(item: DescPromoFila | null): Record<string, string[]> {
  if (item == null) return {};
  const map: Record<string, string[]> = {};
  for (const fp of item.formasPago) {
    if (!fp.cuotaId) continue;
    const actual = map[fp.pagoId] ?? [];
    if (!actual.includes(fp.cuotaId)) actual.push(fp.cuotaId);
    map[fp.pagoId] = actual;
  }
  return map;
}

/** Al duplicar, el lote arranca sin vendidas y con el costo vigente como base. */
function lotesFormDesdeItem(
  item: DescPromoFila | null,
  duplicar: boolean
): Record<string, LoteForm> {
  if (item == null || item.duracion !== "STOCK") return {};
  const out: Record<string, LoteForm> = {};
  for (const prod of item.items) {
    const lote = prod.lote;
    if (!lote) continue;
    out[prod.codTienda] = {
      costoTipo: lote.costoTipo,
      valorNorm: String(lote.costoValor),
      cantidadTexto: fmtCantidad(lote.cantidad),
      consumida: duplicar ? 0 : lote.consumida,
      costoBasePrevio:
        !duplicar && lote.costoTipo === "PORCENTAJE" ? lote.costoBase : null,
    };
  }
  return out;
}

const MAX_CONFIGS_DESC_PROMO = 24;

type FilaConfigForm = { key: string; idMarca: string; idRubro: string };

function nuevaFilaConfig(): FilaConfigForm {
  return { key: crypto.randomUUID(), idMarca: "", idRubro: "" };
}

function configsDesdeItem(item: DescPromoFila | null | undefined): FilaConfigForm[] {
  if (item == null || item.alcance === "TODOS" || item.alcance === "ITEMS" || item.configs.length === 0) {
    return [nuevaFilaConfig()];
  }
  return item.configs.map((cfg) => ({
    key: crypto.randomUUID(),
    idMarca: cfg.idMarca ?? "",
    idRubro: cfg.idRubro ?? "",
  }));
}

function fmtCosto(n: number | null | undefined): string {
  if (n == null || !Number.isFinite(n)) return "";
  return montoArCentsToDisplayWithCurrency(Math.round(n * 100));
}

export default function CrearEditarDescPromoModal({
  open,
  onOpenChange,
  item,
  duplicar = false,
  productos,
  pagos,
  cuotas,
  rubros,
  marcas,
  onSuccess,
}: Props) {
  const esAlta = item == null || duplicar;
  const [duracion, setDuracion] = useState<CategoriaDescPromoValor>(
    item?.duracion ?? "BASE"
  );
  const [tipoDesc, setTipoDesc] = useState<TipoDescPromoValor>(item?.tipoDesc ?? "DESCUENTO");
  const [montoMaximoTexto, setMontoMaximoTexto] = useState(
    item?.montoMaximo != null ? `${item.montoMaximo}.00` : ""
  );
  const [fechaDesde, setFechaDesde] = useState(item?.fechaDesdeIso ?? "");
  const [fechaHasta, setFechaHasta] = useState(item?.fechaHastaIso ?? "");
  const [lotes, setLotes] = useState<Record<string, LoteForm>>(() =>
    lotesFormDesdeItem(item, duplicar)
  );
  const [costosActuales, setCostosActuales] = useState<Record<string, number>>({});
  const [modoAlcance, setModoAlcance] = useState<ModoAlcanceDescPromoValor>(
    item?.modoAlcance ?? "INCLUYE"
  );
  const [alcance, setAlcance] = useState<AlcanceDescPromoValor | "">(() =>
    item != null && item.alcance !== "TODOS" ? item.alcance : ""
  );
  const [configs, setConfigs] = useState<FilaConfigForm[]>(() => configsDesdeItem(item));
  const [nombre, setNombre] = useState(item?.nombre ?? "");
  const [descuentoTexto, setDescuentoTexto] = useState(
    item != null ? String(item.descuento) : ""
  );
  const [itemsElegidos, setItemsElegidos] = useState<DescPromoOpcionProductoUi[]>(
    () =>
      item?.items.map((i) => ({
        codTienda: i.codTienda,
        descripcion: i.descripcion,
      })) ?? []
  );
  const [agregarProductosOpen, setAgregarProductosOpen] = useState(false);
  const [pagoIds, setPagoIds] = useState<string[]>(() => pagoIdsDesdeItem(item));
  const [lineasPdf, setLineasPdf] = useState<string[]>(
    () => (item?.lineasPdf.length ? [...item.lineasPdf] : [""])
  );
  const [enPresupuesto, setEnPresupuesto] = useState(item?.enPresupuesto ?? false);
  const [lineasValidaDesc, setLineasValidaDesc] = useState<string[]>(
    () => (item?.lineasValidaDesc.length ? [...item.lineasValidaDesc] : [""])
  );
  const [cuotaIdsPorPago, setCuotaIdsPorPago] = useState<Record<string, string[]>>(
    () => cuotaIdsPorPagoDesdeItem(item)
  );
  const [saving, setSaving] = useState(false);

  const opcionesPago = useMemo<FiltroMultiSelectOpcion[]>(() => {
    const lista =
      tipoDesc === "CUOTAS_SIN_INTERES"
        ? pagos.filter((pago) => cuotasParaFormaPago(cuotas, pago.id).length > 0)
        : pagos;
    return lista.map((pago) => ({ value: pago.id, label: pago.nombre }));
  }, [cuotas, pagos, tipoDesc]);

  const pagosConCuotas = useMemo(
    () =>
      pagoIds
        .map((pagoId) => {
          const pago = pagos.find((p) => p.id === pagoId);
          const opciones = cuotasParaFormaPago(cuotas, pagoId);
          return { pagoId, nombre: pago?.nombre ?? "", opciones };
        })
        .filter((row) => row.opciones.length > 0),
    [pagoIds, pagos, cuotas]
  );

  const esStock = duracion === "STOCK";
  const esFecha = duracion === "FECHA";
  const esDevolucion = tipoDesc === "DEVOLUCION";
  const exigePorcentaje = tipoDesc === "DESCUENTO" || tipoDesc === "DEVOLUCION";
  const descuento = parseDescuento(descuentoTexto);
  const pideMarca = alcance === "MARCA" || alcance === "MARCA_RUBRO";
  const pideRubro = alcance === "RUBRO" || alcance === "MARCA_RUBRO";
  const pideItems = alcance === "ITEMS";
  const codTiendas = itemsElegidos.map((i) => i.codTienda);
  const tieneVendidas = Object.values(lotes).some((l) => l.consumida > 0);

  const claveSinCosto = esStock
    ? codTiendas.filter((c) => !(c in costosActuales)).join("|")
    : "";
  useEffect(() => {
    if (!claveSinCosto) return;
    const pedidos = claveSinCosto.split("|");
    let cancelado = false;
    void costosVigentesDescPromoAction({ codTiendas: pedidos }).then((res) => {
      if (cancelado) return;
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      setCostosActuales((prev) => ({
        ...prev,
        ...Object.fromEntries(pedidos.map((c) => [c, res.data[c] ?? 0])),
      }));
    });
    return () => {
      cancelado = true;
    };
  }, [claveSinCosto]);

  function loteDe(codTienda: string): LoteForm {
    return lotes[codTienda] ?? LOTE_FORM_VACIO;
  }

  function actualizarLote(codTienda: string, cambios: Partial<LoteForm>) {
    setLotes((prev) => ({
      ...prev,
      [codTienda]: { ...(prev[codTienda] ?? LOTE_FORM_VACIO), ...cambios },
    }));
  }

  function costoNuevoPreview(codTienda: string): number | null {
    const lote = loteDe(codTienda);
    if (lote.valorNorm.trim() === "") return null;
    const valor = Number(lote.valorNorm);
    if (!Number.isFinite(valor)) return null;
    if (lote.costoTipo === "FIJO") return costoNuevoLoteDescPromo("FIJO", valor, 0);
    const base = lote.costoBasePrevio ?? costosActuales[codTienda];
    if (base == null) return null;
    return costoNuevoLoteDescPromo("PORCENTAJE", valor, base);
  }

  function cantidadLote(codTienda: string): number | null {
    const lote = loteDe(codTienda);
    const cant = parseCantidadUnDecimal(lote.cantidadTexto);
    if (cant == null || cant < lote.consumida) return null;
    return cant;
  }

  const vinculosOk =
    pagoIds.length > 0 &&
    pagosConCuotas.every(
      (row) => (cuotaIdsPorPago[row.pagoId]?.length ?? 0) > 0
    );
  const clavesConfig = configs
    .map((cfg) => {
      if (alcance === "MARCA") return cfg.idMarca || null;
      if (alcance === "RUBRO") return cfg.idRubro || null;
      if (alcance === "MARCA_RUBRO" && cfg.idMarca && cfg.idRubro) {
        return `${cfg.idRubro}:${cfg.idMarca}`;
      }
      return null;
    })
    .filter((clave): clave is string => clave != null);
  const configsSinRepetir = new Set(clavesConfig).size === clavesConfig.length;
  const configsCompletas = configs.every((cfg) => {
    if (alcance === "MARCA") return cfg.idMarca !== "";
    if (alcance === "RUBRO") return cfg.idRubro !== "";
    if (alcance === "MARCA_RUBRO") return cfg.idMarca !== "" && cfg.idRubro !== "";
    return true;
  });
  const alcanceOk =
    alcance !== "" &&
    (pideItems
      ? codTiendas.length > 0
      : configs.length > 0 && configsCompletas && configsSinRepetir);
  const fechasOk =
    !esFecha || (fechaDesde !== "" && fechaHasta !== "" && fechaDesde <= fechaHasta);
  const lotesOk =
    !esStock ||
    codTiendas.every(
      (cod) => cantidadLote(cod) != null && loteDe(cod).valorNorm.trim() !== ""
    );
  const montoMaximo =
    esDevolucion && montoMaximoTexto.trim() !== ""
      ? Math.round((montoArNormalizedStringToCents(montoMaximoTexto) ?? 0) / 100)
      : null;
  const montoOk = !esDevolucion || (montoMaximo != null && montoMaximo > 0);
  const porcentajeOk = descuento != null && (!exigePorcentaje || descuento > 0);
  const puedeGuardar =
    nombre.trim() !== "" &&
    vinculosOk &&
    porcentajeOk &&
    montoOk &&
    alcanceOk &&
    fechasOk &&
    lotesOk;

  function handleCategoriaChange(next: string) {
    if (!CATEGORIAS_DESC_PROMO.includes(next as CategoriaDescPromoValor)) return;
    const valor = next as CategoriaDescPromoValor;
    setDuracion(valor);
    if (valor === "STOCK") {
      setModoAlcance("INCLUYE");
      setAlcance("ITEMS");
      setConfigs([nuevaFilaConfig()]);
    }
  }

  function handleModoAlcanceChange(next: string) {
    if (!MODOS_ALCANCE_DESC_PROMO.includes(next as ModoAlcanceDescPromoValor)) return;
    setModoAlcance(next as ModoAlcanceDescPromoValor);
  }

  function handleAlcanceChange(next: string) {
    if (!ALCANCES_DESC_PROMO.includes(next as AlcanceDescPromoValor)) return;
    const valor = next as AlcanceDescPromoValor;
    setAlcance(valor);
    if (valor !== "ITEMS") setItemsElegidos([]);
    setConfigs((prev) =>
      prev.map((cfg) => ({
        ...cfg,
        idMarca: valor === "MARCA" || valor === "MARCA_RUBRO" ? cfg.idMarca : "",
        idRubro: valor === "RUBRO" || valor === "MARCA_RUBRO" ? cfg.idRubro : "",
      }))
    );
  }

  async function handleSubmit() {
    if (!puedeGuardar || saving || descuento == null || alcance === "") return;
    const pagosValidos = new Set(opcionesPago.map((opcion) => opcion.value));
    setSaving(true);
    const vinculosCobro = pagoIds.filter((pagoId) => pagosValidos.has(pagoId)).flatMap(
      (pagoId): CrearDescPromoInput["vinculosCobro"] => {
        const opciones = cuotasParaFormaPago(cuotas, pagoId);
        if (opciones.length === 0) {
          return [{ pagoId, cuotaId: null }];
        }
        return (cuotaIdsPorPago[pagoId] ?? []).map((cuotaId) => ({
          pagoId,
          cuotaId,
        }));
      }
    );
    const lotesPayload: CrearDescPromoInput["lotes"] = esStock
      ? codTiendas.map((codTienda) => {
          const lote = loteDe(codTienda);
          return {
            codTienda,
            cantidad: cantidadLote(codTienda) ?? 0,
            costoTipo: lote.costoTipo,
            costoValor: Number(lote.valorNorm),
          };
        })
      : [];
    const payload = {
      duracion,
      tipoDesc,
      montoMaximo: esDevolucion ? montoMaximo : null,
      fechaDesde: esFecha ? fechaDesde : null,
      fechaHasta: esFecha ? fechaHasta : null,
      lotes: lotesPayload,
      modoAlcance,
      alcance,
      nombre: nombre.trim(),
      descuento,
      enPresupuesto,
      lineasPdf: lineasPdf.map((linea) => linea.trim()).filter((linea) => linea.length > 0),
      lineasValidaDesc: lineasValidaDesc.map((linea) => linea.trim()).filter((linea) => linea.length > 0),
      configs:
        pideItems || alcance === ""
          ? []
          : configs.map((cfg) => ({
              idMarca: pideMarca ? cfg.idMarca : null,
              idRubro: pideRubro ? cfg.idRubro : null,
            })),
      codTiendas: pideItems ? codTiendas : [],
      vinculosCobro,
    };
    const res =
      item != null && !duplicar
        ? await editarDescPromoAction({ ...payload, id: item.id })
        : await crearDescPromoAction(payload);
    setSaving(false);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success(esAlta ? "Descuento creado." : "Descuento actualizado.");
    onOpenChange(false);
    onSuccess?.();
  }

  function quitarItem(codTienda: string) {
    setItemsElegidos((prev) => prev.filter((i) => i.codTienda !== codTienda));
  }

  return (
    <>
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (saving) return;
        if (!next && agregarProductosOpen) return;
        onOpenChange(next);
      }}
    >
      <AppModal
        size="xl"
        className="max-w-[min(33rem,calc(100%-2rem))]"
        title={esAlta ? "NUEVO DESCUENTO" : "EDITAR DESCUENTO"}
        actions={
          <div className="flex w-full justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={saving}
              onClick={() => onOpenChange(false)}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              disabled={saving || !puedeGuardar}
              onClick={() => void handleSubmit()}
            >
              Guardar
            </Button>
          </div>
        }
      >
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <ModalMicroLabel>Duración</ModalMicroLabel>
            <Select
              value={duracion}
              onValueChange={handleCategoriaChange}
              disabled={saving || tieneVendidas}
            >
              <SelectTrigger
                className="w-full"
                aria-label="Duración"
                title={
                  tieneVendidas
                    ? "Ya tiene unidades vendidas: no se puede cambiar la duración."
                    : undefined
                }
              >
                <SelectValue placeholder="DURACIÓN" />
              </SelectTrigger>
              <SelectContent>
                {CATEGORIAS_DESC_PROMO.map((valor) => (
                  <SelectItem key={valor} value={valor}>
                    {ETIQUETA_CATEGORIA_DESC_PROMO[valor]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {esFecha ? (
            <div className="grid grid-cols-2 gap-4">
              <label className="flex flex-col gap-1">
                <ModalMicroLabel>Fecha Desde</ModalMicroLabel>
                <input
                  type="date"
                  value={fechaDesde}
                  max={fechaHasta || undefined}
                  onChange={(e) => setFechaDesde(e.target.value)}
                  disabled={saving}
                  className="input-filtro-unificado"
                  aria-label="Fecha desde"
                />
              </label>
              <label className="flex flex-col gap-1">
                <ModalMicroLabel>Fecha Hasta</ModalMicroLabel>
                <input
                  type="date"
                  value={fechaHasta}
                  min={fechaDesde || undefined}
                  onChange={(e) => setFechaHasta(e.target.value)}
                  disabled={saving}
                  className="input-filtro-unificado"
                  aria-label="Fecha hasta"
                />
              </label>
            </div>
          ) : null}
          <div className="flex flex-col gap-1">
            <ModalMicroLabel>Nombre</ModalMicroLabel>
            <Input
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="NOMBRE"
              disabled={saving}
              aria-label="Nombre"
              className="uppercase"
            />
          </div>
          <div className="flex flex-col gap-1">
            <ModalMicroLabel>Tipo</ModalMicroLabel>
            <Select
              value={tipoDesc}
              onValueChange={(next) => {
                if (!TIPOS_DESC_PROMO.includes(next as TipoDescPromoValor)) return;
                const valor = next as TipoDescPromoValor;
                setTipoDesc(valor);
                if (valor !== "DEVOLUCION") setMontoMaximoTexto("");
                if (valor === "CUOTAS_SIN_INTERES") {
                  const validos = new Set(
                    pagos
                      .filter((pago) => cuotasParaFormaPago(cuotas, pago.id).length > 0)
                      .map((pago) => pago.id)
                  );
                  setPagoIds((prev) => prev.filter((id) => validos.has(id)));
                }
              }}
              disabled={saving}
            >
              <SelectTrigger className="w-full" aria-label="Tipo">
                <SelectValue placeholder="TIPO" />
              </SelectTrigger>
              <SelectContent>
                {TIPOS_DESC_PROMO.map((valor) => (
                  <SelectItem key={valor} value={valor}>
                    {ETIQUETA_TIPO_DESC_PROMO[valor]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-1">
            <ModalMicroLabel>{esDevolucion ? "% Devolución" : "Desc. (%)"}</ModalMicroLabel>
            <Input
              value={descuentoTexto}
              onChange={(e) => setDescuentoTexto(digitsDescuento(e.target.value))}
              placeholder={exigePorcentaje ? "1 A 100" : "0 A 100"}
              inputMode="numeric"
              disabled={saving}
              aria-label={esDevolucion ? "Porcentaje de devolución" : "Descuento"}
            />
          </div>
          {esDevolucion ? (
            <div className="flex flex-col gap-1">
              <ModalMicroLabel>Monto Máximo</ModalMicroLabel>
              <MontoArInput
                valueNormalized={montoMaximoTexto}
                onValueNormalizedChange={setMontoMaximoTexto}
                soloPesosEnteros
                treatEmptyNormalizedAsBlank
                disabled={saving}
                aria-label="Monto máximo"
              />
            </div>
          ) : null}
          <div className="flex flex-col gap-1">
            <ModalMicroLabel>Forma De Pago</ModalMicroLabel>
            <FiltroMultiSelect
              opciones={opcionesPago}
              selected={pagoIds}
              onChange={(next) => {
                setPagoIds(next);
                setCuotaIdsPorPago((prev) => {
                  const keep: Record<string, string[]> = {};
                  for (const id of next) {
                    if (prev[id]) keep[id] = prev[id];
                  }
                  return keep;
                });
              }}
              placeholder="FORMA DE PAGO"
              ariaLabel="Formas de pago"
              disabled={saving}
            />
          </div>
          {pagosConCuotas.map((row) => (
            <div key={row.pagoId} className="flex flex-col gap-1">
              <ModalMicroLabel>
                {pagosConCuotas.length === 1
                  ? "Cant. Cuotas"
                  : `Cant. Cuotas · ${row.nombre}`}
              </ModalMicroLabel>
              <FiltroMultiSelect
                opciones={row.opciones.map((c) => ({
                  value: c.id,
                  label: c.cuotas,
                }))}
                selected={cuotaIdsPorPago[row.pagoId] ?? []}
                onChange={(next) =>
                  setCuotaIdsPorPago((prev) => ({
                    ...prev,
                    [row.pagoId]: next,
                  }))
                }
                placeholder="CANT. CUOTAS"
                ariaLabel={`Cantidad de cuotas ${row.nombre}`}
                disabled={saving}
              />
            </div>
          ))}
          <section className="flex flex-col gap-3 rounded-md border border-primary p-3">
            <p className="text-sm font-semibold uppercase tracking-wide text-foreground">EN PRESUPUESTO</p>
            <ModalSiNoChoice
              className="w-full"
              label="SE MUESTRA EN PRESUPUESTOS"
              value={enPresupuesto}
              onChange={setEnPresupuesto}
              disabled={saving}
            />
            <p className="text-sm font-semibold uppercase tracking-wide text-foreground">FORMA DE PAGO EN PRESUPUESTO</p>
            {lineasPdf.map((linea, indice) => (
              <div key={indice} className="flex items-center gap-2">
                <Input
                  value={linea}
                  maxLength={120}
                  disabled={saving}
                  aria-label={`Línea ${indice + 1} de FORMA DE PAGO EN PRESUPUESTO`}
                  onChange={(event) =>
                    setLineasPdf((prev) => prev.map((actual, i) => (i === indice ? event.target.value : actual)))
                  }
                />
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label="Quitar línea"
                  disabled={saving || lineasPdf.length === 1}
                  onClick={() => setLineasPdf((prev) => prev.filter((_, i) => i !== indice))}
                >
                  <Trash2 className="h-4 w-4" aria-hidden />
                </Button>
              </div>
            ))}
            <Button
              type="button"
              variant="outline"
              className="self-start"
              disabled={saving || lineasPdf.length >= 30}
              onClick={() => setLineasPdf((prev) => [...prev, ""])}
            >
              <Plus aria-hidden />
              Nueva Línea
            </Button>
            <p className="text-sm font-semibold uppercase tracking-wide text-foreground">
              DESCUENTO VÁLIDO ABONANDO CON
            </p>
            {lineasValidaDesc.map((linea, indice) => (
              <div key={indice} className="flex items-center gap-2">
                <Input
                  value={linea}
                  maxLength={120}
                  disabled={saving}
                  aria-label={`Línea ${indice + 1} de DESCUENTO VÁLIDO ABONANDO CON`}
                  onChange={(event) =>
                    setLineasValidaDesc((prev) =>
                      prev.map((actual, i) => (i === indice ? event.target.value : actual))
                    )
                  }
                />
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label="Quitar línea"
                  disabled={saving || lineasValidaDesc.length === 1}
                  onClick={() => setLineasValidaDesc((prev) => prev.filter((_, i) => i !== indice))}
                >
                  <Trash2 className="h-4 w-4" aria-hidden />
                </Button>
              </div>
            ))}
            <Button
              type="button"
              variant="outline"
              className="self-start"
              disabled={saving || lineasValidaDesc.length >= 30}
              onClick={() => setLineasValidaDesc((prev) => [...prev, ""])}
            >
              <Plus aria-hidden />
              Nueva Línea
            </Button>
          </section>
          <div className="flex flex-col gap-1">
            <ModalMicroLabel>Alcance</ModalMicroLabel>
            <Select
              value={modoAlcance}
              onValueChange={handleModoAlcanceChange}
              disabled={saving || esStock}
            >
              <SelectTrigger className="w-full" aria-label="Alcance">
                <SelectValue placeholder="ALCANCE" />
              </SelectTrigger>
              <SelectContent>
                {MODOS_ALCANCE_DESC_PROMO.map((valor) => (
                  <SelectItem key={valor} value={valor}>
                    {ETIQUETA_MODO_ALCANCE_DESC_PROMO[valor]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-1">
            <ModalMicroLabel>Según</ModalMicroLabel>
            <Select
              value={alcance || undefined}
              onValueChange={handleAlcanceChange}
              disabled={saving || esStock}
            >
              <SelectTrigger className="w-full" aria-label="Según">
                <SelectValue placeholder="SEGÚN" />
              </SelectTrigger>
              <SelectContent>
                {ALCANCES_DESC_PROMO.map((valor) => (
                  <SelectItem key={valor} value={valor}>
                    {ETIQUETA_ALCANCE_DESC_PROMO[valor]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-sm text-muted-foreground">
              {modoAlcance === "EXCLUYE"
                ? "Estos ítems no forman parte del descuento."
                : "Estos ítems forman parte del descuento."}
            </p>
          </div>
          {pideMarca || pideRubro ? (
            <div className="flex flex-col gap-2">
              <ModalMicroLabel>Configuraciones</ModalMicroLabel>
              {configs.map((cfg, indice) => (
                <div key={cfg.key} className="flex items-center gap-2">
                  {pideRubro ? (
                    <Select
                      value={cfg.idRubro || undefined}
                      onValueChange={(idRubro) =>
                        setConfigs((prev) =>
                          prev.map((actual) =>
                            actual.key === cfg.key ? { ...actual, idRubro } : actual
                          )
                        )
                      }
                      disabled={saving}
                    >
                      <SelectTrigger className="min-w-0 flex-1" aria-label={`Rubro ${indice + 1}`}>
                        <SelectValue placeholder="RUBRO" />
                      </SelectTrigger>
                      <SelectContent>
                        {rubros.map((rubro) => (
                          <SelectItem key={rubro.id} value={rubro.id}>
                            {rubro.nombre}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : null}
                  {pideMarca ? (
                    <Select
                      value={cfg.idMarca || undefined}
                      onValueChange={(idMarca) =>
                        setConfigs((prev) =>
                          prev.map((actual) =>
                            actual.key === cfg.key ? { ...actual, idMarca } : actual
                          )
                        )
                      }
                      disabled={saving}
                    >
                      <SelectTrigger className="min-w-0 flex-1" aria-label={`Marca ${indice + 1}`}>
                        <SelectValue placeholder="MARCA" />
                      </SelectTrigger>
                      <SelectContent>
                        {marcas.map((marca) => (
                          <SelectItem key={marca.id} value={marca.id}>
                            {marca.nombre}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : null}
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-label="Quitar configuración"
                    disabled={saving || configs.length === 1}
                    onClick={() =>
                      setConfigs((prev) => prev.filter((actual) => actual.key !== cfg.key))
                    }
                  >
                    <Trash2 className="h-4 w-4" aria-hidden />
                  </Button>
                </div>
              ))}
              {configsSinRepetir ? null : (
                <p className="text-sm text-destructive">Hay configuraciones repetidas.</p>
              )}
              <Button
                type="button"
                variant="outline"
                className="self-start"
                disabled={saving || configs.length >= MAX_CONFIGS_DESC_PROMO}
                onClick={() => setConfigs((prev) => [...prev, nuevaFilaConfig()])}
              >
                <Plus aria-hidden />
                Nueva configuración
              </Button>
            </div>
          ) : null}
          {pideItems ? (
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <ModalMicroLabel>
                  {esStock
                    ? "Productos · Costo Nuevo Sin IVA"
                    : modoAlcance === "EXCLUYE"
                      ? "Productos que no entran"
                      : "Productos que entran"}
                </ModalMicroLabel>
                <Button
                  type="button"
                  variant="default"
                  size="icon"
                  className="h-10 w-10"
                  disabled={saving}
                  aria-label="Agregar productos"
                  onClick={() => setAgregarProductosOpen(true)}
                >
                  <Plus className="h-4 w-4" aria-hidden />
                </Button>
              </div>
              <div className="contenedor-tabla-gestion min-h-0 max-h-[min(18rem,40vh)] overflow-auto rounded-md border border-primary">
                <Table variant="compact" className="tabla-gestion-compacta w-full">
                  {esStock ? (
                    <colgroup>
                      <col className="w-[26%]" />
                      <col className="w-[11%]" />
                      <col className="w-[10%]" />
                      <col className="w-[14%]" />
                      <col className="w-[11%]" />
                      <col className="w-[10%]" />
                      <col className="w-[8%]" />
                      <col className="w-[10%]" />
                    </colgroup>
                  ) : (
                    <colgroup>
                      <col className="w-[88%]" />
                      <col className="w-[12%]" />
                    </colgroup>
                  )}
                  <TableHeader>
                    <TableRow>
                      <TableHead>DESCRIPCIÓN</TableHead>
                      {esStock ? (
                        <>
                          <TableHead
                            className="text-center"
                            title="% guardado: costo congelado al cargarlo. Si no, costo vigente."
                          >
                            COSTO BASE
                          </TableHead>
                          <TableHead className="text-center">TIPO</TableHead>
                          <TableHead className="text-center">VALOR</TableHead>
                          <TableHead className="text-center">COSTO NUEVO</TableHead>
                          <TableHead className="text-center">CANT.</TableHead>
                          <TableHead className="text-center">VEND.</TableHead>
                        </>
                      ) : null}
                      <TableHead className="text-center">ACCIONES</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {itemsElegidos.length === 0 ? (
                      <EmptyTableRow
                        colSpan={esStock ? 8 : 2}
                        message="NO HAY PRODUCTOS."
                      />
                    ) : (
                      itemsElegidos.map((producto) => {
                        const etiqueta = producto.descripcion || producto.codTienda;
                        const lote = loteDe(producto.codTienda);
                        const conVendidas = esStock && lote.consumida > 0;
                        return (
                          <TableRow key={producto.codTienda}>
                            <TableCell className="celda-datos min-w-0">
                              <span className="block truncate" title={etiqueta}>
                                {fmtCelda(etiqueta)}
                              </span>
                            </TableCell>
                            {esStock ? (
                              <>
                                <TableCell className="celda-datos text-center tabular-nums">
                                  {fmtCosto(
                                    lote.costoBasePrevio ??
                                      costosActuales[producto.codTienda]
                                  )}
                                </TableCell>
                                <TableCell className="celda-datos p-1">
                                  <Select
                                    value={lote.costoTipo}
                                    onValueChange={(v) => {
                                      if (
                                        !COSTO_TIPOS_DESC_PROMO.includes(
                                          v as CostoTipoDescPromoValor
                                        )
                                      ) {
                                        return;
                                      }
                                      actualizarLote(producto.codTienda, {
                                        costoTipo: v as CostoTipoDescPromoValor,
                                        valorNorm: "",
                                      });
                                    }}
                                    disabled={saving}
                                  >
                                    <SelectTrigger
                                      className="h-8 w-full"
                                      aria-label={`Tipo de costo ${etiqueta}`}
                                    >
                                      <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                      {COSTO_TIPOS_DESC_PROMO.map((tipo) => (
                                        <SelectItem key={tipo} value={tipo}>
                                          {ETIQUETA_COSTO_TIPO_DESC_PROMO[tipo]}
                                        </SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                </TableCell>
                                <TableCell className="celda-datos p-1">
                                  {lote.costoTipo === "PORCENTAJE" ? (
                                    <PorcentajeCentInput
                                      valueNormalized={lote.valorNorm}
                                      onValueNormalizedChange={(next) =>
                                        actualizarLote(producto.codTienda, {
                                          valorNorm: next,
                                        })
                                      }
                                      maxCents={MAX_CENTS_PCT_COSTO}
                                      treatEmptyNormalizedAsBlank
                                      pctSuffixAlwaysVisible
                                      className="h-8"
                                      disabled={saving}
                                      aria-label={`Descuento de costo ${etiqueta}`}
                                    />
                                  ) : (
                                    <MontoArInput
                                      valueNormalized={lote.valorNorm}
                                      onValueNormalizedChange={(next) =>
                                        actualizarLote(producto.codTienda, {
                                          valorNorm: next,
                                        })
                                      }
                                      treatEmptyNormalizedAsBlank
                                      className="h-8"
                                      disabled={saving}
                                      aria-label={`Costo fijo ${etiqueta}`}
                                    />
                                  )}
                                </TableCell>
                                <TableCell className="celda-datos text-center font-semibold tabular-nums">
                                  {fmtCosto(costoNuevoPreview(producto.codTienda))}
                                </TableCell>
                                <TableCell className="celda-datos p-1">
                                  <Input
                                    value={lote.cantidadTexto}
                                    onChange={(e) => {
                                      if (!esBorradorCantidadUnDecimal(e.target.value)) {
                                        return;
                                      }
                                      actualizarLote(producto.codTienda, {
                                        cantidadTexto: e.target.value,
                                      });
                                    }}
                                    inputMode="decimal"
                                    placeholder="CANT."
                                    disabled={saving}
                                    aria-label={`Cantidad ${etiqueta}`}
                                    aria-invalid={
                                      lote.cantidadTexto !== "" &&
                                      cantidadLote(producto.codTienda) == null
                                    }
                                    title={
                                      lote.consumida > 0
                                        ? `Mínimo ${fmtCantidad(lote.consumida)} (ya vendidas).`
                                        : undefined
                                    }
                                    className="h-8 text-center tabular-nums"
                                  />
                                </TableCell>
                                <TableCell className="celda-datos text-center tabular-nums">
                                  {fmtCantidad(lote.consumida)}
                                </TableCell>
                              </>
                            ) : null}
                            <TableCell className="celda-datos celda-datos--accion-relleno-fila p-0">
                              <div
                                className={cn(
                                  TABLE_ROW_CELL_ICON_ACTIONS_FLEX_CLASS,
                                  "justify-center"
                                )}
                              >
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  className={TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS}
                                  disabled={saving || conVendidas}
                                  title={
                                    conVendidas
                                      ? "Ya tiene unidades vendidas: no se puede quitar."
                                      : undefined
                                  }
                                  aria-label={`Quitar ${etiqueta}`}
                                  onClick={() => quitarItem(producto.codTienda)}
                                >
                                  <Trash2
                                    className={TABLE_ROW_ACTION_ICON_CLASS}
                                    aria-hidden
                                  />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })
                    )}
                  </TableBody>
                </Table>
              </div>
            </div>
          ) : null}
        </div>
      </AppModal>
    </Dialog>
    <DescPromoAgregarProductosModal
      key={agregarProductosOpen ? "abierto" : "cerrado"}
      open={agregarProductosOpen}
      onOpenChange={setAgregarProductosOpen}
      productos={productos}
      codigosSeleccionados={codTiendas}
      onConfirm={(nuevos) => {
        setItemsElegidos((prev) => {
          const existentes = new Set(prev.map((p) => p.codTienda));
          const merged = [...prev];
          for (const p of nuevos) {
            if (!existentes.has(p.codTienda)) merged.push(p);
          }
          return merged;
        });
        setAgregarProductosOpen(false);
      }}
    />
    </>
  );
}
