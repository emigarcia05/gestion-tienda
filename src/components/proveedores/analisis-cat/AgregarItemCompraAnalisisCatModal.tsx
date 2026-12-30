"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Dialog } from "@/components/ui/dialog";
import AppModal from "@/components/shared/AppModal";
import FiltroBusquedaInput from "@/components/shared/FiltroBusquedaInput";
import { Button } from "@/components/ui/button";
import {
  FiltroIndividualContainer,
  SELECT_TRIGGER_FILTER_CLASS,
} from "@/components/FilterBar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  buscarItemsProveedorAnalisisCatAction,
  listarFiltrosItemCompraAnalisisCatAction,
} from "@/actions/analisisCatFamilias";
import { useFiltrosConBusqueda } from "@/lib/hooks/useFiltrosConBusqueda";
import type { ItemProveedorDisponibleAnalisisCat } from "@/services/analisisCatFamilias.service";
import {
  BLOCK_TRUNCATE_CLASS,
  BLOCK_TRUNCATE_TEXT_XS_MUTED_CLASS,
  BORDER_B_BORDER_CLASS,
  FLEX_COL_CLASS,
  FLEX_COL_MIN_H_0_MAX_H_MIN_28REM_62VH_CLASS,
  FLEX_MIN_H_0_FLEX_1_COL_CLASS,
  MIN_H_0_FLEX_1_OVERFLOW_Y_AUTO_CLASS,
  PX_1_PB_2_TEXT_CENTER_SM_SEMIBOLD_UPPER_TRACKING_CLASS,
  PX_1_PY_4_TEXT_SM_MUTED_CLASS,
  SHRINK_0_PB_2_CLASS,
} from "@/lib/ui-classes";

const FILTRO_TODOS = "todos";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  combinacionId: string;
  titulo: string;
  pendingId: string | null;
  onElegir: (codExt: string) => void;
}

export default function AgregarItemCompraAnalisisCatModal({
  open,
  onOpenChange,
  combinacionId,
  titulo,
  pendingId,
  onElegir,
}: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <AppModal
        title="Agregar ítem"
        size="lg"
        bodyClassName={FLEX_COL_MIN_H_0_MAX_H_MIN_28REM_62VH_CLASS}
        scrollBody={false}
        actions={
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Volver
          </Button>
        }
      >
        <div className={FLEX_MIN_H_0_FLEX_1_COL_CLASS}>
          <p className={PX_1_PB_2_TEXT_CENTER_SM_SEMIBOLD_UPPER_TRACKING_CLASS}>
            {titulo}
          </p>
          {open ? (
            <ListaItems
              combinacionId={combinacionId}
              pendingId={pendingId}
              onElegir={onElegir}
            />
          ) : null}
        </div>
      </AppModal>
    </Dialog>
  );
}

