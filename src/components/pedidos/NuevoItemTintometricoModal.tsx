"use client";

import { useEffect, useMemo, useState } from "react";
import { Dialog } from "@/components/ui/dialog";
import AppModal from "@/components/shared/AppModal";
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
} from "@/components/ui/table";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { upsertPedidoTintometricoItemsAction } from "@/actions/pedidos";
import { descripcionPedidoTintometrico } from "@/lib/pedidosTintometrico";
import type { ItemPedidoTintometricoPayload } from "@/services/pedidosEnvio.service";
import type {
  ProveedorTintometrico,
  BaseTintometricaRow,
  SucursalTintometrica,
} from "@/services/tintometrico.service";
import SeleccionarBaseTintometricaModal from "@/components/pedidos/SeleccionarBaseTintometricaModal";
import { cn } from "@/lib/utils";
import {
  TABLE_ROW_ACTION_ICON_CLASS,
  TABLE_ROW_CELL_ICON_ACTIONS_FLEX_CLASS,
  TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS,
  BTN_H10_W_FULL_CLASS,
  CELDA_ACCION_RELLENO_TEXT_RIGHT_CLASS,
  FLEX_COL_GAP_2_CLASS,
  FLEX_COL_GAP_4_CLASS,
  FLEX_ITEMS_CENTER_GAP_2_CLASS,
  TABLE_W_FULL_FIXED_CLASS,
  W_35REM_TEXT_CENTER_CLASS,
} from "@/lib/ui-classes";

export type NuevoItemTintometricoDraft = {
  sucursalCodigo: string;
  proveedorId: string;
  codTintometrico: string;
  base: BaseTintometricaRow;
  cantidad: number;
};

