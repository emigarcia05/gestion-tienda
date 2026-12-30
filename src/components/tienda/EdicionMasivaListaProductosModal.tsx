"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { edicionMasivaListaProductosAction } from "@/actions/listaProductos";
import AppModal from "@/components/shared/AppModal";
import ModalMicroLabel from "@/components/shared/ModalMicroLabel";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useCatalogosProductoTienda } from "@/lib/hooks/useCatalogosProductoTienda";
import { TERMINACIONES_PROD_LISTA } from "@/lib/prodListaTerminacion";
import {
  FLEX_COL_GAP_4_CLASS,
  FLEX_MIN_W_0_COL_GAP_1_CLASS,
  GRID_COLS_2_GAP_3_CLASS,
  TEXT_SM_FOREGROUND_CLASS,
  W_FULL_MIN_W_0_CLASS,
} from "@/lib/ui-classes";

const SIN_CAMBIO = "sin-cambio";

type Valores = {
  idMarca: string;
  idMarcaLinea: string;
  idRubro: string;
  idSubRubro: string;
  idPresentacion: string;
  idColor: string;
  terminacion: string;
};

const VALORES_VACIOS: Valores = {
  idMarca: SIN_CAMBIO,
  idMarcaLinea: SIN_CAMBIO,
  idRubro: SIN_CAMBIO,
  idSubRubro: SIN_CAMBIO,
  idPresentacion: SIN_CAMBIO,
  idColor: SIN_CAMBIO,
  terminacion: SIN_CAMBIO,
};

function elegido(valor: string): string | undefined {
  return valor === SIN_CAMBIO ? undefined : valor;
}