function ListaItems({
  combinacionId,
  pendingId,
  onElegir,
}: {
  combinacionId: string;
  pendingId: string | null;
  onElegir: (codExt: string) => void;
}) {
  const [items, setItems] = useState<ItemProveedorDisponibleAnalisisCat[]>([]);
  const [cargando, setCargando] = useState(false);
  const [consulto, setConsulto] = useState(false);
  const [proveedores, setProveedores] = useState<{ id: string; nombre: string }[]>([]);
  const [marcas, setMarcas] = useState<string[]>([]);
  const [proveedorId, setProveedorId] = useState(FILTRO_TODOS);
  const [marca, setMarca] = useState(FILTRO_TODOS);
  const seq = useRef(0);

  useEffect(() => {
    let vivo = true;
    const id = proveedorId === FILTRO_TODOS ? undefined : proveedorId;
    void listarFiltrosItemCompraAnalisisCatAction(id ? { proveedorId: id } : {}).then((res) => {
      if (!vivo) return;
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      setProveedores(res.data.proveedores);
      setMarcas(res.data.marcas);
    });
    return () => {
      vivo = false;
    };
  }, [proveedorId]);

  async function buscar(texto: string, prov: string, marcaSel: string) {
    const q = texto.trim();
    const hayFiltro = prov !== FILTRO_TODOS || marcaSel !== FILTRO_TODOS;
    if (q.length < 2 && !hayFiltro) {
      seq.current += 1;
      setItems([]);
      setConsulto(false);
      setCargando(false);
      return;
    }
    const actual = ++seq.current;
    setCargando(true);
    setConsulto(true);
    const res = await buscarItemsProveedorAnalisisCatAction({
      combinacionId,
      q,
      ...(prov !== FILTRO_TODOS ? { proveedorId: prov } : {}),
      ...(marcaSel !== FILTRO_TODOS ? { marca: marcaSel } : {}),
    });
    if (seq.current !== actual) return;
    setCargando(false);
    if (!res.ok) {
      toast.error(res.error);
      setItems([]);
      return;
    }
    setItems(res.data);
  }

  const { q, handleQChange, isDebouncing, ref } = useFiltrosConBusqueda({
    qActual: "",
    debounceMs: 300,
    onDebouncedSearch: (valor) => {
      void buscar(valor, proveedorId, marca);
    },
  });

  function elegirProveedor(id: string) {
    setProveedorId(id);
    setMarca(FILTRO_TODOS);
    void buscar(q, id, FILTRO_TODOS);
  }

  function elegirMarca(valor: string) {
    setMarca(valor);
    void buscar(q, proveedorId, valor);
  }

  return (
    <>
      <div className={SHRINK_0_PB_2_CLASS}>
        <div className="grid w-full grid-cols-2 gap-3">
          <FiltroIndividualContainer
            activo={proveedorId !== FILTRO_TODOS}
            onLimpiar={() => elegirProveedor(FILTRO_TODOS)}
          >
            <Select value={proveedorId} onValueChange={elegirProveedor}>
              <SelectTrigger id="analisis-cat-item-proveedor" className={SELECT_TRIGGER_FILTER_CLASS} aria-label="PROVEEDOR">
                <SelectValue placeholder="PROVEEDOR" />
              </SelectTrigger>
              <SelectContent position="popper" side="bottom" align="start" className="select-content-filtro">
                <SelectItem value={FILTRO_TODOS}>TODOS</SelectItem>
                {proveedores.map((proveedor) => (
                  <SelectItem key={proveedor.id} value={proveedor.id}>
                    {proveedor.nombre}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FiltroIndividualContainer>
          <FiltroIndividualContainer
            activo={marca !== FILTRO_TODOS}
            onLimpiar={() => elegirMarca(FILTRO_TODOS)}
          >
            <Select value={marca} onValueChange={elegirMarca}>
              <SelectTrigger id="analisis-cat-item-marca" className={SELECT_TRIGGER_FILTER_CLASS} aria-label="MARCA">
                <SelectValue placeholder="MARCA" />
              </SelectTrigger>
              <SelectContent position="popper" side="bottom" align="start" className="select-content-filtro">
                <SelectItem value={FILTRO_TODOS}>TODOS</SelectItem>
                {marcas.map((nombre) => (
                  <SelectItem key={nombre} value={nombre}>
                    {nombre}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FiltroIndividualContainer>
        </div>
      </div>
      <div className={SHRINK_0_PB_2_CLASS}>
        <FiltroBusquedaInput
          id="analisis-cat-buscar-item-compra"
          placeholder="DESCRIPCION..."
          value={q}
          onChange={handleQChange}
          isDebouncing={isDebouncing}
          inputRef={ref}
        />
      </div>
      <div className={MIN_H_0_FLEX_1_OVERFLOW_Y_AUTO_CLASS}>
        {cargando ? (
          <p className="flex items-center gap-2 px-1 py-4 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" aria-hidden />
            Buscando ítems…
          </p>
        ) : !consulto ? (
          <p className={PX_1_PY_4_TEXT_SM_MUTED_CLASS}>
            Elegí proveedor o marca, o escribí al menos 2 letras.
          </p>
        ) : items.length === 0 ? (
          <p className={PX_1_PY_4_TEXT_SM_MUTED_CLASS}>Ningún ítem coincide.</p>
        ) : (
          <ul className={FLEX_COL_CLASS}>
            {items.map((item) => (
              <li key={item.id} className={BORDER_B_BORDER_CLASS}>
                <Button
                  type="button"
                  variant="ghost"
                  className="h-auto w-full justify-start rounded-none px-2 py-2 text-left font-normal"
                  disabled={pendingId != null}
                  onClick={() => onElegir(item.id)}
                >
                  <span className="block min-w-0">
                    <span className={BLOCK_TRUNCATE_CLASS}>{item.descripcion || item.id}</span>
                    <span className={BLOCK_TRUNCATE_TEXT_XS_MUTED_CLASS}>
                      {[item.proveedor, item.marca].filter(Boolean).join(" · ")}
                    </span>
                  </span>
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
