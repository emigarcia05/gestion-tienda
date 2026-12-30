"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Link2, Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import ModalSiNoChoice from "@/components/shared/ModalSiNoChoice";
import MontoArInput from "@/components/shared/MontoArInput";
import { TableEmptyState } from "@/components/shared/TableEmptyState";
import SeleccionarProductoModal, {
  type ProductoConProveedor,
} from "@/components/tienda/SeleccionarProductoModal";
import SeleccionarComponenteCompuestoModal from "@/components/tienda/SeleccionarComponenteCompuestoModal";
import TablaComponentesCompuesto from "@/components/tienda/TablaComponentesCompuesto";
import { useProductoCompuestoTienda } from "@/lib/hooks/useProductoCompuestoTienda";
import { setProductoPropioTiendaAction } from "@/actions/tienda";
import {
  desvincularProducto,
  establecerCostoListaTiendaAction,
  establecerCostoManualTiendaAction,
  getVinculos,
  vincularProductos,
} from "@/actions/vinculos";
import {
  calcPxBaseVinculosTienda,
  labelVariacionVsBase,
  ordenarFilasVinculosTienda,
  type ProductoVinculoTienda,
} from "@/lib/vinculosTiendaUi";
import { fmtPrecio } from "@/lib/format";
import {
  BLOCK_TRUNCATE_TEXT_XS_CLASS,
  CELDA_CENTRO_CLASS,
  CELDA_DATOS_MIN_W_0_CLASS,
  CELDA_NUMERO_CENTRO_CLASS,
  CHECKBOX_H4_ACCENT_PRIMARY_CLASS,
  FLEX_COL_GAP_3_CLASS,
  FLEX_ITEMS_CENTER_JUSTIFY_CENTER_GAP_2_PY_3_XS_MUTED_CLASS,
  GRID_COLS_2_GAP_3_CLASS,
  INVISIBLE_POINTER_EVENTS_NONE_CLASS,
  LOADER_H4_SPIN_CLASS,
  SUB_ROW_ICON_BTN_CLASS,
  TABLE_W_FULL_FIXED_CLASS,
  TEXT_CENTER_SM_MUTED_CLASS,
  TEXT_SM_FONT_MEDIUM_UPPER_FOREGROUND_CLASS,
  VARIACION_COSTO_NEUTRA_TEXT_XS_CLASS,
  W_14_TEXT_CENTER_CLASS,
  W_20_TEXT_CENTER_CLASS,
  W_28_TEXT_CENTER_CLASS,
} from "@/lib/ui-classes";
import { cn } from "@/lib/utils";

function TextoVariacion({ px, pxBase, esBase }: { px: number; pxBase: number | null; esBase: boolean }) {
  if (esBase) return <span className={VARIACION_COSTO_NEUTRA_TEXT_XS_CLASS}>0%</span>;
  const v = labelVariacionVsBase(px, pxBase);
  const clase =
    v.kind === "up"
      ? "variacion-costo--positiva"
      : v.kind === "down"
        ? "variacion-costo--negativa"
        : "variacion-costo--neutra";
  return (
    <span className={cn(clase, "text-xs")} title={v.title}>
      {v.text}
    </span>
  );
}

function costoManualANormalizado(costo: number | null): string {
  return costo == null ? "" : costo.toFixed(2);
}

/**
 * Editar producto · TIPO DE PRODUCTO Y COSTO. Fila PROD. PROPIO | PROD. COMPUESTO (solo si es propio)
 * y un botón: **Vincular Cx Proveedor** o, si es compuesto, **Adherir Productos** (componentes).
 * CX COMPRA = proveedor elegido en la columna CX (con un único vínculo se toma por defecto); sin
 * vínculos (PROD. PROPIO o sin vincular) = COSTO MANUAL; compuesto = costo de sus componentes.
 * Cada cambio se guarda al instante.
 */
