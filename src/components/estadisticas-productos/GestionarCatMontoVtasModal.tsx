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
  puedeAgregarCatMonto,
  quitarUltimaCatMonto,
  validarContinuidadCatMonto,
  type BorradorCatMontoVta,
  type EstVtasMontoCatItem,
} from "@/lib/estVtasMontoCat";
import {
  TABLE_ROW_ACTION_ICON_CLASS,
  TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS,
} from "@/lib/ui-classes";
import { cn } from "@/lib/utils";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  itemsIniciales: EstVtasMontoCatItem[];
  esEditor: boolean;
  onCatalogoChanged?: (items: EstVtasMontoCatItem[]) => void;
}

const BOTON_ICONO_CLASS = cn(
  TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS,
  "!size-8 max-h-8 min-h-8 min-w-8 shrink-0 !p-0"
);

const MASCARA_PESO_CLASS = cn(
  "input-mascara-sufijo",
  "flex h-9 w-full min-w-0 items-center rounded-md border border-primary bg-transparent"
);

const INPUT_PESO_CLASS = cn(
  "min-h-0 min-w-0 flex-1 border-0 bg-transparent px-1 py-0",
  "text-center text-sm tabular-nums shadow-none outline-none",
  "focus-visible:ring-0 focus-visible:outline-none"
);

const GRILLA_CLASS =
  "grid grid-cols-[minmax(0,1fr)_8.5rem_8.5rem_2.5rem] items-center gap-2";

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

  function cambiarNombre(key: string, nombre: string) {
    setFilas((prev) => prev.map((fila) => (fila.key === key ? { ...fila, nombre } : fila)));
  }

  async function handleGuardar() {
    if (!esEditor || bloqueado) return;
    const payload = filas.map((fila) => ({
      ...(fila.id ? { id: fila.id } : {}),
      nombre: fila.nombre,
      desde: fila.desde,
      hasta: fila.hasta,
    }));
    const errorLocal = validarContinuidadCatMonto(payload);
    if (errorLocal) {
      toast.error(errorLocal);
      return;
    }
    if (payload.some((fila) => !fila.nombre.trim())) {
      toast.error("Completá el nombre de cada categoría.");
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
        title="Gestionar Cat. Monto Vtas"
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
          <div className={cn(GRILLA_CLASS, "items-end")}>
            <ModalMicroLabel className="self-end">CATEGORÍA</ModalMicroLabel>
            <div className="col-span-2 flex flex-col items-stretch gap-0.5">
              <ModalMicroLabel align="center">MONTO</ModalMicroLabel>
              <div className="grid grid-cols-2 gap-2">
                <ModalMicroLabel align="center">DESDE</ModalMicroLabel>
                <ModalMicroLabel align="center">HASTA</ModalMicroLabel>
              </div>
            </div>
            <span className="sr-only">Acciones</span>
          </div>

          <div className="flex flex-col gap-2">
            {filas.map((fila, index) => (
              <div key={fila.key} className={GRILLA_CLASS}>
                <Input
                  value={fila.nombre}
                  onChange={(e) => cambiarNombre(fila.key, e.target.value)}
                  placeholder="CATEGORÍA"
                  disabled={!esEditor || bloqueado}
                  className="h-9 uppercase"
                  aria-label={`Categoría fila ${index + 1}`}
                />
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
                <div className="flex items-center justify-center">
                  {esEditor && index === filas.length - 1 && filas.length > 1 ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className={BOTON_ICONO_CLASS}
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
