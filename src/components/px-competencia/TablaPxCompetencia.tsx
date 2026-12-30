"use client";

import { Fragment, useState } from "react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { ChevronDown, ChevronUp, Link2, RefreshCw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  EmptyTableRow,
} from "@/components/ui/table";
import CeldaDifPct from "@/components/shared/CeldaDifPct";
import ColgroupAnchosPct from "@/components/shared/ColgroupAnchosPct";
import AsociarUrlsCompetenciaModal from "@/components/precios-competencia/AsociarUrlsCompetenciaModal";
import {
  PxCompetenciaDetalleFilas,
  PxCompetenciaDetalleVacio,
} from "@/components/px-competencia/PxCompetenciaDetalleFilas";
import { relevarUrlsProductoCompetenciaAction } from "@/actions/competenciaPrecios";
import { quitarProductoComparacionAction } from "@/actions/comparacionCompetencia";
import type { ItemPxCompetenciaTabla } from "@/lib/pxCompetencia";
import { vinculosArrayToRecord, productoTieneVinculosRelevables } from "@/lib/pxCompetenciaVinculos";
import type { CompetenciaParaCliente } from "@/services/competencia.service";
import { fmtPrecio } from "@/lib/format";
import {
  TABLE_ROW_ACTION_ICON_CLASS,
  TABLE_ROW_CELL_ICON_ACTIONS_FLEX_CLASS,
  TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS,
  BLOCK_TRUNCATE_CLASS,
  CELDA_ACCION_DIVIDER_CLASS,
  CELDA_MAX_W_0_CLASS,
  TABLA_BLOQUE_SECUNDARIO_HEAD_CENTER_CLASS,
  TEXT_CENTER_TABLA_BLOQUE_HEAD_CLASS,
  CELDA_TABULAR_CENTRO_BLOQUE_DIVIDER_CLASS,
  CELDA_CENTRO_BLOQUE_SECUNDARIO_CELL_CLASS,
} from "@/lib/ui-classes";

const COL_COUNT = 4;
const COL_WIDTHS = [46, 18, 18, 18] as const;
const MENSAJE_SIN_RESULTADOS =
  "No hay productos en comparación. Usá Prod. Comparar para agregar ítems.";

function FilaPxListas({
  item,
  puedeEditarEnlaces,
  puedeQuitarComparacion,
  isPending,
  expandido,
  onToggleDetalle,
  onAsociarUrls,
  onRelevarUrls,
  onQuitarComparacion,
  relevandoCodTienda,
  quitandoCodTienda,
}: {
  item: ItemPxCompetenciaTabla;
  puedeEditarEnlaces: boolean;
  puedeQuitarComparacion: boolean;
  isPending: boolean;
  expandido: boolean;
  onToggleDetalle: () => void;
  onAsociarUrls: () => void;
  onRelevarUrls: () => void;
  onQuitarComparacion: () => void;
  relevandoCodTienda: string | null;
  quitandoCodTienda: string | null;
}) {
  const detalle = item.competidoresPrecioDetalle;
  const fallos = item.competidoresFalloDetalle;
  const filasDetalle = detalle.length + fallos.length;
  const vinculosPorCompetencia = vinculosArrayToRecord(item.vinculosCompetencia);
  const puedeRelevarUrls = productoTieneVinculosRelevables(item.vinculosCompetencia);

  return (
    <Fragment>
      <TableRow>
        <TableCell className={CELDA_MAX_W_0_CLASS}>
          <span className={BLOCK_TRUNCATE_CLASS} title={item.descripcion}>
            {item.descripcion}
          </span>
        </TableCell>
        <TableCell className={CELDA_TABULAR_CENTRO_BLOQUE_DIVIDER_CLASS}>
          {item.pxPromedio != null ? fmtPrecio(item.pxPromedio) : "—"}
        </TableCell>
        <TableCell className={CELDA_CENTRO_BLOQUE_SECUNDARIO_CELL_CLASS}>
          <CeldaDifPct pct={item.difPctTiendaVsPromedio} />
        </TableCell>
        <TableCell className={CELDA_ACCION_DIVIDER_CLASS}>
          <div className={TABLE_ROW_CELL_ICON_ACTIONS_FLEX_CLASS}>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className={TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS}
              aria-label={expandido ? "Ocultar detalle" : "Ver detalle"}
              aria-expanded={expandido}
              onClick={onToggleDetalle}
            >
              {expandido ? (
                <ChevronUp className={TABLE_ROW_ACTION_ICON_CLASS} aria-hidden />
              ) : (
                <ChevronDown className={TABLE_ROW_ACTION_ICON_CLASS} aria-hidden />
              )}
            </Button>
            {puedeEditarEnlaces ? (
              <>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className={TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS}
                  aria-label="Asociar URL"
                  onClick={onAsociarUrls}
                >
                  <Link2 className={TABLE_ROW_ACTION_ICON_CLASS} aria-hidden />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  disabled={
                    !puedeRelevarUrls || isPending || relevandoCodTienda !== null
                  }
                  className={TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS}
                  aria-label="Relevar URLs asociadas"
                  title={
                    puedeRelevarUrls
                      ? "Relevar URLs asociadas"
                      : "No hay URLs asociadas para relevar"
                  }
                  onClick={onRelevarUrls}
                >
                  <RefreshCw
                    className={
                      relevandoCodTienda === item.codItem ? "animate-spin" : ""
                    }
                    aria-hidden
                  />
                </Button>
              </>
            ) : null}
            {puedeQuitarComparacion ? (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                disabled={isPending || quitandoCodTienda !== null}
                className={TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS}
                aria-label="Quitar de comparación"
                title="Quitar de comparación"
                onClick={onQuitarComparacion}
              >
                <Trash2 className={TABLE_ROW_ACTION_ICON_CLASS} aria-hidden />
              </Button>
            ) : null}
          </div>
        </TableCell>
      </TableRow>
      {expandido && filasDetalle === 0 ? (
        <PxCompetenciaDetalleVacio codTienda={item.codItem} />
      ) : null}
      {expandido ? (
        <PxCompetenciaDetalleFilas
          codTienda={item.codItem}
          detalle={detalle}
          fallos={fallos}
          vinculosPorCompetencia={vinculosPorCompetencia}
        />
      ) : null}
    </Fragment>
  );
}