export default function VinculosCostoProductoTienda({
  codTienda,
  descripcion,
  marca,
  rubro,
  subRubro,
  prefijoProveedor,
  esProductoPropioInicial,
  esProductoCompuestoInicial,
  puedeVincular,
  puedeEditarCosto,
}: {
  codTienda: string;
  descripcion: string;
  marca: string | null;
  rubro: string | null;
  subRubro: string | null;
  prefijoProveedor: string | null;
  esProductoPropioInicial: boolean;
  esProductoCompuestoInicial: boolean;
  puedeVincular: boolean;
  puedeEditarCosto: boolean;
}) {
  const router = useRouter();
  const [cargando, setCargando] = useState(true);
  const [vinculados, setVinculados] = useState<ProductoVinculoTienda[]>([]);
  const [codExtBase, setCodExtBase] = useState<string | null>(null);
  const [costoManual, setCostoManual] = useState("");
  const [costoManualGuardado, setCostoManualGuardado] = useState("");
  const [esPropio, setEsPropio] = useState(esProductoPropioInicial);
  const [selectorAbierto, setSelectorAbierto] = useState(false);
  const [recarga, setRecarga] = useState(0);
  const [isPending, startTransition] = useTransition();
  const compuesto = useProductoCompuestoTienda({
    codTienda,
    esCompuestoInicial: esProductoCompuestoInicial,
    puedeEditar: puedeEditarCosto,
    onCompuestoChange: () => setRecarga((n) => n + 1),
  });
  const esCompuesto = compuesto.esCompuesto;

  useEffect(() => {
    let activo = true;
    void getVinculos(codTienda).then((result) => {
      if (!activo) return;
      if (result.success) {
        setVinculados(result.data.productos as ProductoVinculoTienda[]);
        setCodExtBase(result.data.costoCompraCodExt);
        const manual = costoManualANormalizado(result.data.costoManual);
        setCostoManual(manual);
        setCostoManualGuardado(manual);
        setEsPropio(result.data.esProductoPropio);
      } else {
        toast.error(result.error);
      }
      setCargando(false);
    });
    return () => {
      activo = false;
    };
  }, [codTienda, recarga]);

  const filas = useMemo(
    () => ordenarFilasVinculosTienda(vinculados, prefijoProveedor ?? ""),
    [vinculados, prefijoProveedor]
  );
  const pxBase = calcPxBaseVinculosTienda(filas, codExtBase);
  const filaBase = filas.find((f) => f.producto.codigoExterno === codExtBase) ?? null;
  const usaCostoManual = esPropio || filas.length === 0;
  const faltaElegirCx = !usaCostoManual && !filaBase;

  function terminar(mensaje: string) {
    toast.success(mensaje);
    setRecarga((n) => n + 1);
    router.refresh();
  }

  function cambiarPropio(siguiente: boolean) {
    startTransition(async () => {
      const res = await setProductoPropioTiendaAction({ codTienda, esProductoPropio: siguiente });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      setEsPropio(res.data.esProductoPropio);
      terminar(res.data.esProductoPropio ? "Marcado como producto propio." : "Ya no es producto propio.");
    });
  }

  async function vincular(productos: ProductoConProveedor[]) {
    const res = await vincularProductos(
      codTienda,
      productos.map((p) => p.id)
    );
    if (!res.ok) {
      toast.error(res.error);
      throw new Error(res.error);
    }
    setSelectorAbierto(false);
    const detalle =
      productos.length === 1
        ? `Vinculado: ${productos[0].codigoExterno}`
        : `${productos.length} vínculos guardados.`;
    terminar(detalle);
  }

  function desvincular(producto: ProductoVinculoTienda) {
    startTransition(async () => {
      const res = await desvincularProducto(codTienda, producto.id);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      terminar(`Desvinculado: ${producto.codigoExterno}`);
    });
  }

  function elegirCx(producto: ProductoVinculoTienda) {
    if (codExtBase === producto.codigoExterno) return;
    startTransition(async () => {
      const res = await establecerCostoListaTiendaAction(codTienda, producto.codigoExterno);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      setCodExtBase(producto.codigoExterno);
      router.refresh();
    });
  }

  function guardarCostoManual() {
    if (costoManual === costoManualGuardado) return;
    const costo = costoManual.trim() === "" ? null : Number(costoManual);
    startTransition(async () => {
      const res = await establecerCostoManualTiendaAction({ codTienda, costo });
      if (!res.ok) {
        toast.error(res.error);
        setCostoManual(costoManualGuardado);
        return;
      }
      setCostoManualGuardado(costoManual);
      toast.success("Costo manual guardado.");
      router.refresh();
    });
  }

  return (
    <div className={FLEX_COL_GAP_3_CLASS}>
      <div className={cn(GRID_COLS_2_GAP_3_CLASS, "items-center")}>
        <ModalSiNoChoice
          label="PROD. PROPIO"
          value={esPropio}
          onChange={cambiarPropio}
          disabled={!puedeVincular || isPending || cargando || esCompuesto}
        />
        {esPropio ? (
          <ModalSiNoChoice
            label="PROD. COMPUESTO"
            value={esCompuesto}
            onChange={compuesto.cambiarCompuesto}
            disabled={compuesto.bloqueado || (!esCompuesto && compuesto.esComponenteDe > 0)}
          />
        ) : (
          <div className={INVISIBLE_POINTER_EVENTS_NONE_CLASS} aria-hidden>
            <ModalSiNoChoice label="PROD. COMPUESTO" value={false} onChange={() => undefined} disabled />
          </div>
        )}
      </div>
      {esCompuesto ? (
        <Button
          type="button"
          variant="default"
          className="w-full gap-2"
          disabled={compuesto.bloqueado}
          onClick={() => compuesto.setSelectorAbierto(true)}
        >
          <Plus aria-hidden />
          Adherir Productos
        </Button>
      ) : (
        <Button
          type="button"
          variant="default"
          className="w-full gap-2"
          disabled={!puedeVincular || esPropio || isPending || cargando}
          onClick={() => setSelectorAbierto(true)}
        >
          <Link2 aria-hidden />
          Vincular Cx Proveedor
        </Button>
      )}
      {esPropio && !esCompuesto && compuesto.esComponenteDe > 0 ? (
        <p className={TEXT_CENTER_SM_MUTED_CLASS}>
          Es componente de {compuesto.esComponenteDe} producto(s) compuesto(s): no puede ser compuesto.
        </p>
      ) : null}
      {esCompuesto ? (
        <TablaComponentesCompuesto
          filas={compuesto.filas}
          cargando={compuesto.cargando}
          bloqueado={compuesto.bloqueado}
          puedeQuitar={puedeEditarCosto}
          onCantidadChange={compuesto.editarCantidad}
          onCantidadBlur={compuesto.confirmarCantidad}
          onQuitar={compuesto.quitar}
        />
      ) : usaCostoManual && !cargando ? (
        <div className={cn(GRID_COLS_2_GAP_3_CLASS, "items-center")}>
          <label htmlFor={`costo-manual-${codTienda}`} className={TEXT_SM_FONT_MEDIUM_UPPER_FOREGROUND_CLASS}>
            COSTO MANUAL
          </label>
          <div onBlur={guardarCostoManual}>
            <MontoArInput
              id={`costo-manual-${codTienda}`}
              valueNormalized={costoManual}
              onValueNormalizedChange={setCostoManual}
              treatEmptyNormalizedAsBlank
              placeholder="—"
              disabled={!puedeEditarCosto || isPending}
            />
          </div>
        </div>
      ) : null}
      {esCompuesto ? null : esPropio ? (
        <p className={TEXT_CENTER_SM_MUTED_CLASS}>
          Producto propio TiendaColor: sin vínculos con proveedores.
        </p>
      ) : (
        <>
          <Table variant="compact" scrollX={false} className={TABLE_W_FULL_FIXED_CLASS}>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="w-16 text-center">PROV.</TableHead>
                <TableHead>DESCRIPCIÓN</TableHead>
                <TableHead className={W_28_TEXT_CENTER_CLASS}>COSTO</TableHead>
                <TableHead className={W_20_TEXT_CENTER_CLASS}>VAR.</TableHead>
                <TableHead className={cn("w-16 text-center", faltaElegirCx && "text-destructive")}>CX</TableHead>
                <TableHead className={W_14_TEXT_CENTER_CLASS} aria-label="Desvincular" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {cargando ? (
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={6}>
                    <div className={FLEX_ITEMS_CENTER_JUSTIFY_CENTER_GAP_2_PY_3_XS_MUTED_CLASS}>
                      <Loader2 className={LOADER_H4_SPIN_CLASS} aria-hidden />
                      Cargando vínculos...
                    </div>
                  </TableCell>
                </TableRow>
              ) : filas.length === 0 ? (
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={6}>
                    <TableEmptyState message="SIN VÍNCULOS CON PROVEEDORES." placement="panel" />
                  </TableCell>
                </TableRow>
              ) : (
                filas.map(({ producto, px }) => {
                  const esBase = codExtBase === producto.codigoExterno;
                  return (
                    <TableRow key={producto.id}>
                      <TableCell className="celda-datos celda-mono text-center text-xs font-medium">
                        {producto.proveedor.prefijo}
                      </TableCell>
                      <TableCell className={CELDA_DATOS_MIN_W_0_CLASS}>
                        <span className={BLOCK_TRUNCATE_TEXT_XS_CLASS} title={producto.descripcion}>
                          {producto.descripcion}
                        </span>
                      </TableCell>
                      <TableCell className={CELDA_NUMERO_CENTRO_CLASS}>
                        ${fmtPrecio(px)}
                      </TableCell>
                      <TableCell className={CELDA_CENTRO_CLASS}>
                        <TextoVariacion px={px} pxBase={pxBase} esBase={esBase} />
                      </TableCell>
                      <TableCell className={CELDA_CENTRO_CLASS}>
                        <input
                          type="radio"
                          name={`cx-compra-${codTienda}`}
                          checked={esBase}
                          onChange={() => elegirCx(producto)}
                          disabled={!puedeEditarCosto || isPending}
                          className={CHECKBOX_H4_ACCENT_PRIMARY_CLASS}
                          aria-label={`Usar ${producto.proveedor.prefijo} como CX COMPRA`}
                        />
                      </TableCell>
                      <TableCell className="text-center">
                        {puedeVincular ? (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className={SUB_ROW_ICON_BTN_CLASS}
                            aria-label={`Desvincular ${producto.proveedor.prefijo}`}
                            disabled={isPending}
                            onClick={() => desvincular(producto)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        ) : null}
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </>
      )}
      <SeleccionarProductoModal
        open={selectorAbierto}
        onClose={() => setSelectorAbierto(false)}
        onSeleccionar={vincular}
        excluirItemTiendaId={codTienda}
        idsProveedoresYaVinculados={vinculados.map((p) => p.proveedorId)}
        itemDescripcion={descripcion}
        marca={marca}
        rubro={rubro}
        subRubro={subRubro}
      />
      {compuesto.selectorAbierto ? (
        <SeleccionarComponenteCompuestoModal
          codTienda={codTienda}
          excluir={compuesto.filas.map((f) => f.codTienda)}
          onSeleccionar={compuesto.agregar}
          onClose={() => compuesto.setSelectorAbierto(false)}
        />
      ) : null}
    </div>
  );
}
