"use client";

import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import ModalSiNoChoice from "@/components/shared/ModalSiNoChoice";
import { crearProveedor, editarProveedor } from "@/actions/proveedores";
import { cn } from "@/lib/utils";

import {
  TEXT_XS_MUTED_CLASS,
  LOADER_H4_SPIN_CLASS,
  GRID_COLS_4_GAP_2_CLASS,
  POINTER_EVENTS_NONE_OPACITY_50_CLASS,
  SPACE_Y_15_CLASS,
  SPACE_Y_4_CLASS,
} from "@/lib/ui-classes";

type IvaProveedorValue = "SIEMPRE" | "NUNCA" | "PREGUNTA";

interface Props {
  proveedor?: {
    id: string;
    nombre: string;
    prefijo?: string | null;
    idProveedorDux?: string;
    whatsapp?: string | null;
    coeficienteTintometrico?: number;
    plazoPago1Dias?: number | null;
    plazoPago2Dias?: number | null;
    plazoPago3Dias?: number | null;
    plazoPago4Dias?: number | null;
    /** Tiempo de entrega en días; null = no configurado. */
    tiempoEntregaEnDias?: number | null;
    /** Flag "Proveedor Mercadería" (solo edición: precarga SI/NO). */
    proveedorMercaderia?: boolean;
    /** Flag fábrica (solo edición: precarga SI/NO). */
    esFabrica?: boolean;
    /** TRUE: sale en Pedir Mercadería (reposición y urgente). */
    pedidoUrgente?: boolean;
    /** Política IVA persistida (solo edición: precarga SIEMPRE/NUNCA/PREGUNTA). */
    iva?: IvaProveedorValue;
  };
  /** Id del form para asociar botón externo con form="id". */
  id?: string;
  /** Si true, no renderiza la fila del botón Guardar (para usar botonera del modal). */
  hideSubmitButton?: boolean;
  /** Callback cuando cambia el estado de envío (para deshabilitar botón externo). */
  onPendingChange?: (pending: boolean) => void;
  /** Desde el modal: al abrirse, reinicia “Proveedor Mercadería” en alta y precarga en edición. */
  modalOpen?: boolean;
  /** Alta: `true` arranca en SI. Sin el prop, o con `false`, arranca en NO. */
  proveedorMercaderiaInicial?: boolean;
  /** Si el usuario ya eligió SI/NO (para deshabilitar Guardar del modal en alta). */
  onProveedorMercaderiaListoChange?: (listo: boolean) => void;
  /** Alta exitosa: id y nombre ya normalizado, para precargar un select. */
  onSuccess?: (creado?: { id: string; nombre: string }) => void;
}

function SubmitButton({ isEdit, pending }: { isEdit: boolean; pending: boolean }) {
  return (
    <Button type="submit" disabled={pending} className="gap-2">
      {pending && <Loader2 className={LOADER_H4_SPIN_CLASS} />}
      {isEdit ? "Guardar Cambios" : "Guardar"}
    </Button>
  );
}

