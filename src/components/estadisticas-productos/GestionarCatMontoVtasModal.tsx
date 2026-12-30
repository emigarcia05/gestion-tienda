"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Dialog } from "@/components/ui/dialog";
import AppModal from "@/components/shared/AppModal";
import ModalMicroLabel from "@/components/shared/ModalMicroLabel";
import { Button } from "@/components/ui/button";
import {
  listarEstVtasMontoCatAction,
  reemplazarEstVtasMontoCatAction,
} from "@/actions/estVtasMontoCat";
import { fmtPrecio } from "@/lib/format";
import {
  actualizarDesdePrimeraCatMonto,
  actualizarHastaCatMonto,
  agregarCatMonto,
  borradoresDesdeCatMonto,
  MONTO_VTA_CAT_MAX,
  nombreDesdeLimitesCatMonto,
  puedeAgregarCatMonto,
  quitarUltimaCatMonto,
  validarContinuidadCatMonto,
  type BorradorCatMontoVta,
  type EstVtasMontoCatItem,
} from "@/lib/estVtasMontoCat";
import {
  CAT_RANGO_ICON_BTN_CLASS,
  TABLE_ROW_ACTION_ICON_CLASS,
  FLEX_COL_GAP_2_CLASS,
  FLEX_COL_GAP_3_CLASS,
  FLEX_ITEMS_CENTER_JUSTIFY_CENTER_CLASS,
  FLEX_W_FULL_ITEMS_CENTER_JUSTIFY_END_GAP_2_CLASS,
} from "@/lib/ui-classes";
import { cn } from "@/lib/utils";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  itemsIniciales: EstVtasMontoCatItem[];
  esEditor: boolean;
  onCatalogoChanged?: (items: EstVtasMontoCatItem[]) => void;
}

const MASCARA_PESO_CLASS = cn(
  "input-mascara-sufijo",
  "flex h-9 w-full min-w-0 items-center rounded-md border border-primary bg-transparent"
);

const INPUT_PESO_CLASS = cn(
  "min-h-0 min-w-0 flex-1 border-0 bg-transparent px-1 py-0",
  "text-center text-sm tabular-nums shadow-none outline-none",
  "focus-visible:ring-0 focus-visible:outline-none"
);

const GRILLA_CLASS = "grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_2.5rem] items-center gap-2";

const SIGNO_PESO_CLASS =
  "pointer-events-none select-none pl-2 text-xs text-muted-foreground tabular-nums";

function parsePesos(texto: string): number | null {
  const limpio = texto.replace(/\./g, "").replace(/\s/g, "");
  if (!/^\d+$/.test(limpio)) return null;
  const n = Number(limpio);
  if (!Number.isSafeInteger(n) || n > MONTO_VTA_CAT_MAX) return null;
  return n;
}

function PesosSoloLectura({ value, ariaLabel }: { value: number; ariaLabel: string }) {
  return (
    <div className={MASCARA_PESO_CLASS}>
      <span className={SIGNO_PESO_CLASS} aria-hidden>
        $
      </span>
      <input
        type="text"
        data-slot="input"
        readOnly
        tabIndex={-1}
        value={fmtPrecio(value)}
        aria-label={ariaLabel}
        className={cn(INPUT_PESO_CLASS, "cursor-default")}
      />
    </div>
  );
}

function PesosEditable({
  value,
  onValueChange,
  disabled,
  ariaLabel,
}: {
  value: number;
  onValueChange: (next: number) => void;
  disabled?: boolean;
  ariaLabel: string;
}) {
  const [texto, setTexto] = useState(fmtPrecio(value));

  useEffect(() => {
    setTexto(fmtPrecio(value));
  }, [value]);

  function commit() {
    const n = parsePesos(texto);
    if (n == null) {
      setTexto(fmtPrecio(value));
      return;
    }
    onValueChange(n);
    setTexto(fmtPrecio(n));
  }

  return (
    <div className={MASCARA_PESO_CLASS}>
      <span className={SIGNO_PESO_CLASS} aria-hidden>
        $
      </span>
      <input
        type="text"
        data-slot="input"
        inputMode="numeric"
        autoComplete="off"
        value={texto}
        disabled={disabled}
        aria-label={ariaLabel}
        className={INPUT_PESO_CLASS}
        onChange={(e) => setTexto(e.target.value.replace(/[^\d.\s]/g, ""))}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            (e.target as HTMLInputElement).blur();
          }
        }}
      />
    </div>
  );
}

