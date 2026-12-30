"use client";

import { useState, useCallback, useRef, useMemo } from "react";
import { useFiltrosConBusqueda } from "@/lib/hooks/useFiltrosConBusqueda";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  FileText,
  Upload,
  Loader2,
  ArrowRight,
  Search,
  X,
  ChevronLeft,
  ChevronRight,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogTrigger } from "@/components/ui/dialog";
import AppModal from "@/components/shared/AppModal";
import EnteroStepperInput from "@/components/shared/EnteroStepperInput";
import FiltroBusquedaInput from "@/components/shared/FiltroBusquedaInput";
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
import { TableEmptyState } from "@/components/shared/TableEmptyState";
import { cn } from "@/lib/utils";
import { fmtPrecio } from "@/lib/format";
import { etiquetaProveedorConPrefijo } from "@/lib/proveedorEtiqueta";
import { matchByMultiTerm } from "@/lib/busqueda";
import { SELECT_TRIGGER_FILTER_CLASS } from "@/components/FilterBar";
import type { FilaPdfMatrizNormalizadaDto } from "@/lib/validations/parseListaPreciosPdfMatriz";
import { PAGINA_INICIO_PDF_MATRIZ_DEFAULT } from "@/lib/validations/parseListaPreciosPdfMatriz";
import {
  aplicarImportListaPdfAction,
  guardarVinculoListaPdfAction,
  previsualizarImportListaPdfAction,
} from "@/actions/prodPreciosRex";
import { eliminarListaPrecioAction } from "@/actions/listaPrecios";

import {
  TABLE_ROW_ACTION_ICON_CLASS,
  TABLE_ROW_CELL_ICON_ACTIONS_FLEX_CLASS,
  TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS,
  CELDA_NUMERO_CENTRO_CLASS,
  BLOCK_TRUNCATE_TEXT_XS_CLASS,
  BTN_PRIMARIO_GESTION_GAP_2_SHRINK_0_CLASS,
  CELDA_ACCION_RELLENO_P0_CLASS,
  CELDA_CENTRO_CLASS,
  CELDA_CENTRO_TEXT_XS_CLASS,
  CELDA_DATOS_MIN_W_0_CLASS,
  FONT_MEDIUM_FOREGROUND_CLASS,
  INPUT_FILTRO_W_FULL_CLASS,
  LOADER_H4_SPIN_CLASS,
  MAX_W_FULL_MIN_W_0_CLASS,
  MODAL_FOOTER_ACTIONS_CLASS,
  SPACE_Y_3_PT_2_MIN_W_0_OVERFLOW_HIDDEN_CLASS,
  TABLE_W_FULL_FIXED_CLASS,
  TEXT_SM_DESTRUCTIVE_CLASS,
  TEXT_SM_FONT_MEDIUM_FOREGROUND_CLASS,
  TEXT_SM_MUTED_CLASS,
  TEXT_XS_MUTED_CLASS,
  VARIACION_COSTO_NEUTRA_TEXT_XS_CLASS,
  W_12_TEXT_CENTER_CLASS,
  W_20_TEXT_CENTER_CLASS,
  W_FULL_MIN_W_0_CLASS,
} from "@/lib/ui-classes";
import type {
  FilaPreviewImportPdf,
  ItemListaMatchPdf,
  ItemListaSinPrecioPdf,
  PreviewImportListaPdf,
} from "@/lib/importListaPdf";

const SELECT_NONE = "none";
const MAX_RESULTADOS_PDF = 100;

interface Proveedor {
  id: string;
  nombre: string;
  prefijo: string;
}

interface Props {
  proveedores: Proveedor[];
}

type Estado = "idle" | "config" | "procesando" | "preview" | "aplicando" | "error";

function Variacion({ precio, pxActual }: { precio: number; pxActual: number }) {
  if (pxActual <= 0) return <span className={VARIACION_COSTO_NEUTRA_TEXT_XS_CLASS}>—</span>;
  const pct = ((precio - pxActual) / pxActual) * 100;
  const redondeado = Math.round(pct * 10) / 10;
  const clase =
    redondeado > 0
      ? "variacion-costo--positiva"
      : redondeado < 0
        ? "variacion-costo--negativa"
        : "variacion-costo--neutra";
  const texto = `${redondeado > 0 ? "+" : ""}${redondeado.toLocaleString("es-AR", { maximumFractionDigits: 1 })}%`;
  return <span className={cn(clase, "text-xs")}>{texto}</span>;
}

/** Primera palabra significativa de la descripción de lista: arranque de la búsqueda en el PDF. */
function busquedaInicial(descripcion: string): string {
  return descripcion.split(/\s+/).find((p) => p.length >= 3 && !/\d/.test(p)) ?? "";
}

