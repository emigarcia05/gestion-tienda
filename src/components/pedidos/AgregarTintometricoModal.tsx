"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Dialog } from "@/components/ui/dialog";
import AppModal from "@/components/shared/AppModal";
import CodColorTintometricoInput from "@/components/shared/CodColorTintometricoInput";
import FiltroBusquedaInput from "@/components/shared/FiltroBusquedaInput";
import ModalMicroLabel from "@/components/shared/ModalMicroLabel";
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
import { matchByMultiTerm } from "@/lib/busqueda";
import { useFiltrosConBusqueda } from "@/lib/hooks/useFiltrosConBusqueda";
import { getCatalogoAgregarTintometricoAction } from "@/actions/tintometrico";
import { upsertPedidoTintometricoItemsAction } from "@/actions/pedidos";
import { descripcionConCodColor } from "@/lib/codColorTintometrico";
import { aplicarEntradaCodigoFormato, codigoCumpleFormatoCod } from "@/lib/tintometricoFormatoCod";
import type {
  BaseTintometricaCatalogo,
  MarcaTintometricaCatalogo,
  ProveedorTintometrico,
} from "@/services/tintometrico.service";
import {
  BTN_H10_W_FULL_CLASS,
  CELDA_CENTRO_CLASS,
  CELDA_MIN_W_0_TRUNCATE_CLASS,
  CONTENEDOR_TABLA_NO_SCROLL_X_MIN_H_0_FLEX_1_CLASS,
  FLEX_GAP_2_CLASS,
  FLEX_MIN_H_0_FLEX_1_COL_GAP_2_CLASS,
  FLEX_MIN_H_0_FLEX_1_COL_GAP_4_CLASS,
  FLEX_MIN_W_0_COL_GAP_1_CLASS,
  GRID_COLS_2_ITEMS_START_GAP_3_CLASS,
  TABLA_GESTION_W_FULL_FIXED_CLASS,
} from "@/lib/ui-classes";

type Catalogo = {
  proveedores: ProveedorTintometrico[];
  marcas: MarcaTintometricaCatalogo[];
  bases: BaseTintometricaCatalogo[];
};

function descripcionConCodigo(base: string, codigo: string): string {
  return descripcionConCodColor(base, codigo).toUpperCase();
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  sucursal: "" | "guaymallen" | "maipu";
  /** Proveedor del filtro de la página; se preselecciona si es tintométrico. */
  proveedorInicial: string;
  onAgregado: () => void;
}

