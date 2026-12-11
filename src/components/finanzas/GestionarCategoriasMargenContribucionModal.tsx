"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Dialog } from "@/components/ui/dialog";
import AppModal from "@/components/shared/AppModal";
import ModalMicroLabel from "@/components/shared/ModalMicroLabel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  listarFinAnaMcCategoriasAction,
  reemplazarFinAnaMcCategoriasAction,
} from "@/actions/finAnaMargenContribucion";
import {
  agregarCategoriaMc,
  actualizarMaxCategoriaMc,
  actualizarMinPrimeraCategoriaMc,
  borradoresDesdeCategoriasMc,
  puedeAgregarCategoriaMc,
  quitarUltimaCategoriaMc,
  validarContinuidadRangosMcCategorias,
  type BorradorCategoriaMc,
  type EscalaCategoriaMc,
  type FinAnaMcCategoriaItem,
} from "@/lib/finAnaMcCategorias";
import {
  limitesMcBrutoConIva,
  marcacionDeMcBrutoConIva,
  mcBrutoConIvaPromEnMarcacion,
  type ContextoMcBrutoConIva,
} from "@/lib/finAnaMargenContribucion";
import {
  TABLE_ROW_ACTION_ICON_CLASS,
  TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS,
} from "@/lib/ui-classes";
import { cn } from "@/lib/utils";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  esEditor: boolean;
  /** Formas habilitadas y descuentos con los que se calcula el M.C BRUTO C/ IVA. */
  contexto: ContextoMcBrutoConIva;
  onGuardado?: (categorias: FinAnaMcCategoriaItem[]) => void;
}

const BOTON_ICONO_CLASS = cn(
  TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS,
  "!size-8 max-h-8 min-h-8 min-w-8 shrink-0 !p-0"
);

const MASCARA_PCT_CLASS = cn(
  "input-mascara-sufijo",
  "flex h-9 w-full min-w-0 items-center rounded-md border border-primary bg-transparent"
);

const INPUT_PCT_CLASS = cn(
  "min-h-0 min-w-0 flex-1 border-0 bg-transparent px-1 py-0",
  "text-center text-sm tabular-nums shadow-none outline-none",
  "focus-visible:ring-0 focus-visible:outline-none"
);

const GRILLA_CAT_MC_CLASS =
  "grid grid-cols-[minmax(0,1fr)_5.5rem_5.5rem_5.5rem_5.5rem_2.5rem] items-center gap-2";

const SUFIJO_PCT_CLASS =
  "input-mascara-sufijo__pct pointer-events-none select-none px-1.5 text-xs text-muted-foreground tabular-nums";

function PctEnteroSoloLectura({
  value,
  ariaLabel,
  title,
}: {
  value: number;
  ariaLabel: string;
  title?: string;
}) {
  return (
    <div className={MASCARA_PCT_CLASS} title={title}>
      <input
        type="text"
        data-slot="input"
        readOnly
        tabIndex={-1}
        value={String(value)}
        aria-label={ariaLabel}
        title={title}
        className={cn(INPUT_PCT_CLASS, "cursor-default")}
      />
      <span className={SUFIJO_PCT_CLASS} aria-hidden>
        %
      </span>
    </div>
  );
}

function MarcacionTexto({
  value,
  ariaLabel,
}: {
  value: number;
  ariaLabel: string;
}) {
  return (
    <span
      className="flex h-9 items-center justify-center text-center text-sm font-semibold tabular-nums"
      aria-label={ariaLabel}
      title="Marcación sin IVA para llegar a este M.C BRUTO C/ IVA."
    >
      {value}%
    </span>
  );
}

/**
 * Entero con `%` fijo. Permite tipear cualquier dígito; al blur clampea a [min, max].
 */
function PctEnteroEditable({
  value,
  min,
  max,
  onValueChange,
  disabled,
  ariaLabel,
  title,
  permitirNegativo = false,
}: {
  value: number;
  min: number;
  max: number;
  onValueChange: (next: number) => void;
  disabled?: boolean;
  ariaLabel: string;
  title?: string;
  permitirNegativo?: boolean;
}) {
  const [texto, setTexto] = useState(String(value));

  useEffect(() => {
    setTexto(String(value));
  }, [value]);

  function commit() {
    const limpio = permitirNegativo
      ? texto.replace(/[^\d-]/g, "").replace(/(?!^)-/g, "")
      : texto.replace(/\D/g, "");
    if (limpio === "" || limpio === "-") {
      setTexto(String(value));
      return;
    }
    const n = Number.parseInt(limpio, 10);
    if (!Number.isFinite(n)) {
      setTexto(String(value));
      return;
    }
    const clamped = Math.min(max, Math.max(min, n));
    onValueChange(clamped);
    setTexto(String(clamped));
  }

  return (
    <div className={MASCARA_PCT_CLASS}>
      <input
        type="text"
        data-slot="input"
        inputMode="numeric"
        autoComplete="off"
        value={texto}
        disabled={disabled}
        aria-label={ariaLabel}
        title={title}
        className={INPUT_PCT_CLASS}
        onChange={(e) =>
          setTexto(
            permitirNegativo
              ? e.target.value.replace(/[^\d-]/g, "").replace(/(?!^)-/g, "")
              : e.target.value.replace(/[^\d]/g, "")
          )
        }
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            (e.target as HTMLInputElement).blur();
          }
        }}
      />
      <span className={SUFIJO_PCT_CLASS} aria-hidden>
        %
      </span>
    </div>
  );
}