interface BuscadorItemPdfProps {
  item: ItemListaMatchPdf;
  itemsPdf: FilaPreviewImportPdf[];
  claveAsignada: string | undefined;
  onElegir: (clave: string) => void | Promise<void>;
}

function BuscadorItemPdf({ item, itemsPdf, claveAsignada, onElegir }: BuscadorItemPdfProps) {
  const [busqueda, setBusqueda] = useState(() => busquedaInicial(item.descripcionProveedor));
  const inputRef = useRef<HTMLInputElement>(null);

  const resultados = useMemo(
    () => itemsPdf.filter((f) => matchByMultiTerm([f.descripcionBase, f.presentacion], busqueda)),
    [itemsPdf, busqueda]
  );
  const visibles = resultados.slice(0, MAX_RESULTADOS_PDF);

  return (
    <div className="space-y-2 min-w-0">
      <FiltroBusquedaInput
        id="buscar-item-pdf"
        placeholder="BUSCAR EN EL PDF (DESCRIPCIÓN O PRESENTACIÓN)…"
        value={busqueda}
        onChange={setBusqueda}
        isDebouncing={false}
        inputRef={inputRef}
      />
      <p className={TEXT_XS_MUTED_CLASS}>
        {resultados.length > MAX_RESULTADOS_PDF
          ? `Mostrando ${MAX_RESULTADOS_PDF} de ${resultados.length} ítems; refiná la búsqueda.`
          : `${resultados.length} ítem(s) del PDF. Hacé clic en el que corresponde.`}
      </p>
      <div className="contenedor-tabla-gestion max-h-[min(24rem,50vh)] overflow-y-auto overflow-x-hidden border border-border rounded-lg">
        <Table variant="compact" scrollX={false} className={TABLE_W_FULL_FIXED_CLASS}>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>DESCRIPCIÓN PDF</TableHead>
              <TableHead className="w-32 text-center">PRESENTACIÓN</TableHead>
              <TableHead className="w-24 text-center">PX. PDF</TableHead>
              <TableHead className={W_20_TEXT_CENTER_CLASS}>VAR.</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {visibles.length === 0 ? (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={4}>
                  <TableEmptyState message="NINGÚN ÍTEM DEL PDF COINCIDE CON LA BÚSQUEDA." placement="panel" />
                </TableCell>
              </TableRow>
            ) : (
              visibles.map((f) => (
                <TableRow
                  key={f.clave}
                  className={cn("cursor-pointer", f.clave === claveAsignada && "bg-primary/10")}
                  onClick={() => void onElegir(f.clave)}
                  aria-selected={f.clave === claveAsignada}
                >
                  <TableCell className={CELDA_DATOS_MIN_W_0_CLASS}>
                    <span className={BLOCK_TRUNCATE_TEXT_XS_CLASS} title={f.descripcionBase}>
                      {f.descripcionBase}
                    </span>
                  </TableCell>
                  <TableCell className={CELDA_CENTRO_TEXT_XS_CLASS}>{f.presentacion}</TableCell>
                  <TableCell className={CELDA_NUMERO_CENTRO_CLASS}>
                    ${fmtPrecio(f.precio)}
                  </TableCell>
                  <TableCell className={CELDA_CENTRO_CLASS}>
                    <Variacion precio={f.precio} pxActual={item.pxActual} />
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

interface VincularItemPdfModalProps {
  itemsLista: ItemListaMatchPdf[];
  itemsPdf: FilaPreviewImportPdf[];
  indice: number | null;
  manuales: Map<string, string>;
  onIndice: (indice: number | null) => void;
  onAsignar: (codExt: string, clave: string | null) => Promise<boolean>;
  /** Abre la confirmación para borrar el ítem de `proveedores_prod_lista`. */
  onEliminar: (item: ItemListaMatchPdf) => void;
  eliminarDeshabilitado: boolean;
}

/** Recorre los ítems de lista sin precio y permite elegir, para cada uno, el ítem del PDF. */
function VincularItemPdfModal({
  itemsLista,
  itemsPdf,
  indice,
  manuales,
  onIndice,
  onAsignar,
  onEliminar,
  eliminarDeshabilitado,
}: VincularItemPdfModalProps) {
  const item = indice !== null ? itemsLista[indice] : undefined;
  const claveAsignada = item ? manuales.get(item.codExt) : undefined;
  const ultimo = itemsLista.length - 1;

  async function elegir(clave: string) {
    if (!item || indice === null) return;
    const ok = await onAsignar(item.codExt, clave);
    if (!ok) return;
    onIndice(null);
  }

  return (
    <Dialog open={!!item} onOpenChange={(o) => !o && onIndice(null)}>
      {item && indice !== null && (
        <AppModal
          className="max-w-4xl"
          bodyClassName={MAX_W_FULL_MIN_W_0_CLASS}
          title="Vincular con ítem del PDF"
          actions={
            <>
              <Button variant="outline" onClick={() => onIndice(indice - 1)} disabled={indice === 0} className="gap-1">
                <ChevronLeft className="h-4 w-4" />
                Anterior
              </Button>
              <Button
                variant="outline"
                onClick={() => onIndice(indice + 1)}
                disabled={indice >= ultimo}
                className="gap-1"
              >
                Siguiente
                <ChevronRight className="h-4 w-4" />
              </Button>
              {claveAsignada && (
                <Button variant="outline" onClick={() => void onAsignar(item.codExt, null)}>
                  Quitar vínculo
                </Button>
              )}
              <Button onClick={() => onIndice(null)}>Listo</Button>
            </>
          }
        >
          <div className="space-y-3 pt-2 min-w-0">
            <div className="flex items-center gap-3 rounded-lg border border-primary/30 bg-muted/30 p-3 min-w-0">
              <div className="space-y-1 min-w-0 flex-1">
                <p className="text-xs font-medium text-muted-foreground">
                  ÍTEM DE LISTA {indice + 1} DE {itemsLista.length}
                </p>
                <p className="text-sm font-medium text-foreground truncate" title={item.descripcionProveedor}>
                  <span className="celda-mono">{item.codProdProveedor}</span> · {item.descripcionProveedor}
                </p>
                <p className="text-xs text-muted-foreground tabular-nums">
                  PX. ACTUAL: ${fmtPrecio(item.pxActual)}
                  {claveAsignada && <> · VINCULADO A: {claveAsignada}</>}
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className={TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS}
                aria-label={`Eliminar ${item.codProdProveedor} de la lista`}
                disabled={eliminarDeshabilitado}
                onClick={() => onEliminar(item)}
              >
                <Trash2 className={TABLE_ROW_ACTION_ICON_CLASS} aria-hidden />
              </Button>
            </div>
            <BuscadorItemPdf
              key={item.codExt}
              item={item}
              itemsPdf={itemsPdf}
              claveAsignada={claveAsignada}
              onElegir={elegir}
            />
          </div>
        </AppModal>
      )}
    </Dialog>
  );
}

function etiquetaItems(n: number): string {
  return `${n} ${n === 1 ? "Ítem" : "Ítems"}`;
}

function etiquetaPdf(fila: FilaPreviewImportPdf): string {
  return `${fila.descripcionBase} · ${fila.presentacion}`;
}

function TablaVinculosAutomaticos({
  filas,
  clavesOverride,
  onCambiar,
  ocupado,
}: {
  filas: FilaPreviewImportPdf[];
  clavesOverride: Map<string, string>;
  onCambiar: (codExt: string, clave: string) => void;
  ocupado: boolean;
}) {
  const [qFiltro, setQFiltro] = useState("");
  const [filaAbierta, setFilaAbierta] = useState<string | null>(null);
  const { q, handleQChange, isDebouncing, ref } = useFiltrosConBusqueda({
    qActual: qFiltro,
    debounceMs: 300,
    onDebouncedSearch: setQFiltro,
  });
  const pdfPorClave = useMemo(() => new Map(filas.map((f) => [f.clave, f])), [filas]);
  const pares = useMemo(
    () => filas.flatMap((fila) => fila.items.map((item) => ({ fila, item }))),
    [filas]
  );
  const visibles = useMemo(
    () =>
      pares.filter(({ fila, item }) => {
        const clave = clavesOverride.get(item.codExt) ?? fila.clave;
        const pdf = pdfPorClave.get(clave) ?? fila;
        return matchByMultiTerm(
          [item.codProdProveedor, item.descripcionProveedor, pdf.descripcionBase, pdf.presentacion],
          qFiltro
        );
      }),
    [pares, clavesOverride, pdfPorClave, qFiltro]
  );

  return (
    <div className="space-y-2 min-w-0">
      <FiltroBusquedaInput
        id="buscar-vinculo-automatico"
        placeholder="BUSCAR POR DESCRIPCIÓN…"
        value={q}
        onChange={handleQChange}
        isDebouncing={isDebouncing}
        inputRef={ref}
      />
      <div className="contenedor-tabla-gestion max-h-[min(28rem,55vh)] overflow-y-auto overflow-x-hidden border border-border rounded-lg">
        <Table variant="compact" scrollX={false} className={TABLE_W_FULL_FIXED_CLASS}>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="w-[34%]">ÍTEM LISTA</TableHead>
              <TableHead className="w-24 text-center">PX. ACTUAL</TableHead>
              <TableHead>ÍTEM PDF</TableHead>
              <TableHead className="w-24 text-center">PX. PDF</TableHead>
              <TableHead className={W_20_TEXT_CENTER_CLASS}>VAR.</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {visibles.length === 0 ? (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={5}>
                  <TableEmptyState
                    message={
                      pares.length === 0
                        ? "NO HAY VINCULACIONES AUTOMÁTICAS."
                        : "NINGÚN ÍTEM COINCIDE CON LA BÚSQUEDA."
                    }
                    placement="panel"
                  />
                </TableCell>
              </TableRow>
            ) : (
              visibles.map(({ fila, item }) => {
                const clave = clavesOverride.get(item.codExt) ?? fila.clave;
                const pdf = pdfPorClave.get(clave) ?? fila;
                const abierto = filaAbierta === item.codExt;
                return (
                  <TableRow key={item.codExt}>
                    <TableCell className={CELDA_DATOS_MIN_W_0_CLASS}>
                      <span className={BLOCK_TRUNCATE_TEXT_XS_CLASS} title={item.descripcionProveedor}>
                        <span className="celda-mono">{item.codProdProveedor}</span> · {item.descripcionProveedor}
                      </span>
                    </TableCell>
                    <TableCell className={CELDA_NUMERO_CENTRO_CLASS}>
                      ${fmtPrecio(item.pxActual)}
                    </TableCell>
                    <TableCell className="celda-datos min-w-0 whitespace-normal">
                      <Select
                        value={clave}
                        open={abierto}
                        onOpenChange={(next) => setFilaAbierta(next ? item.codExt : null)}
                        onValueChange={(nueva) => onCambiar(item.codExt, nueva)}
                        disabled={ocupado}
                      >
                        <SelectTrigger className={cn(SELECT_TRIGGER_FILTER_CLASS, W_FULL_MIN_W_0_CLASS)}>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent position="popper" side="bottom" align="start" className="select-content-filtro">
                          {abierto ? (
                            [...pdfPorClave.values()].map((opcion) => (
                              <SelectItem key={opcion.clave} value={opcion.clave}>
                                {etiquetaPdf(opcion)}
                              </SelectItem>
                            ))
                          ) : (
                            <SelectItem value={clave}>{etiquetaPdf(pdf)}</SelectItem>
                          )}
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell className={CELDA_NUMERO_CENTRO_CLASS}>
                      ${fmtPrecio(pdf.precio)}
                    </TableCell>
                    <TableCell className={CELDA_CENTRO_CLASS}>
                      <Variacion precio={pdf.precio} pxActual={item.pxActual} />
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

function TablaSinPrecioPdf({
  sinPrecio,
  manuales,
  pdfPorClave,
  ocupado,
  onVincular,
  onQuitar,
  onEliminar,
}: {
  sinPrecio: ItemListaSinPrecioPdf[];
  manuales: Map<string, string>;
  pdfPorClave: Map<string, FilaPreviewImportPdf>;
  ocupado: boolean;
  onVincular: (indice: number) => void;
  onQuitar: (codExt: string) => void;
  onEliminar: (item: ItemListaMatchPdf) => void;
}) {
  return (
    <div className="contenedor-tabla-gestion max-h-[min(28rem,55vh)] overflow-y-auto overflow-x-hidden border border-border rounded-lg">
      <Table variant="compact" scrollX={false} className={TABLE_W_FULL_FIXED_CLASS}>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="w-[48%]">ÍTEM LISTA</TableHead>
            <TableHead className="w-24 text-center">PX. ACTUAL</TableHead>
            <TableHead className="w-[34%]">ÍTEM PDF</TableHead>
            <TableHead className={W_12_TEXT_CENTER_CLASS}>ACCIONES</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {sinPrecio.length === 0 ? (
            <TableRow className="hover:bg-transparent">
              <TableCell colSpan={4}>
                <TableEmptyState message="TODOS LOS ÍTEMS DE LA LISTA ENCONTRARON SU PRECIO EN EL PDF." placement="panel" />
              </TableCell>
            </TableRow>
          ) : (
            sinPrecio.map((item, i) => {
              const clave = manuales.get(item.codExt);
              const pdf = clave ? pdfPorClave.get(clave) : undefined;
              const esSugerido = !!pdf && clave === item.claveSugerida;
              return (
                <TableRow key={item.codExt}>
                  <TableCell className={CELDA_DATOS_MIN_W_0_CLASS}>
                    <span className={BLOCK_TRUNCATE_TEXT_XS_CLASS} title={item.descripcionProveedor}>
                      <span className="celda-mono">{item.codProdProveedor}</span> · {item.descripcionProveedor}
                    </span>
                  </TableCell>
                  <TableCell className={CELDA_NUMERO_CENTRO_CLASS}>
                    ${fmtPrecio(item.pxActual)}
                  </TableCell>
                  <TableCell className={CELDA_DATOS_MIN_W_0_CLASS}>
                    <div className="flex items-center gap-1 min-w-0">
                      <Button
                        type="button"
                        variant="outline"
                        className={cn(
                          "h-8 min-w-0 flex-1 justify-start gap-1.5 px-2 text-xs font-normal",
                          !pdf && "text-muted-foreground"
                        )}
                        onClick={() => onVincular(i)}
                        disabled={ocupado}
                        title={pdf?.clave}
                      >
                        <Search className="h-3.5 w-3.5 shrink-0" />
                        {esSugerido && (
                          <span className="shrink-0 text-xs font-semibold text-primary">SUGERIDO</span>
                        )}
                        <span className="truncate">{pdf ? pdf.clave : "ELEGIR ÍTEM DEL PDF…"}</span>
                      </Button>
                      {pdf && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => onQuitar(item.codExt)}
                          disabled={ocupado}
                          aria-label={`Quitar vínculo de ${item.codProdProveedor}`}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className={CELDA_ACCION_RELLENO_P0_CLASS}>
                    <div className={TABLE_ROW_CELL_ICON_ACTIONS_FLEX_CLASS}>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className={TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS}
                        aria-label={`Eliminar ${item.codProdProveedor} de la lista`}
                        disabled={ocupado}
                        onClick={() => onEliminar(item)}
                      >
                        <Trash2 className={TABLE_ROW_ACTION_ICON_CLASS} aria-hidden />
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
  );
}

export default function ConvertirPdfListaPreciosModal({ proveedores }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [estado, setEstado] = useState<Estado>("idle");
  const [archivoPendiente, setArchivoPendiente] = useState<File | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [paginaInicio, setPaginaInicio] = useState(String(PAGINA_INICIO_PDF_MATRIZ_DEFAULT));
  const [proveedorId, setProveedorId] = useState("");
  const [filasPdf, setFilasPdf] = useState<FilaPdfMatrizNormalizadaDto[]>([]);
  const [preview, setPreview] = useState<PreviewImportListaPdf | null>(null);
  /** Vínculos elegidos a mano: `cod_ext` del ítem de lista → clave del ítem PDF. */
  const [manuales, setManuales] = useState<Map<string, string>>(new Map());
  /** Corrección de un vínculo automático: `cod_ext` → clave PDF elegida. */
  const [clavesAuto, setClavesAuto] = useState<Map<string, string>>(new Map());
  const [guardandoAuto, setGuardandoAuto] = useState(false);
  const [indiceVincular, setIndiceVincular] = useState<number | null>(null);
  /** Pantalla de revisión abierta desde el resumen: automáticas o sin precio. */
  const [vistaRevision, setVistaRevision] = useState<"auto" | "sin-precio" | null>(null);
  const [itemEliminar, setItemEliminar] = useState<ItemListaMatchPdf | null>(null);
  const [pendingEliminar, setPendingEliminar] = useState(false);
  const [advertencias, setAdvertencias] = useState<string[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const limpiarResultado = useCallback(() => {
    setFilasPdf([]);
    setPreview(null);
    setManuales(new Map());
    setClavesAuto(new Map());
    setGuardandoAuto(false);
    setIndiceVincular(null);
    setVistaRevision(null);
    setItemEliminar(null);
    setAdvertencias([]);
    setErrorMsg(null);
  }, []);

  const resetForm = useCallback(() => {
    setEstado("idle");
    setArchivoPendiente(null);
    setFileName(null);
    limpiarResultado();
    setPaginaInicio(String(PAGINA_INICIO_PDF_MATRIZ_DEFAULT));
  }, [limpiarResultado]);

  const ocupado = estado === "procesando" || estado === "aplicando" || pendingEliminar;

  const handleClose = useCallback(
    (next: boolean) => {
      if (!next && ocupado) return;
      if (!next) resetForm();
      setOpen(next);
    },
    [resetForm, ocupado]
  );

  const seleccionarArchivo = useCallback(
    (file: File) => {
      if (!file.name.toLowerCase().endsWith(".pdf")) {
        toast.error("Solo se aceptan archivos PDF.");
        return;
      }
      if (!proveedorId.trim()) {
        toast.error("Seleccioná el proveedor de la lista.");
        return;
      }
      setArchivoPendiente(file);
      setFileName(file.name);
      limpiarResultado();
      setEstado("config");
    },
    [limpiarResultado, proveedorId]
  );

  function cambiarProveedor(id: string) {
    setProveedorId(id);
    if (preview || filasPdf.length > 0) {
      limpiarResultado();
      setEstado(archivoPendiente ? "config" : "idle");
    }
  }

  async function procesarPdf() {
    if (!archivoPendiente) return;
    if (!proveedorId.trim()) {
      toast.error("Seleccioná el proveedor de la lista.");
      return;
    }
    const pagina = Number.parseInt(paginaInicio, 10);
    if (!Number.isFinite(pagina) || pagina < 1) {
      toast.error("Ingresá una página de inicio válida (≥ 1).");
      return;
    }
    setEstado("procesando");
    limpiarResultado();

    const formData = new FormData();
    formData.append("file", archivoPendiente);
    formData.append("paginaInicio", String(pagina));

    try {
      const res = await fetch("/api/parse-lista-precios-pdf", { method: "POST", body: formData });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        filas?: FilaPdfMatrizNormalizadaDto[];
        meta?: { advertencias?: string[] };
      };
      if (!res.ok || !data.ok) {
        const msg = data.error ?? "No se pudo procesar el PDF.";
        setErrorMsg(msg);
        setEstado("error");
        toast.error(msg);
        return;
      }
      const filas = data.filas ?? [];
      setAdvertencias(data.meta?.advertencias ?? []);
      if (filas.length === 0) {
        setEstado("config");
        toast.warning("El PDF no produjo ítems con precio. Revisá la página donde comienzan los datos.");
        return;
      }

      const prev = await previsualizarImportListaPdfAction({ proveedorId, filas });
      if (!prev.ok) {
        setErrorMsg(prev.error);
        setEstado("error");
        toast.error(prev.error);
        return;
      }
      setFilasPdf(filas);
      setPreview(prev.data);
      setManuales(
        new Map(
          prev.data.listaSinPrecio.flatMap((i) => (i.claveSugerida ? [[i.codExt, i.claveSugerida] as const] : []))
        )
      );
      setEstado("preview");
    } catch {
      const msg = "Error de conexión al procesar el PDF.";
      setErrorMsg(msg);
      setEstado("error");
      toast.error(msg);
    }
  }

  const vinculosAuto = useMemo(
    () =>
      (preview?.filas ?? []).flatMap((f) =>
        f.items.map((it) => ({ clave: clavesAuto.get(it.codExt) ?? f.clave, codExt: it.codExt }))
      ),
    [preview, clavesAuto]
  );

  const pdfPorClave = useMemo(
    () => new Map((preview?.filas ?? []).map((f) => [f.clave, f])),
    [preview]
  );

  async function cambiarVinculoAuto(codExt: string, clave: string) {
    const original = preview?.filas.find((f) => f.items.some((it) => it.codExt === codExt))?.clave;
    const actual = clavesAuto.get(codExt) ?? original;
    if (!actual || actual === clave) return;
    const pdf = pdfPorClave.get(clave);
    if (!pdf) {
      toast.error("Ese ítem del PDF ya no está disponible.");
      return;
    }
    setGuardandoAuto(true);
    try {
      const res = await guardarVinculoListaPdfAction({
        proveedorId,
        codExt,
        clave,
        precio: pdf.precio,
      });
      if (!res.ok) {
        toast.error(res.error ?? "No se pudo guardar el vínculo.");
        return;
      }
      setClavesAuto((prev) => {
        const next = new Map(prev);
        next.set(codExt, clave);
        return next;
      });
    } finally {
      setGuardandoAuto(false);
    }
  }

  async function asignarManual(codExt: string, clave: string | null): Promise<boolean> {
    if (clave) {
      const pdf = pdfPorClave.get(clave);
      if (!pdf) {
        toast.error("Ese ítem del PDF ya no está disponible.");
        return false;
      }
      const res = await guardarVinculoListaPdfAction({
        proveedorId,
        codExt,
        clave,
        precio: pdf.precio,
      });
      if (!res.ok) {
        toast.error(res.error ?? "No se pudo guardar el vínculo.");
        return false;
      }
    } else {
      const res = await guardarVinculoListaPdfAction({ proveedorId, codExt, clave: null });
      if (!res.ok) {
        toast.error(res.error ?? "No se pudo quitar el vínculo.");
        return false;
      }
    }
    setManuales((prev) => {
      const next = new Map(prev);
      if (clave) next.set(codExt, clave);
      else next.delete(codExt);
      return next;
    });
    if (clave) {
      setPreview((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          listaSinPrecio: prev.listaSinPrecio.filter((it) => it.codExt !== codExt),
        };
      });
    }
    return true;
  }

  function quitarItemDePreview(codExt: string) {
    setPreview((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        listaSinPrecio: prev.listaSinPrecio.filter((it) => it.codExt !== codExt),
      };
    });
    setManuales((prev) => {
      if (!prev.has(codExt)) return prev;
      const next = new Map(prev);
      next.delete(codExt);
      return next;
    });
    const restantes = (preview?.listaSinPrecio.length ?? 1) - 1;
    setIndiceVincular((prev) => (prev === null || restantes <= 0 ? null : Math.min(prev, restantes - 1)));
  }

  async function confirmarEliminarLista() {
    if (!itemEliminar) return;
    setPendingEliminar(true);
    try {
      const res = await eliminarListaPrecioAction({ codExt: itemEliminar.codExt });
      if (!res.ok) {
        toast.error(res.error ?? "No se pudo eliminar el producto.");
        return;
      }
      toast.success("Producto eliminado de la lista.");
      quitarItemDePreview(itemEliminar.codExt);
      setItemEliminar(null);
      router.refresh();
    } finally {
      setPendingEliminar(false);
    }
  }

  async function guardar() {
    const vinculos = [
      ...vinculosAuto,
      ...[...manuales].map(([codExt, clave]) => ({ clave, codExt })),
    ];
    if (!preview || vinculos.length === 0) return;
    setEstado("aplicando");
    try {
      const res = await aplicarImportListaPdfAction({ proveedorId, filas: filasPdf, vinculos });
      if (!res.ok) {
        toast.error(res.error);
        setEstado("preview");
        return;
      }
      const { itemsActualizados, vinculosNuevos } = res.data;
      toast.success(
        `${itemsActualizados} ítem(s) con PX. LISTA actualizado` +
          (vinculosNuevos > 0 ? ` (${vinculosNuevos} vínculo(s) nuevo(s)).` : ".")
      );
      router.refresh();
      resetForm();
      setOpen(false);
    } catch {
      toast.error("Error de conexión al guardar.");
      setEstado("preview");
    }
  }

  const mostrarBotonConversion =
    !!archivoPendiente && (estado === "config" || estado === "procesando" || estado === "error");
  const sinPrecio = preview?.listaSinPrecio ?? [];

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogTrigger asChild>
        <Button variant="default" size="default" className={BTN_PRIMARIO_GESTION_GAP_2_SHRINK_0_CLASS}>
          <FileText className="h-4 w-4 shrink-0" />
          Imp. Lista PDF
        </Button>
      </DialogTrigger>

      <AppModal
        className={vistaRevision || sinPrecio.length > 0 ? "max-w-5xl" : "max-w-3xl"}
        bodyClassName={MAX_W_FULL_MIN_W_0_CLASS}
        title={
          vistaRevision === "auto"
            ? "Actualización Automática"
            : vistaRevision === "sin-precio"
              ? "Sin Precio en el PDF"
              : "Importar Lista PDF"
        }
        actions={
          <>
            {vistaRevision ? (
              <Button variant="outline" onClick={() => setVistaRevision(null)} disabled={ocupado} className="gap-1">
                <ChevronLeft className="h-4 w-4" />
                Volver
              </Button>
            ) : null}
            <Button variant="outline" onClick={() => handleClose(false)} disabled={ocupado}>
              Cancelar
            </Button>
            {vistaRevision === "auto" ? (
              <Button
                type="button"
                onClick={() => void guardar()}
                disabled={ocupado || guardandoAuto || vinculosAuto.length + manuales.size === 0}
              >
                {estado === "aplicando" ? <Loader2 className={LOADER_H4_SPIN_CLASS} /> : "Guardar"}
              </Button>
            ) : null}
            {mostrarBotonConversion && (
              <Button onClick={() => void procesarPdf()} className="gap-2 min-w-[150px]" disabled={ocupado}>
                {estado === "procesando" ? (
                  <Loader2 className={LOADER_H4_SPIN_CLASS} />
                ) : (
                  <ArrowRight className="h-4 w-4" />
                )}
                Iniciar Conversión
              </Button>
            )}
          </>
        }
      >
        <div className={SPACE_Y_3_PT_2_MIN_W_0_OVERFLOW_HIDDEN_CLASS} aria-busy={ocupado}>
          {vistaRevision === "auto" && preview ? (
            <TablaVinculosAutomaticos
              filas={preview.filas}
              clavesOverride={clavesAuto}
              onCambiar={(codExt, clave) => void cambiarVinculoAuto(codExt, clave)}
              ocupado={ocupado || guardandoAuto}
            />
          ) : null}

          {vistaRevision === "sin-precio" && preview ? (
            <TablaSinPrecioPdf
              sinPrecio={sinPrecio}
              manuales={manuales}
              pdfPorClave={pdfPorClave}
              ocupado={ocupado}
              onVincular={setIndiceVincular}
              onQuitar={(codExt) => void asignarManual(codExt, null)}
              onEliminar={setItemEliminar}
            />
          ) : null}

          {vistaRevision ? null : (
          <>
          <div className="space-y-1.5">
            <label className={TEXT_SM_FONT_MEDIUM_FOREGROUND_CLASS}>PROVEEDOR</label>
            <Select
              value={proveedorId || SELECT_NONE}
              onValueChange={(v) => cambiarProveedor(v === SELECT_NONE ? "" : v)}
              disabled={ocupado}
            >
              <SelectTrigger className={INPUT_FILTRO_W_FULL_CLASS}>
                <SelectValue placeholder="SELECCIONAR PROVEEDOR…" />
              </SelectTrigger>
              <SelectContent position="popper" side="bottom" align="start" className="select-content-filtro">
                <SelectItem value={SELECT_NONE}>SELECCIONAR PROVEEDOR…</SelectItem>
                {proveedores.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {etiquetaProveedorConPrefijo(p.prefijo, p.nombre)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {!preview && (
            <div className="rounded-lg border border-primary/30 bg-muted/30 p-3">
              <div className="grid grid-cols-[1fr_8rem] gap-x-4 items-center">
                <span className={TEXT_SM_FONT_MEDIUM_FOREGROUND_CLASS}>LOS DATOS COMIENZAN EN LA PÁGINA</span>
                <EnteroStepperInput
                  variante="formulario"
                  min={1}
                  allowEmpty={false}
                  value={paginaInicio}
                  onChange={setPaginaInicio}
                  disabled={ocupado || !proveedorId.trim()}
                  ariaLabel="Página desde la que se procesa el PDF"
                />
              </div>
            </div>
          )}

          {!fileName ? (
            <div className={W_FULL_MIN_W_0_CLASS}>
              <Button
                type="button"
                variant="default"
                size="default"
                disabled={ocupado || !proveedorId.trim()}
                className="w-full"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload className="h-4 w-4" />
                Adjuntar PDF
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,application/pdf"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) seleccionarArchivo(f);
                }}
              />
            </div>
          ) : null}

          {estado === "procesando" && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground py-2" role="status">
              <Loader2 className="h-4 w-4 animate-spin shrink-0" />
              Leyendo el PDF y buscando los ítems en la lista del proveedor…
            </div>
          )}

          {errorMsg && (
            <p className={TEXT_SM_DESTRUCTIVE_CLASS} role="alert">
              {errorMsg}
            </p>
          )}

          {advertencias.length > 0 && (
            <ul className="text-xs text-muted-foreground space-y-1 list-disc pl-4">
              {advertencias.map((a) => (
                <li key={a}>{a}</li>
              ))}
            </ul>
          )}

          {preview && (
            <div className="space-y-2">
              <Button
                type="button"
                variant="default"
                className="w-full"
                disabled={vinculosAuto.length === 0}
                onClick={() => setVistaRevision("auto")}
              >
                Actualización Automática: {etiquetaItems(vinculosAuto.length)}
              </Button>
              <Button
                type="button"
                variant="default"
                className="w-full"
                disabled={sinPrecio.length === 0}
                onClick={() => setVistaRevision("sin-precio")}
              >
                Sin Precio en el PDF: {etiquetaItems(sinPrecio.length)}
              </Button>
            </div>
          )}
          </>
          )}

          {vistaRevision === "sin-precio" && preview ? (
            <>
            <VincularItemPdfModal
                itemsLista={sinPrecio}
                itemsPdf={preview.filas}
                indice={indiceVincular}
                manuales={manuales}
                onIndice={setIndiceVincular}
                onAsignar={asignarManual}
                onEliminar={setItemEliminar}
                eliminarDeshabilitado={ocupado}
              />

              <Dialog
                open={itemEliminar !== null}
                onOpenChange={(next) => {
                  if (pendingEliminar && !next) return;
                  if (!next) setItemEliminar(null);
                }}
              >
                <AppModal
                  title="Eliminar producto"
                  size="sm"
                  className="max-w-md"
                  actions={
                    <div className={MODAL_FOOTER_ACTIONS_CLASS}>
                      <Button
                        type="button"
                        variant="outline"
                        disabled={pendingEliminar}
                        onClick={() => setItemEliminar(null)}
                      >
                        Cancelar
                      </Button>
                      <Button
                        type="button"
                        variant="destructive"
                        disabled={pendingEliminar}
                        onClick={() => void confirmarEliminarLista()}
                      >
                        Sí, Eliminar
                      </Button>
                    </div>
                  }
                >
                  <p className={TEXT_SM_MUTED_CLASS}>
                    ¿Confirmás eliminar{" "}
                    <span className={FONT_MEDIUM_FOREGROUND_CLASS}>
                      {itemEliminar?.descripcionProveedor.trim() || itemEliminar?.codProdProveedor || "—"}
                    </span>
                    {itemEliminar?.codExt ? (
                      <>
                        {" "}
                        (<span className="font-mono">{itemEliminar.codExt}</span>)
                      </>
                    ) : null}
                    ? Se borrará de la lista del proveedor y no se puede deshacer.
                  </p>
                </AppModal>
              </Dialog>
            </>
          ) : null}
        </div>
      </AppModal>
    </Dialog>
  );
}