export default function NuevoItemTintometricoModal({
  open,
  onOpenChange,
  proveedores,
  sucursales,
  onAgregar,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  proveedores: ProveedorTintometrico[];
  sucursales: SucursalTintometrica[];
  onAgregar: (draft: NuevoItemTintometricoDraft) => void;
}) {
  const [sucursal, setSucursal] = useState<"" | "guaymallen" | "maipu">("");
  const [proveedorId, setProveedorId] = useState("");
  const [codTintometrico, setCodTintometrico] = useState("");
  const [baseModalOpen, setBaseModalOpen] = useState(false);
  const [bases, setBases] = useState<BaseTintometricaRow[]>([]);
  const [cantPorBaseId, setCantPorBaseId] = useState<Record<string, string>>({});
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    if (!open) return;
    setSucursal("");
    setProveedorId("");
    setCodTintometrico("");
    setBases([]);
    setCantPorBaseId({});
  }, [open]);

  const proveedorSeleccionado = useMemo(
    () => proveedores.find((p) => p.id === proveedorId) ?? null,
    [proveedores, proveedorId]
  );

  const cantidadesValidasPorBase: Record<string, number> = useMemo(() => {
    const out: Record<string, number> = {};
    for (const b of bases) {
      const raw = cantPorBaseId[b.id];
      const n = Number(raw);
      if (Number.isFinite(n) && n > 0) {
        out[b.id] = Math.floor(n);
      }
    }
    return out;
  }, [bases, cantPorBaseId]);

  const codValido = codTintometrico.trim().length > 0;
  const tieneCantidadValida =
    bases.length > 0 && bases.every((b) => (cantidadesValidasPorBase[b.id] ?? 0) > 0);
  const puedeAgregar =
    !!sucursal && !!proveedorId && codValido && bases.length > 0 && tieneCantidadValida;

  async function handleAgregar() {
    if (!puedeAgregar || guardando) return;
    const codigo = codTintometrico.trim();
    const payload = bases
      .map((b) => {
        const cant = cantidadesValidasPorBase[b.id];
        if (!cant || cant <= 0) return null;
        const descripcion = descripcionPedidoTintometrico(b.descripcionTienda, codigo);
        return {
          sucursalCodigo: sucursal,
          proveedorId,
          codTienda: b.codTienda,
          codTintometrico: codigo,
          cantidad: cant,
          descripcion,
          base: b,
        };
      })
      .filter(Boolean) as Array<{
        sucursalCodigo: "guaymallen" | "maipu";
        proveedorId: string;
        codTienda: string;
        codTintometrico: string;
        cantidad: number;
        descripcion: string;
        base: BaseTintometricaRow;
      }>;

    if (payload.length === 0) return;

    setGuardando(true);
    try {
      const result = await upsertPedidoTintometricoItemsAction(
        payload.map(
          ({
            sucursalCodigo,
            proveedorId,
            codTienda,
            codTintometrico,
            cantidad,
            descripcion,
          }) =>
            ({
              sucursalCodigo,
              proveedorId,
              codTienda,
              codTintometrico,
              cantidad,
              descripcion,
            } as ItemPedidoTintometricoPayload)
        )
      );
      if (!result.ok) {
        toast.error(result.error ?? "Error al guardar ítems tintométricos.");
        return;
      }

      payload.forEach(({ sucursalCodigo, proveedorId, base, cantidad }) => {
        onAgregar({
          sucursalCodigo,
          proveedorId,
          codTintometrico: codigo,
          base,
          cantidad,
        });
      });
      toast.success(
        result.data.actualizados === 1
          ? "Se guardó 1 ítem tintométrico."
          : `Se guardaron ${result.data.actualizados} ítems tintométricos.`
      );
      onOpenChange(false);
    } finally {
      setGuardando(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <AppModal
        title="Nuevo Ítem Tintométrico"
        scrollBody={false}
        className="max-w-[46.2rem] max-h-[99vh]"
        bodyClassName={FLEX_COL_GAP_4_CLASS}
        actions={
          <>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="button" onClick={handleAgregar} disabled={!puedeAgregar || guardando}>
              Agregar
            </Button>
          </>
        }
      >
        <div className="grid grid-cols-1 gap-4">
          <Select
            value={sucursal}
            onValueChange={(value) =>
              setSucursal(value === "" ? "" : (value as "guaymallen" | "maipu"))
            }
          >
            <SelectTrigger className={BTN_H10_W_FULL_CLASS} aria-label="Sucursal">
              <SelectValue placeholder="SUCURSAL" />
            </SelectTrigger>
            <SelectContent
              className="select-content-filtro"
              position="popper"
              side="bottom"
              align="start"
            >
              {sucursales.map((s) => (
                <SelectItem key={s.id} value={s.codigo as "guaymallen" | "maipu"}>
                  {s.nombre}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={proveedorId} onValueChange={setProveedorId}>
            <SelectTrigger className={BTN_H10_W_FULL_CLASS} aria-label="Proveedor">
              <SelectValue placeholder="PROVEEDOR" />
            </SelectTrigger>
            <SelectContent
              className="select-content-filtro"
              position="popper"
              side="bottom"
              align="start"
            >
              {proveedores.map((p) => (
                <SelectItem key={p.id} value={p.id}>
                  {`${p.prefijo} - ${p.nombre}`}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <div className={FLEX_ITEMS_CENTER_GAP_2_CLASS}>
            <Input
              value={codTintometrico}
              onChange={(e) => setCodTintometrico(e.target.value)}
              disabled={!proveedorSeleccionado}
              className="h-10"
              placeholder="COD. TINTOMÉTRICO"
              aria-label="Cod. Tintométrico"
            />
            <Button
              type="button"
              variant="primaryIcon"
              size="icon-lg"
              onClick={() => {
                if (!proveedorSeleccionado || !codValido) return;
                setBaseModalOpen(true);
              }}
              aria-label="Seleccionar Base"
              title="Seleccionar Base"
              className="h-10 min-h-10 shrink-0"
            >
              <Plus className="h-4 w-4" />
            </Button>
          </div>

          {bases.length > 0 && codValido && (
            <div className={FLEX_COL_GAP_2_CLASS}>
              <Table variant="compact" className={TABLE_W_FULL_FIXED_CLASS}>
                <TableHeader>
                  <TableRow>
                    <TableHead className={W_35REM_TEXT_CENTER_CLASS}>CANT</TableHead>
                    <TableHead>DESCRIPCIÓN</TableHead>
                    <TableHead className="w-[3rem]" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {bases.map((b) => {
                    const descripcion = descripcionPedidoTintometrico(
                      b.descripcionTienda,
                      codTintometrico
                    );
                    const valor = cantPorBaseId[b.id] ?? "";
                    return (
                      <TableRow key={b.id}>
                        <TableCell className="celda-datos align-middle text-center">
                          <Input
                            type="number"
                            min={1}
                            step={1}
                            value={valor}
                            onChange={(e) => {
                              const value = e.target.value;
                              setCantPorBaseId((prev) => {
                                if (!value) {
                                  const next = { ...prev };
                                  delete next[b.id];
                                  return next;
                                }
                                const n = Number(value);
                                if (!Number.isFinite(n) || n <= 0) return prev;
                                return { ...prev, [b.id]: String(Math.floor(n)) };
                              });
                            }}
                            className="h-7 w-10 px-1 text-center mx-auto"
                            placeholder="0"
                          />
                        </TableCell>
                        <TableCell className="celda-datos text-xs">
                          {descripcion}
                        </TableCell>
                        <TableCell className={CELDA_ACCION_RELLENO_TEXT_RIGHT_CLASS}>
                          <div
                            className={cn(
                              TABLE_ROW_CELL_ICON_ACTIONS_FLEX_CLASS,
                              "justify-end"
                            )}
                          >
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => {
                                setBases((prev) => prev.filter((x) => x.id !== b.id));
                                setCantPorBaseId((prev) => {
                                  const next = { ...prev };
                                  delete next[b.id];
                                  return next;
                                });
                              }}
                              className={TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS}
                              aria-label="Borrar Ítem"
                              title="Borrar Ítem"
                            >
                              <Trash2 className={TABLE_ROW_ACTION_ICON_CLASS} aria-hidden />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </div>

        <SeleccionarBaseTintometricaModal
          open={baseModalOpen}
          onOpenChange={setBaseModalOpen}
          onSeleccionar={(items) => {
            setBases((prev) => {
              const existingIds = new Set(prev.map((b) => b.id));
              const nuevos = items.filter((i) => !existingIds.has(i.base.id)).map((i) => i.base);
              return nuevos.length > 0 ? [...prev, ...nuevos] : prev;
            });
            setCantPorBaseId((prev) => {
              const next = { ...prev };
              for (const item of items) {
                if (!(item.base.id in next) || !next[item.base.id]) {
                  next[item.base.id] = String(item.cantidad);
                }
              }
              return next;
            });
            setBaseModalOpen(false);
          }}
        />
      </AppModal>
    </Dialog>
  );
}