export default function GestionarCategoriasMargenContribucionModal({
  open,
  onOpenChange,
  esEditor,
  contexto,
  onGuardado,
}: Props) {
  const [filas, setFilas] = useState<BorradorCategoriaMc[]>([]);
  const [cargando, setCargando] = useState(false);
  const [guardando, setGuardando] = useState(false);

  const escala = useMemo<EscalaCategoriaMc | null>(() => {
    const limites = limitesMcBrutoConIva(contexto);
    if (!limites) return null;
    return {
      min: limites.min,
      max: limites.max,
      mcDeMarcacion: (marcacion) => {
        const prom = mcBrutoConIvaPromEnMarcacion(contexto, marcacion);
        return prom == null ? Number.NaN : Math.round(prom);
      },
      marcacionDeMc: (mc) => marcacionDeMcBrutoConIva(contexto, mc) ?? Number.NaN,
    };
  }, [contexto]);

  const cargar = useCallback(async () => {
    if (!escala) {
      setFilas([]);
      return;
    }
    setCargando(true);
    try {
      const resCat = await listarFinAnaMcCategoriasAction();
      if (!resCat.ok) {
        toast.error(resCat.error ?? "No se pudieron cargar las categorías.");
        setFilas(borradoresDesdeCategoriasMc([], escala));
      } else {
        setFilas(borradoresDesdeCategoriasMc(resCat.data, escala));
      }
    } finally {
      setCargando(false);
    }
  }, [escala]);

  useEffect(() => {
    if (!open) return;
    void cargar();
  }, [open, cargar]);

  const puedeAgregar = useMemo(
    () => (escala ? puedeAgregarCategoriaMc(filas, escala) : false),
    [filas, escala]
  );
  const bloqueado = cargando || guardando;

  function cambiarNombre(key: string, categoria: string) {
    setFilas((prev) =>
      prev.map((fila) => (fila.key === key ? { ...fila, categoria } : fila))
    );
  }

  function cambiarMax(index: number, next: number) {
    if (!escala) return;
    const entero = Math.trunc(next);
    if (!Number.isFinite(entero)) return;
    setFilas((prev) => actualizarMaxCategoriaMc(prev, index, entero, escala));
  }

  function cambiarMinPrimera(next: number) {
    if (!escala) return;
    const entero = Math.trunc(next);
    if (!Number.isFinite(entero)) return;
    setFilas((prev) => actualizarMinPrimeraCategoriaMc(prev, entero, escala));
  }

  function handleAgregar() {
    if (!esEditor || !puedeAgregar || bloqueado || !escala) return;
    setFilas((prev) => agregarCategoriaMc(prev, escala));
  }

  function handleQuitarUltima() {
    if (!esEditor || filas.length <= 1 || bloqueado) return;
    setFilas((prev) => quitarUltimaCategoriaMc(prev));
  }

  async function handleGuardar() {
    if (!esEditor || bloqueado) return;

    const payload = filas.map((fila) => ({
      categoria: fila.categoria,
      desdePct: fila.desdePct,
      hastaPct: fila.hastaPct,
    }));
    const errorLocal = validarContinuidadRangosMcCategorias(payload);
    if (errorLocal) {
      toast.error(errorLocal);
      return;
    }

    setGuardando(true);
    try {
      const resCat = await reemplazarFinAnaMcCategoriasAction({
        categorias: payload,
      });
      if (!resCat.ok) {
        toast.error(resCat.error ?? "No se pudieron guardar las categorías.");
        return;
      }

      toast.success("Categorías de M.C. guardadas.");
      const categorias = resCat.data as FinAnaMcCategoriaItem[];
      if (escala) setFilas(borradoresDesdeCategoriasMc(categorias, escala));
      onGuardado?.(categorias);
      onOpenChange(false);
    } finally {
      setGuardando(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <AppModal
        title="Gestionar Cat. M.C."
        size="xl"
        actions={
          <div className="flex w-full items-center justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={guardando}
            >
              Cerrar
            </Button>
            {esEditor ? (
              <Button
                type="button"
                onClick={() => void handleGuardar()}
                disabled={bloqueado || filas.length === 0}
              >
                {guardando ? "Guardando…" : "Guardar"}
              </Button>
            ) : null}
          </div>
        }
      >
        <div className="flex flex-col gap-3">
          <p className="text-xs text-muted-foreground">
            M.C BRUTO C/ IVA se escribe. Es el promedio del lado CON IVA de
            M.C BRUTO de las formas de pago habilitadas, con los descuentos y
            el CX financiero de ahora. MARCACIÓN es la marcación sin IVA
            calculada para llegar a ese margen. El mínimo de una categoría
            nueva es el máximo de la anterior, y ese número pertenece a la
            nueva.
          </p>
          {escala ? null : (
            <p className="text-xs text-destructive">
              No hay un M.C BRUTO C/ IVA para armar los rangos. Hace falta al
              menos una forma de pago habilitada.
            </p>
          )}
          <div className={cn(GRILLA_CAT_MC_CLASS, "items-end")}>
            <ModalMicroLabel className="self-end">CATEGORÍA</ModalMicroLabel>
            <div className="col-span-2 flex flex-col items-stretch gap-0.5">
              <ModalMicroLabel align="center">M.C BRUTO C/ IVA</ModalMicroLabel>
              <div className="grid grid-cols-2 gap-2">
                <ModalMicroLabel align="center">MÍN.</ModalMicroLabel>
                <ModalMicroLabel align="center">MÁX.</ModalMicroLabel>
              </div>
            </div>
            <div className="col-span-2 flex flex-col items-stretch gap-0.5">
              <ModalMicroLabel align="center">MARCACIÓN</ModalMicroLabel>
              <div className="grid grid-cols-2 gap-2">
                <ModalMicroLabel align="center">MÍN.</ModalMicroLabel>
                <ModalMicroLabel align="center">MÁX.</ModalMicroLabel>
              </div>
            </div>
            <span className="sr-only">Acciones</span>
          </div>

          <div className="flex flex-col gap-2">
            {filas.map((fila, index) => {
              const piso = escala?.min ?? 0;
              const techo = escala?.max ?? 0;
              const maxMinimo = fila.mcDesde + 1;
              return (
                <div key={fila.key} className={GRILLA_CAT_MC_CLASS}>
                  <Input
                    value={fila.categoria}
                    onChange={(e) => cambiarNombre(fila.key, e.target.value)}
                    placeholder="CATEGORÍA"
                    disabled={!esEditor || bloqueado}
                    className="h-9 uppercase"
                    aria-label={`Categoría fila ${index + 1}`}
                  />
                  {index === 0 ? (
                    <PctEnteroEditable
                      value={fila.mcDesde}
                      min={piso}
                      max={Math.max(piso, fila.mcHasta - 1)}
                      onValueChange={cambiarMinPrimera}
                      disabled={!esEditor || bloqueado || !escala}
                      permitirNegativo={piso < 0}
                      ariaLabel="Mínimo de M.C BRUTO C/ IVA de la primera categoría"
                      title="M.C BRUTO C/ IVA"
                    />
                  ) : (
                    <PctEnteroSoloLectura
                      value={fila.mcDesde}
                      ariaLabel={`Mínimo de M.C BRUTO C/ IVA fila ${index + 1}`}
                      title="M.C BRUTO C/ IVA"
                    />
                  )}
                  <PctEnteroEditable
                    value={fila.mcHasta}
                    min={maxMinimo}
                    max={techo}
                    onValueChange={(next) => cambiarMax(index, next)}
                    disabled={!esEditor || bloqueado || !escala || maxMinimo > techo}
                    permitirNegativo={piso < 0}
                    ariaLabel={`Máximo de M.C BRUTO C/ IVA fila ${index + 1}`}
                    title="M.C BRUTO C/ IVA"
                  />
                  <MarcacionTexto
                    value={fila.desdePct}
                    ariaLabel={`Marcación sin IVA del mínimo, fila ${index + 1}`}
                  />
                  <MarcacionTexto
                    value={fila.hastaPct}
                    ariaLabel={`Marcación sin IVA del máximo, fila ${index + 1}`}
                  />
                  <div className="flex items-center justify-center">
                    {esEditor &&
                    index === filas.length - 1 &&
                    filas.length > 1 ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className={BOTON_ICONO_CLASS}
                        disabled={bloqueado}
                        onClick={handleQuitarUltima}
                        aria-label="Quitar última categoría"
                        title="Quitar última"
                      >
                        <Trash2
                          className={TABLE_ROW_ACTION_ICON_CLASS}
                          aria-hidden
                        />
                      </Button>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>

          {esEditor ? (
            <div className="flex justify-center pt-1">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="gap-1.5"
                disabled={!puedeAgregar || bloqueado}
                onClick={handleAgregar}
                title={
                  puedeAgregar
                    ? "Agregar categoría"
                    : `El máximo ya llegó a ${escala?.max ?? 0}`
                }
              >
                <Plus className="size-4" aria-hidden />
                Agregar
              </Button>
            </div>
          ) : null}
        </div>
      </AppModal>
    </Dialog>
  );
}