export default function ProveedorForm({
  proveedor,
  onSuccess,
  id,
  hideSubmitButton = false,
  onPendingChange,
  modalOpen = true,
  proveedorMercaderiaInicial,
  onProveedorMercaderiaListoChange,
}: Props) {
  const [pending, startTransition] = useTransition();
  const isEdit = !!proveedor;

  type ProveedorMercaderiaSel = "si" | "no" | "";
  type EsFabricaSel = "si" | "no";

  /**
   * SI/NO de `proveedorMercaderia`. Controlled + hidden `name="proveedorMercaderia"`.
   * Alta: NO. Edición: valor persistido.
   */
  const [proveedorMercaderia, setProveedorMercaderia] = useState<ProveedorMercaderiaSel>(() => {
    if (proveedor) return proveedor.proveedorMercaderia === false ? "no" : "si";
    return proveedorMercaderiaInicial === true ? "si" : "no";
  });

  /**
   * SI/NO de `esFabrica`. Controlled + hidden `name="esFabrica"`.
   * Alta: default `no` (mismo default DB `false`).
   * Edición: precarga el valor persistido.
   */
  const [esFabrica, setEsFabrica] = useState<EsFabricaSel>(() =>
    proveedor?.esFabrica === true ? "si" : "no"
  );

  /**
   * SI/NO de `pedidoUrgente`. Alta: NO. Solo se edita si es proveedor de mercadería
   * y no es fábrica. Edición: precarga el valor persistido.
   */
  const [pedidoUrgente, setPedidoUrgente] = useState<EsFabricaSel>(() => {
    if (!proveedor) return "no";
    return proveedor.pedidoUrgente === true ? "si" : "no";
  });

  /**
   * Política IVA. Controlled + hidden `name="iva"`.
   * Alta: default `PREGUNTA` (mismo default que la columna `proveedores.iva`).
   * Edición: precarga el valor persistido.
   */
  const [iva, setIva] = useState<IvaProveedorValue>(
    () => proveedor?.iva ?? "PREGUNTA",
  );

  const PLAZO_OPTS = ["30", "60", "90", "120", "150"] as const;
  const [plazo1, setPlazo1] = useState(() =>
    proveedor?.plazoPago1Dias != null
      ? String(proveedor.plazoPago1Dias)
      : proveedor
        ? ""
        : "30"
  );
  const [plazo2, setPlazo2] = useState(() =>
    proveedor?.plazoPago2Dias != null ? String(proveedor.plazoPago2Dias) : ""
  );
  const [plazo3, setPlazo3] = useState(() =>
    proveedor?.plazoPago3Dias != null ? String(proveedor.plazoPago3Dias) : ""
  );
  const [plazo4, setPlazo4] = useState(() =>
    proveedor?.plazoPago4Dias != null ? String(proveedor.plazoPago4Dias) : ""
  );

  useEffect(() => {
    if (!modalOpen) return;
    if (!proveedor) {
      setProveedorMercaderia(proveedorMercaderiaInicial === true ? "si" : "no");
      setEsFabrica("no");
      setPedidoUrgente("no");
    } else {
      setProveedorMercaderia(proveedor.proveedorMercaderia === false ? "no" : "si");
      setEsFabrica(proveedor.esFabrica === true ? "si" : "no");
      setPedidoUrgente(proveedor.pedidoUrgente === true ? "si" : "no");
    }
  }, [modalOpen, proveedor, proveedorMercaderiaInicial]);

  useEffect(() => {
    if (!modalOpen) return;
    setIva(proveedor?.iva ?? "PREGUNTA");
    setPlazo1(
      proveedor?.plazoPago1Dias != null
        ? String(proveedor.plazoPago1Dias)
        : proveedor
          ? ""
          : "30"
    );
    setPlazo2(proveedor?.plazoPago2Dias != null ? String(proveedor.plazoPago2Dias) : "");
    setPlazo3(proveedor?.plazoPago3Dias != null ? String(proveedor.plazoPago3Dias) : "");
    setPlazo4(proveedor?.plazoPago4Dias != null ? String(proveedor.plazoPago4Dias) : "");
  }, [modalOpen, proveedor]);

  useEffect(() => {
    onProveedorMercaderiaListoChange?.(proveedorMercaderia !== "");
  }, [proveedorMercaderia, onProveedorMercaderiaListoChange]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (proveedorMercaderia === "") {
      toast.error("Seleccioná SI o NO en Proveedor Mercadería.");
      return;
    }
    const form = e.currentTarget;
    const formData = new FormData(form);
    if (proveedorMercaderia === "si") {
      if (!String(formData.get("plazoPago1Dias") ?? "").trim()) {
        toast.error("El 1.er plazo de pago es obligatorio.");
        return;
      }
      if (!String(formData.get("tiempoEntregaEnDias") ?? "").trim()) {
        toast.error("El tiempo de entrega es obligatorio.");
        return;
      }
      const whatsappDigitos = String(formData.get("whatsapp") ?? "").replace(/\D/g, "");
      if (whatsappDigitos.length < 10) {
        toast.error("El WhatsApp es obligatorio.");
        return;
      }
      if (!String(formData.get("coeficienteTintometrico") ?? "").trim()) {
        toast.error("El coeficiente tintométrico es obligatorio.");
        return;
      }
    }

    startTransition(async () => {
      onPendingChange?.(true);
      try {
        if (isEdit) {
          const result = await editarProveedor(proveedor.id, formData);
          if (!result.ok) {
            toast.error(result.error);
            return;
          }
          toast.success("Proveedor actualizado.");
          onSuccess?.();
          return;
        }

        const result = await crearProveedor(formData);
        if (!result.ok) {
          toast.error(result.error);
          return;
        }
        toast.success("Proveedor guardado con éxito.");
        const creado = {
          id: result.data.id,
          nombre: String(formData.get("nombre") ?? "")
            .trim()
            .toLocaleUpperCase("es-AR"),
        };
        form.reset();
        onSuccess?.(creado);
      } catch {
        toast.error("Error inesperado.");
      } finally {
        onPendingChange?.(false);
      }
    });
  }

  const esMercaderia = proveedorMercaderia === "si";
  const mercaderiaBloqueada = pending || !esMercaderia;

  return (
    <form id={id} onSubmit={handleSubmit} className={SPACE_Y_4_CLASS}>
      <div className={SPACE_Y_15_CLASS}>
        <Label htmlFor="nombre">NOMBRE DE PROVEEDOR</Label>
        <Input
          id="nombre"
          name="nombre"
          placeholder="EJ: DISTRIBUIDORA NORTE S.A."
          defaultValue={proveedor?.nombre ?? ""}
          required
          minLength={2}
          disabled={pending}
        />
      </div>

      <div className={SPACE_Y_15_CLASS}>
        <Label htmlFor="prefijo">PREFIJO</Label>
        <Input
          id="prefijo"
          name="prefijo"
          placeholder="EJ: PIN"
          defaultValue={proveedor?.prefijo ?? ""}
          maxLength={3}
          disabled={pending}
          className="uppercase tracking-widest"
          onChange={(e) => {
            e.target.value = e.target.value.toUpperCase().replace(/[^A-Z]/g, "");
          }}
        />
      </div>

      <div className={SPACE_Y_15_CLASS}>
        <Label htmlFor="iva">IVA</Label>
        <Select
          value={iva}
          onValueChange={(v) => setIva(v as IvaProveedorValue)}
          disabled={pending}
        >
          <SelectTrigger id="iva" className="w-full">
            <SelectValue placeholder="SELECCIONAR IVA" />
          </SelectTrigger>
          <SelectContent position="popper" side="bottom" align="start">
            <SelectItem value="SIEMPRE">SIEMPRE</SelectItem>
            <SelectItem value="NUNCA">NUNCA</SelectItem>
            <SelectItem value="PREGUNTA">PREGUNTA</SelectItem>
          </SelectContent>
        </Select>
        <input type="hidden" name="iva" value={iva} />
      </div>

      <div className={SPACE_Y_15_CLASS}>
        <ModalSiNoChoice
          label="PROVEEDOR DE MERCADERÍA"
          value={esMercaderia}
          onChange={(checked) => setProveedorMercaderia(checked ? "si" : "no")}
          disabled={pending}
        />
        <input type="hidden" name="proveedorMercaderia" value={proveedorMercaderia === "si" ? "si" : "no"} />
      </div>

      {proveedor?.idProveedorDux ? (
        <input type="hidden" name="idProveedorDux" value={proveedor.idProveedorDux} />
      ) : null}

      <div className={cn(SPACE_Y_4_CLASS, !esMercaderia && POINTER_EVENTS_NONE_OPACITY_50_CLASS)}>
      <div className={SPACE_Y_15_CLASS}>
        <ModalSiNoChoice
          label="ES FÁBRICA"
          value={esFabrica === "si"}
          onChange={(checked) => {
            setEsFabrica(checked ? "si" : "no");
            if (checked) setPedidoUrgente("no");
          }}
          disabled={mercaderiaBloqueada}
        />
        <input type="hidden" name="esFabrica" value={esFabrica} />
      </div>

      <div className={SPACE_Y_15_CLASS}>
        <ModalSiNoChoice
          label="PEDIDO URGENTE"
          value={esFabrica === "si" ? false : pedidoUrgente === "si"}
          onChange={(checked) => setPedidoUrgente(checked ? "si" : "no")}
          disabled={mercaderiaBloqueada || esFabrica === "si"}
        />
        <input type="hidden" name="pedidoUrgente" value={esFabrica === "si" ? "no" : pedidoUrgente} />
      </div>

      <div className={SPACE_Y_15_CLASS}>
        <Label>
          PLAZO PAGO (EN DÍAS)
          {esMercaderia ? (
            <span className="text-destructive" aria-hidden>
              {" "}
              *
            </span>
          ) : null}
        </Label>
        <input type="hidden" name="plazoPago1Dias" value={plazo1} />
        <input type="hidden" name="plazoPago2Dias" value={plazo2} />
        <input type="hidden" name="plazoPago3Dias" value={plazo3} />
        <input type="hidden" name="plazoPago4Dias" value={plazo4} />
        <div className={GRID_COLS_4_GAP_2_CLASS}>
          {(
            [
              { label: "1.º", value: plazo1, set: setPlazo1, required: esMercaderia },
              { label: "2.º", value: plazo2, set: setPlazo2, required: false },
              { label: "3.º", value: plazo3, set: setPlazo3, required: false },
              { label: "4.º", value: plazo4, set: setPlazo4, required: false },
            ] as const
          ).map((slot) => (
            <div key={slot.label} className="space-y-1">
              <span className={TEXT_XS_MUTED_CLASS}>{slot.label}</span>
              <Select
                value={slot.value || "none"}
                onValueChange={(v) => slot.set(v === "none" ? "" : v)}
                disabled={mercaderiaBloqueada}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder={slot.required ? "Oblig." : "—"} />
                </SelectTrigger>
                <SelectContent>
                  {!slot.required ? <SelectItem value="none">—</SelectItem> : null}
                  {PLAZO_OPTS.map((d) => (
                    <SelectItem key={d} value={d}>
                      {d}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ))}
        </div>
      </div>

      <div className={SPACE_Y_15_CLASS}>
        <Label htmlFor="tiempoEntregaEnDias">
          TIEMPO DE ENTREGA EN MERCADERÍA (EN DÍAS)
          {esMercaderia ? (
            <span className="text-destructive" aria-hidden>
              {" "}
              *
            </span>
          ) : null}
        </Label>
        <Input
          id="tiempoEntregaEnDias"
          name="tiempoEntregaEnDias"
          placeholder="EJ: 7"
          defaultValue={
            proveedor?.tiempoEntregaEnDias != null
              ? String(proveedor.tiempoEntregaEnDias)
              : ""
          }
          disabled={pending}
          readOnly={!esMercaderia}
          required={esMercaderia}
          inputMode="numeric"
        />
      </div>

      <div className={SPACE_Y_15_CLASS}>
        <Label htmlFor="coeficienteTintometrico">
          COEFICIENTE TINTOMÉTRICO
          {esMercaderia ? (
            <span className="text-destructive" aria-hidden>
              {" "}
              *
            </span>
          ) : null}
        </Label>
        <Input
          id="coeficienteTintometrico"
          name="coeficienteTintometrico"
          placeholder="EJ: 1,250000"
          defaultValue={String(proveedor?.coeficienteTintometrico ?? 1)}
          disabled={pending}
          readOnly={!esMercaderia}
          required={esMercaderia}
          inputMode="decimal"
        />
      </div>

      <div className={SPACE_Y_15_CLASS}>
        <Label htmlFor="whatsapp">
          WHATSAPP
          {esMercaderia ? (
            <span className="text-destructive" aria-hidden>
              {" "}
              *
            </span>
          ) : null}
        </Label>
        <Input
          id="whatsapp"
          name="whatsapp"
          placeholder="EJ: 5491112345678 (SIN +)"
          defaultValue={proveedor?.whatsapp ?? ""}
          disabled={pending}
          readOnly={!esMercaderia}
          required={esMercaderia}
          inputMode="numeric"
        />
      </div>
      </div>

      {!hideSubmitButton && (
        <div className="flex justify-end gap-2 pt-2">
          <SubmitButton isEdit={isEdit} pending={pending} />
        </div>
      )}
    </form>
  );
}