export default function AgregarTintometricoModal({
  open,
  onOpenChange,
  sucursal,
  proveedorInicial,
  onAgregado,
}: Props) {
  const [catalogo, setCatalogo] = useState<Catalogo | null>(null);
  const [cargando, setCargando] = useState(false);
  const [proveedorId, setProveedorId] = useState("");
  const [idMarca, setIdMarca] = useState("");
  const [codigo, setCodigo] = useState("");
  const [cantPorCod, setCantPorCod] = useState<Record<string, string>>({});
  const [guardando, setGuardando] = useState(false);
  const [qDebounced, setQDebounced] = useState("");
  const { q, setQ, handleQChange, isDebouncing, ref: searchRef } = useFiltrosConBusqueda({
    qActual: qDebounced,
    debounceMs: 300,
    onDebouncedSearch: setQDebounced,
  });

  useEffect(() => {
    if (!open) return;
    queueMicrotask(() => {
      setIdMarca("");
      setCodigo("");
      setCantPorCod({});
      setQ("");
      setQDebounced("");
    });
    if (catalogo) {
      queueMicrotask(() =>
        setProveedorId(catalogo.proveedores.some((p) => p.id === proveedorInicial) ? proveedorInicial : "")
      );
      return;
    }
    let cancelado = false;
    queueMicrotask(() => setCargando(true));
    void getCatalogoAgregarTintometricoAction().then((res) => {
      if (cancelado) return;
      setCargando(false);
      if (!res.ok) {
        toast.error(res.error ?? "Error al cargar el catálogo tintométrico.");
        return;
      }
      setCatalogo(res.data);
      setProveedorId(res.data.proveedores.some((p) => p.id === proveedorInicial) ? proveedorInicial : "");
    });
    return () => {
      cancelado = true;
    };
  }, [open, catalogo, proveedorInicial, setQ]);

  const marca = useMemo(
    () => catalogo?.marcas.find((m) => m.idMarca === idMarca) ?? null,
    [catalogo, idMarca]
  );
  const basesMarca = useMemo(() => (catalogo && idMarca ? catalogo.bases : []), [catalogo, idMarca]);
  const basesFiltradas = useMemo(() => {
    if (!qDebounced.trim()) return basesMarca;
    return basesMarca.filter((b) => matchByMultiTerm([b.descripcionTienda], qDebounced));
  }, [basesMarca, qDebounced]);

  const codigoTrim = codigo.trim();
  const formatoCod = marca?.formatoCod ?? null;
  const codigoValido =
    codigoTrim.length > 0 && (formatoCod === null || codigoCumpleFormatoCod(codigoTrim, formatoCod));
  const cantidades = basesMarca
    .map((b) => ({ base: b, cant: Number.parseInt(cantPorCod[b.codTienda] ?? "", 10) }))
    .filter((x) => Number.isFinite(x.cant) && x.cant > 0);

  const puedeAgregar =
    !!sucursal && !!proveedorId && !!marca && codigoValido && cantidades.length > 0 && !guardando;

  async function handleAgregar() {
    if (!puedeAgregar || !sucursal) return;
    setGuardando(true);
    try {
      const res = await upsertPedidoTintometricoItemsAction(
        cantidades.map(({ base, cant }) => ({
          sucursalCodigo: sucursal,
          proveedorId,
          codTienda: base.codTienda,
          codTintometrico: codigoTrim,
          codColorIdMarca: idMarca,
          cantidad: cant,
          descripcion: descripcionConCodigo(base.descripcionTienda, codigoTrim),
        }))
      );
      if (!res.ok) {
        toast.error(res.error ?? "Error al guardar el tintométrico.");
        return;
      }
      toast.success(
        res.data.actualizados === 1
          ? "Se agregó 1 ítem tintométrico."
          : `Se agregaron ${res.data.actualizados} ítems tintométricos.`
      );
      onOpenChange(false);
      onAgregado();
    } finally {
      setGuardando(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <AppModal
        title="Agregar Tintométrico"
        size="lg"
        scrollBody={false}
        className="h-[85vh]"
        bodyClassName={FLEX_MIN_H_0_FLEX_1_COL_GAP_4_CLASS}
        actions={
          <div className={FLEX_GAP_2_CLASS}>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="button" onClick={handleAgregar} disabled={!puedeAgregar}>
              {guardando ? "Guardando..." : "Agregar"}
            </Button>
          </div>
        }
      >
        <div className={FLEX_MIN_W_0_COL_GAP_1_CLASS}>
          <ModalMicroLabel>PROVEEDOR</ModalMicroLabel>
          <Select value={proveedorId} onValueChange={setProveedorId} disabled={cargando || !catalogo}>
            <SelectTrigger className={BTN_H10_W_FULL_CLASS} aria-label="Proveedor">
              <SelectValue placeholder={cargando ? "Cargando..." : "PROVEEDOR"} />
            </SelectTrigger>
            <SelectContent position="popper" side="bottom" align="start">
              {(catalogo?.proveedores ?? []).map((p) => (
                <SelectItem key={p.id} value={p.id}>
                  {p.prefijo ? `${p.prefijo} - ${p.nombre}` : p.nombre}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className={GRID_COLS_2_ITEMS_START_GAP_3_CLASS}>
          <div className={FLEX_MIN_W_0_COL_GAP_1_CLASS}>
            <ModalMicroLabel>COD. COLOR (MARCA)</ModalMicroLabel>
            <Select
              value={idMarca}
              onValueChange={(v) => {
                setIdMarca(v);
                setCantPorCod({});
                setQ("");
                setQDebounced("");
                const nextMarca = catalogo?.marcas.find((m) => m.idMarca === v);
                setCodigo(aplicarEntradaCodigoFormato(nextMarca?.formatoCod ?? null, "").value);
              }}
              disabled={!catalogo}
            >
              <SelectTrigger className={BTN_H10_W_FULL_CLASS} aria-label="Marca">
                <SelectValue placeholder="MARCA" />
              </SelectTrigger>
              <SelectContent position="popper" side="bottom" align="start">
                {(catalogo?.marcas ?? []).map((m) => (
                  <SelectItem key={m.idMarca} value={m.idMarca}>
                    {m.nombre}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className={FLEX_MIN_W_0_COL_GAP_1_CLASS}>
            <ModalMicroLabel>COD. COLOR</ModalMicroLabel>
            <CodColorTintometricoInput
              key={idMarca}
              formatoCod={formatoCod}
              value={codigo}
              onChange={setCodigo}
              disabled={!marca}
            />
          </div>
        </div>

        <div className={FLEX_MIN_H_0_FLEX_1_COL_GAP_2_CLASS}>
          <FiltroBusquedaInput
            id="agregar-tintometrico-filtro-descripcion"
            placeholder="BUSCAR POR DESCRIPCIÓN..."
            value={q}
            onChange={handleQChange}
            isDebouncing={isDebouncing}
            inputRef={searchRef}
            disabled={!marca}
          />
          <div className={CONTENEDOR_TABLA_NO_SCROLL_X_MIN_H_0_FLEX_1_CLASS}>
            <Table variant="compact" scrollX={false} className={TABLA_GESTION_W_FULL_FIXED_CLASS}>
              <colgroup>
                <col style={{ width: "82%" }} />
                <col style={{ width: "18%" }} />
              </colgroup>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="min-w-0">DESCRIPCIÓN</TableHead>
                  <TableHead className="text-center">CANT. A PEDIR</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {basesMarca.length === 0 ? (
                  <EmptyTableRow
                    colSpan={2}
                    message={marca ? "No hay ítems tintométricos." : "Elegí la marca del código para ver los ítems."}
                  />
                ) : basesFiltradas.length === 0 ? (
                  <EmptyTableRow colSpan={2} message="Sin resultados." />
                ) : (
                  basesFiltradas.map((b) => (
                    <TableRow key={b.codTienda}>
                      <TableCell className={CELDA_MIN_W_0_TRUNCATE_CLASS} title={b.descripcionTienda}>
                        {descripcionConCodigo(b.descripcionTienda, codigoValido ? codigoTrim : "")}
                      </TableCell>
                      <TableCell className={CELDA_CENTRO_CLASS}>
                        <Input
                          inputMode="numeric"
                          value={cantPorCod[b.codTienda] ?? ""}
                          placeholder="0"
                          onChange={(e) =>
                            setCantPorCod((prev) => ({
                              ...prev,
                              [b.codTienda]: e.target.value.replace(/\D/g, ""),
                            }))
                          }
                          className="mx-auto h-7 w-16 px-1 text-center tabular-nums"
                          aria-label={`Cantidad ${b.descripcionTienda}`}
                        />
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </div>
      </AppModal>
    </Dialog>
  );
}
