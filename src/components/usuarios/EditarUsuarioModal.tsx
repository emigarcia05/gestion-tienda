"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Dialog } from "@/components/ui/dialog";
import AppModal from "@/components/shared/AppModal";
import ModalMicroLabel from "@/components/shared/ModalMicroLabel";
import FiltroMultiSelect from "@/components/shared/FiltroMultiSelect";
import ModalSiNoChoice from "@/components/shared/ModalSiNoChoice";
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
  actualizarUsuarioPersonalAction,
  crearUsuarioPersonalAction,
} from "@/actions/globalPersonal";
import type { GlobalPersonalItem } from "@/services/globalPersonal.service";
import {
  MODULOS_PERMITIDOS_USUARIO,
  ordenarModulosPermitidos,
  type VistaTablero,
} from "@/lib/usuarios";
import {
  SUCURSALES_PREFERIDAS,
  type SucursalPreferida,
} from "@/lib/sucursalPreferida";
import type { MainAppAreaId } from "@/lib/main-app-areas";
import {
  FLEX_COL_GAP_1_CLASS,
  FLEX_COL_GAP_2_CLASS,
  FLEX_COL_GAP_4_CLASS,
  INPUT_FILTRO_W_FULL_CLASS,
  MODAL_FOOTER_ACTIONS_CLASS,
  TEXT_SM_FONT_MEDIUM_UPPER_FOREGROUND_CLASS,
} from "@/lib/ui-classes";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item: GlobalPersonalItem | null;
  onSuccess?: () => void;
}

const SUCURSAL_VACIA = "none";