export default function GestionarCatMontoVtasModal({
  open,
  onOpenChange,
  itemsIniciales,
  esEditor,
  onCatalogoChanged,
}: Props) {
  const [filas, setFilas] = useState<BorradorCatMontoVta[]>(() =>
    borradoresDesdeCatMonto(itemsIniciales)
  );
  const [cargando, setCargando] = useState(false);
  const [guardando, setGuardando] = useState(false);

  const cargar = useCallback(async () => {
    setCargando(true);
    try {
      const res = await listarEstVtasMontoCatAction();
      if (!res.ok) {
        toast.error(res.error ?? "No se pudieron cargar las categorías.");
        setFilas(borradoresDesdeCatMonto(itemsIniciales));
        return;
      }
      setFilas(borradoresDesdeCatMonto(res.data));
    } finally {
      setCargando(false);
    }
  }, [itemsIniciales]);

  useEffect(() => {
    if (!open) return;
    setFilas(borradoresDesdeCatMonto(itemsIniciales));
    void cargar();
  }, [open, cargar, itemsIniciales]);

  const puedeAgregar = useMemo(() => puedeAgregarCatMonto(filas), [filas]);
  const bloqueado = cargando || guardando;

  async function handleGuardar() {
    if (!esEditor || bloqueado) return;
    const payload = filas.map((fila) => ({
      ...(fila.id ? { id: fila.id } : {}),
      nombre: nombreDesdeLimitesCatMonto(fila.desde, fila.hasta),
      desde: fila.desde,
      hasta: fila.hasta,
    }));
    const errorLocal = validarContinuidadCatMonto(payload);
    if (errorLocal) {
      toast.error(errorLocal);
      return;
    }
    setGuardando(true);
    try {
      const res = await reemplazarEstVtasMontoCatAction({ categorias: payload });
      if (!res.ok) {
        toast.error(res.error ?? "No se pudieron guardar las categorías.");
        return;
      }
      toast.success("Categorías de monto guardadas.");
      setFilas(borradoresDesdeCatMonto(res.data));
      onCatalogoChanged?.(res.data);
      onOpenChange(false);
    } finally {
      setGuardando(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !guardando && onOpenChange(next)}>
      <AppModal
        title="Gestionar Categorias Montos"
        size="xl"
        actions={
          <div className={FLEX_W_FULL_ITEMS_CENTER_JUSTIFY_END_GAP_2_CLASS}>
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
        <div className={FLEX_COL_GAP_3_CLASS}>
          <div className={cn(GRILLA_CLASS, "items-end")}>
            <div className="col-span-2 flex flex-col items-stretch gap-0.5">
              <ModalMicroLabel align="center">MONTO</ModalMicroLabel>
              <div className="grid grid-cols-2 gap-2">
                <ModalMicroLabel align="center">DESDE</ModalMicroLabel>
                <ModalMicroLabel align="center">HASTA</ModalMicroLabel>
              </div>
            </div>
            <span className="sr-only">Acciones</span>
          </div>

          <div className={FLEX_COL_GAP_2_CLASS}>
            {filas.map((fila, index) => (
              <div key={fila.key} className={GRILLA_CLASS}>
                {index === 0 ? (
                  <PesosEditable
                    value={fila.desde}
                    onValueChange={(next) => setFilas((prev) => actualizarDesdePrimeraCatMonto(prev, next))}
                    disabled={!esEditor || bloqueado}
                    ariaLabel="Desde de la primera categoría"
                  />
                ) : (
                  <PesosSoloLectura
                    value={fila.desde}
                    ariaLabel={`Desde de la fila ${index + 1}`}
                  />
                )}
                <PesosEditable
                  value={fila.hasta}
                  onValueChange={(next) =>
                    setFilas((prev) => actualizarHastaCatMonto(prev, index, next))
                  }
                  disabled={!esEditor || bloqueado}
                  ariaLabel={`Hasta de la fila ${index + 1}`}
                />
                <div className={FLEX_ITEMS_CENTER_JUSTIFY_CENTER_CLASS}>
                  {esEditor && index === filas.length - 1 && filas.length > 1 ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className={CAT_RANGO_ICON_BTN_CLASS}
                      disabled={bloqueado}
                      onClick={() => setFilas((prev) => quitarUltimaCatMonto(prev))}
                      aria-label="Quitar última categoría"
                      title="Quitar última"
                    >
                      <Trash2 className={TABLE_ROW_ACTION_ICON_CLASS} aria-hidden />
                    </Button>
                  ) : null}
                </div>
              </div>
            ))}
          </div>

          {esEditor ? (
            <div className="flex justify-center pt-1">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="gap-1.5"
                disabled={!puedeAgregar || bloqueado}
                onClick={() => setFilas((prev) => agregarCatMonto(prev))}
                title={puedeAgregar ? "Agregar categoría" : "El hasta ya llegó al tope"}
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