export default function TablaPxCompetencia({
  items,
  competencias,
  puedeEditarEnlaces,
  puedeQuitarComparacion,
}: {
  items: ItemPxCompetenciaTabla[];
  competencias: CompetenciaParaCliente[];
  puedeEditarEnlaces: boolean;
  puedeQuitarComparacion: boolean;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [expandidos, setExpandidos] = useState<Set<string>>(() => new Set());
  const [relevandoCodTienda, setRelevandoCodTienda] = useState<string | null>(null);
  const [quitandoCodTienda, setQuitandoCodTienda] = useState<string | null>(null);
  const [asociarFila, setAsociarFila] = useState<{
    codTienda: string;
    descripcion: string;
    vinculosPorCompetencia: ReturnType<typeof vinculosArrayToRecord>;
  } | null>(null);

  function toggleDetalle(codTienda: string) {
    setExpandidos((prev) => {
      const next = new Set(prev);
      if (next.has(codTienda)) next.delete(codTienda);
      else next.add(codTienda);
      return next;
    });
  }

  function relevarUrlsProducto(codTienda: string) {
    setRelevandoCodTienda(codTienda);
    startTransition(async () => {
      try {
        const res = await relevarUrlsProductoCompetenciaAction({ codTienda });
        if (!res.ok) {
          toast.error(res.error);
          return;
        }
        const { procesados, encontrados, vacios, errores } = res.data;
        const erroresTxt = errores > 0 ? `, ${errores} con error` : "";
        toast.success(
          `${procesados} competidor${procesados !== 1 ? "es" : ""}: ${encontrados} con precio, ${vacios} sin precio${erroresTxt}.`
        );
        router.refresh();
      } finally {
        setRelevandoCodTienda(null);
      }
    });
  }

  function quitarDeComparacion(codTienda: string) {
    setQuitandoCodTienda(codTienda);
    startTransition(async () => {
      try {
        const res = await quitarProductoComparacionAction({ codTienda });
        if (!res.ok) {
          toast.error(res.error);
          return;
        }
        toast.success("Producto quitado de comparación.");
        router.refresh();
      } finally {
        setQuitandoCodTienda(null);
      }
    });
  }

  return (
    <>
      <Table variant="compact" scrollX={false} className="tabla-px-competencia-listado">
        <ColgroupAnchosPct anchos={COL_WIDTHS} />
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead>DESCRIPCIÓN</TableHead>
            <TableHead className={TABLA_BLOQUE_SECUNDARIO_HEAD_CENTER_CLASS}>
              PX PROMEDIO
            </TableHead>
            <TableHead className={TEXT_CENTER_TABLA_BLOQUE_HEAD_CLASS}>
              DIF TIENDA
            </TableHead>
            <TableHead className={TABLA_BLOQUE_SECUNDARIO_HEAD_CENTER_CLASS}>
              ACCIONES
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.length === 0 ? (
            <EmptyTableRow colSpan={COL_COUNT} message={MENSAJE_SIN_RESULTADOS} />
          ) : (
            items.map((item) => (
              <FilaPxListas
                key={item.id}
                item={item}
                puedeEditarEnlaces={puedeEditarEnlaces}
                puedeQuitarComparacion={puedeQuitarComparacion}
                isPending={isPending}
                expandido={expandidos.has(item.codItem)}
                onToggleDetalle={() => toggleDetalle(item.codItem)}
                onAsociarUrls={() =>
                  setAsociarFila({
                    codTienda: item.codItem,
                    descripcion: item.descripcion,
                    vinculosPorCompetencia: vinculosArrayToRecord(item.vinculosCompetencia),
                  })
                }
                onRelevarUrls={() => relevarUrlsProducto(item.codItem)}
                onQuitarComparacion={() => quitarDeComparacion(item.codItem)}
                relevandoCodTienda={relevandoCodTienda}
                quitandoCodTienda={quitandoCodTienda}
              />
            ))
          )}
        </TableBody>
      </Table>
      {asociarFila ? (
        <AsociarUrlsCompetenciaModal
          open={!!asociarFila}
          onOpenChange={(o) => !o && setAsociarFila(null)}
          codTienda={asociarFila.codTienda}
          descripcion={asociarFila.descripcion}
          competencias={competencias}
          vinculosPorCompetencia={asociarFila.vinculosPorCompetencia}
          puedeEditar={puedeEditarEnlaces}
          onGuardado={() => {
            setAsociarFila(null);
            router.refresh();
          }}
          onVinculosActualizados={() => router.refresh()}
        />
      ) : null}
    </>
  );
}