export default function EdicionMasivaListaProductosModal({
  open,
  onOpenChange,
  filtros,
  total,
  onGuardado,
}: {
  open: boolean;
  onOpenChange: (abierto: boolean) => void;
  filtros: {
    q: string;
    rubro: string;
    subRubro: string;
    marca: string;
    linea: string;
    color: string;
    presentacion: string;
    vinculado: string;
  };
  total: number;
  onGuardado: () => void;
}) {
  const catalogos = useCatalogosProductoTienda(open);
  const [valores, setValores] = useState<Valores>(VALORES_VACIOS);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    if (open) setValores(VALORES_VACIOS);
  }, [open]);

  const lineas = useMemo(() => {
    if (valores.idMarca !== SIN_CAMBIO) {
      return catalogos.lineas.find((marca) => marca.id === valores.idMarca)?.lineas ?? [];
    }
    return catalogos.lineas.flatMap((marca) =>
      marca.lineas.map((linea) => ({ id: linea.id, nombre: `${marca.nombre} · ${linea.nombre}` }))
    );
  }, [catalogos.lineas, valores.idMarca]);

  const subRubros = useMemo(() => {
    if (valores.idRubro !== SIN_CAMBIO) {
      return catalogos.rubros.find((rubro) => rubro.id === valores.idRubro)?.subRubros ?? [];
    }
    return catalogos.rubros.flatMap((rubro) =>
      rubro.subRubros.map((sub) => ({ id: sub.id, nombre: `${rubro.nombre} · ${sub.nombre}` }))
    );
  }, [catalogos.rubros, valores.idRubro]);

  const hayValor = Object.values(valores).some((valor) => valor !== SIN_CAMBIO);

  function cambiarMarca(idMarca: string) {
    const deLaMarca = catalogos.lineas.find((marca) => marca.id === idMarca)?.lineas ?? [];
    setValores((prev) => ({
      ...prev,
      idMarca,
      idMarcaLinea:
        idMarca !== SIN_CAMBIO && !deLaMarca.some((linea) => linea.id === prev.idMarcaLinea)
          ? SIN_CAMBIO
          : prev.idMarcaLinea,
    }));
  }

  function cambiarRubro(idRubro: string) {
    const delRubro = catalogos.rubros.find((rubro) => rubro.id === idRubro)?.subRubros ?? [];
    setValores((prev) => ({
      ...prev,
      idRubro,
      idSubRubro:
        idRubro !== SIN_CAMBIO && !delRubro.some((sub) => sub.id === prev.idSubRubro)
          ? SIN_CAMBIO
          : prev.idSubRubro,
    }));
  }

  async function guardar() {
    setGuardando(true);
    try {
      const res = await edicionMasivaListaProductosAction({
        ...filtros,
        idMarca: elegido(valores.idMarca),
        idMarcaLinea: elegido(valores.idMarcaLinea),
        idRubro: elegido(valores.idRubro),
        idSubRubro: elegido(valores.idSubRubro),
        idPresentacion: elegido(valores.idPresentacion),
        idColor: elegido(valores.idColor),
        terminacion: elegido(valores.terminacion),
      });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success(
        res.data.actualizados === 1
          ? "Se actualizó 1 producto."
          : `Se actualizaron ${res.data.actualizados} productos.`
      );
      setValores(VALORES_VACIOS);
      onOpenChange(false);
      onGuardado();
    } finally {
      setGuardando(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(siguiente) => {
        if (!guardando) onOpenChange(siguiente);
      }}
    >
      <AppModal
        size="lg"
        title="EDICION MASIVA"
        actions={
          <>
            <Button type="button" variant="outline" disabled={guardando} onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="button" disabled={guardando || !hayValor || total === 0} onClick={() => void guardar()}>
              {guardando ? "Actualizando…" : "Actualizar"}
            </Button>
          </>
        }
      >
        <div className={FLEX_COL_GAP_4_CLASS}>
          <p className={TEXT_SM_FOREGROUND_CLASS}>
            {total === 0
              ? "No hay productos en el filtro."
              : `Se actualizan ${total.toLocaleString("es-AR")} productos del filtro. Un campo vacío no se cambia.`}
          </p>
          <div className={GRID_COLS_2_GAP_3_CLASS}>
            <Campo
              label="MARCA"
              value={valores.idMarca}
              onChange={cambiarMarca}
              opciones={catalogos.marcas}
              disabled={guardando}
            />
            <Campo
              label="LÍNEA"
              value={valores.idMarcaLinea}
              onChange={(idMarcaLinea) => setValores((prev) => ({ ...prev, idMarcaLinea }))}
              opciones={lineas}
              disabled={guardando}
            />
            <Campo
              label="RUBRO"
              value={valores.idRubro}
              onChange={cambiarRubro}
              opciones={catalogos.rubros}
              disabled={guardando}
            />
            <Campo
              label="SUB-RUBRO"
              value={valores.idSubRubro}
              onChange={(idSubRubro) => setValores((prev) => ({ ...prev, idSubRubro }))}
              opciones={subRubros}
              disabled={guardando}
            />
            <Campo
              label="PRESENTACIÓN"
              value={valores.idPresentacion}
              onChange={(idPresentacion) => setValores((prev) => ({ ...prev, idPresentacion }))}
              opciones={catalogos.presentaciones}
              disabled={guardando}
            />
            <Campo
              label="COLOR"
              value={valores.idColor}
              onChange={(idColor) => setValores((prev) => ({ ...prev, idColor }))}
              opciones={catalogos.colores}
              disabled={guardando}
            />
            <Campo
              label="TERMINACIÓN"
              value={valores.terminacion}
              onChange={(terminacion) => setValores((prev) => ({ ...prev, terminacion }))}
              opciones={TERMINACIONES_PROD_LISTA.map((nombre) => ({ id: nombre, nombre }))}
              disabled={guardando}
            />
          </div>
        </div>
      </AppModal>
    </Dialog>
  );
}

function Campo({
  label,
  value,
  onChange,
  opciones,
  disabled,
}: {
  label: string;
  value: string;
  onChange: (valor: string) => void;
  opciones: { id: string; nombre: string }[];
  disabled: boolean;
}) {
  return (
    <div className={FLEX_MIN_W_0_COL_GAP_1_CLASS}>
      <ModalMicroLabel>{label}</ModalMicroLabel>
      <Select value={value} onValueChange={onChange} disabled={disabled}>
        <SelectTrigger className={W_FULL_MIN_W_0_CLASS}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={SIN_CAMBIO}>SIN CAMBIO</SelectItem>
          {opciones.map((opcion) => (
            <SelectItem key={opcion.id} value={opcion.id}>
              {opcion.nombre}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