export default function EditarUsuarioModal({
  open,
  onOpenChange,
  item,
  onSuccess,
}: Props) {
  const esAlta = item == null;
  const [nombre, setNombre] = useState("");
  const [idDux, setIdDux] = useState("");
  const [sucursal, setSucursal] = useState<SucursalPreferida | "">("");
  const [modulos, setModulos] = useState<MainAppAreaId[]>([]);
  const [titularFinanciero, setTitularFinanciero] = useState(false);
  const [superUsuario, setSuperUsuario] = useState(false);
  const [vistaTablero, setVistaTablero] = useState<VistaTablero>("gerente");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (item) {
      setNombre(item.nombrePersonal);
      setIdDux(item.idDux ?? "");
      setSucursal(item.sucursalPorDefecto ?? "");
      setModulos(item.modulosPermitidos);
      setTitularFinanciero(item.titularFinanciero);
      setSuperUsuario(item.superUsuario);
      setVistaTablero(item.vistaTablero);
      return;
    }
    setNombre("");
    setIdDux("");
    setSucursal("");
    setModulos([]);
    setTitularFinanciero(false);
    setSuperUsuario(false);
    setVistaTablero("gerente");
  }, [open, item]);

  const puedeGuardar =
    (superUsuario || modulos.length > 0) && (esAlta ? nombre.trim() !== "" : item != null);

  async function handleSubmit() {
    if (saving || !puedeGuardar) return;
    setSaving(true);
    try {
      const sucursalPorDefecto = sucursal === "" ? null : sucursal;
      const idDuxValor = idDux.trim() === "" ? null : idDux.trim();
      const res = esAlta
        ? await crearUsuarioPersonalAction({
            nombrePersonal: nombre,
            idDux: idDuxValor,
            sucursalPorDefecto,
            modulosPermitidos: modulos,
            titularFinanciero,
            superUsuario,
            vistaTablero,
          })
        : item
          ? await actualizarUsuarioPersonalAction({
              idPersonal: item.idPersonal,
              idDux: item.idDux,
              sucursalPorDefecto,
              modulosPermitidos: modulos,
              titularFinanciero,
              superUsuario,
              vistaTablero,
            })
          : { ok: false as const, error: "Usuario no encontrado." };
      if (!res.ok) {
        toast.error(res.error ?? "No se pudo guardar.");
        return;
      }
      toast.success(esAlta ? "Usuario creado." : "Usuario actualizado.");
      onOpenChange(false);
      onSuccess?.();
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (saving && !next) return;
        onOpenChange(next);
      }}
    >
      <AppModal
        title={esAlta ? "CREAR USUARIO" : "EDITAR USUARIO"}
        size="md"
        scrollBody
        hideBodyScrollbars
        actions={
          <div className={MODAL_FOOTER_ACTIONS_CLASS}>
            <Button
              type="button"
              variant="outline"
              disabled={saving}
              onClick={() => onOpenChange(false)}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              disabled={saving || !puedeGuardar}
              onClick={() => void handleSubmit()}
            >
              Guardar
            </Button>
          </div>
        }
      >
        <div className={FLEX_COL_GAP_4_CLASS}>
          {esAlta ? (
            <div className={FLEX_COL_GAP_1_CLASS}>
              <ModalMicroLabel>Nombre</ModalMicroLabel>
              <Input
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                placeholder="NOMBRE"
                disabled={saving}
                aria-label="Nombre"
                className="uppercase"
              />
            </div>
          ) : (
            <div className={FLEX_COL_GAP_1_CLASS}>
              <ModalMicroLabel>Nombre</ModalMicroLabel>
              <p className={TEXT_SM_FONT_MEDIUM_UPPER_FOREGROUND_CLASS}>
                {item?.nombrePersonal ?? ""}
              </p>
            </div>
          )}
          {esAlta ? (
            <div className={FLEX_COL_GAP_1_CLASS}>
              <ModalMicroLabel>ID DUX</ModalMicroLabel>
              <Input
                value={idDux}
                onChange={(e) => setIdDux(e.target.value)}
                placeholder="ID DUX (OPCIONAL)"
                inputMode="numeric"
                disabled={saving}
                aria-label="ID DUX"
              />
            </div>
          ) : null}
          <div className={FLEX_COL_GAP_1_CLASS}>
            <ModalMicroLabel>Sucursal Por Defecto</ModalMicroLabel>
            <Select
              value={sucursal || SUCURSAL_VACIA}
              onValueChange={(v) =>
                setSucursal(v === SUCURSAL_VACIA ? "" : (v as SucursalPreferida))
              }
              disabled={saving}
            >
              <SelectTrigger
                className={INPUT_FILTRO_W_FULL_CLASS}
                aria-label="Sucursal Por Defecto"
              >
                <SelectValue placeholder="SUCURSAL POR DEFECTO" />
              </SelectTrigger>
              <SelectContent
                position="popper"
                side="bottom"
                align="start"
                className="select-content-filtro"
              >
                <SelectItem value={SUCURSAL_VACIA}>SIN SUCURSAL</SelectItem>
                {SUCURSALES_PREFERIDAS.map((s) => (
                  <SelectItem key={s.value} value={s.value}>
                    {s.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className={FLEX_COL_GAP_2_CLASS}>
            <ModalMicroLabel>Módulos Permitidos</ModalMicroLabel>
            <ModalSiNoChoice
              label="SUPER (TODOS LOS MÓDULOS)"
              value={superUsuario}
              onChange={setSuperUsuario}
              disabled={saving}
            />
            <FiltroMultiSelect
              opciones={MODULOS_PERMITIDOS_USUARIO.map((m) => ({
                value: m.id,
                label: m.label,
              }))}
              selected={
                superUsuario ? MODULOS_PERMITIDOS_USUARIO.map((m) => m.id) : modulos
              }
              onChange={(values) => setModulos(ordenarModulosPermitidos(values))}
              placeholder="MÓDULOS PERMITIDOS"
              ariaLabel="Módulos permitidos"
              disabled={saving || superUsuario}
            />
          </div>
          <div className={FLEX_COL_GAP_1_CLASS}>
            <ModalMicroLabel>Tablero de control</ModalMicroLabel>
            <Select
              value={vistaTablero}
              onValueChange={(valor) => {
                if (valor === "gerente" || valor === "vendedor") setVistaTablero(valor);
              }}
              disabled={saving}
            >
              <SelectTrigger className={INPUT_FILTRO_W_FULL_CLASS} aria-label="Tablero de control">
                <SelectValue />
              </SelectTrigger>
              <SelectContent
                position="popper"
                side="bottom"
                align="start"
                className="select-content-filtro"
              >
                <SelectItem value="gerente">GERENTE</SelectItem>
                <SelectItem value="vendedor">VENDEDOR</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className={FLEX_COL_GAP_1_CLASS}>
            <ModalSiNoChoice
              label="TITULAR FINANCIERO"
              value={titularFinanciero}
              onChange={setTitularFinanciero}
              disabled={saving}
            />
          </div>
        </div>
      </AppModal>
    </Dialog>
  );
}
