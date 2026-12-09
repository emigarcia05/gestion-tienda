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

const FILTRO_TODOS = "todos";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  rubroId: string;
  subrubroId: string;
  calidadId: string;
  rubroNombre: string;
  subrubroNombre: string;
  pendingId: string | null;
  onElegir: (codExt: string) => void;
}

export default function AgregarItemCompraAnalisisCatModal({
  open,
  onOpenChange,
  rubroId,
  subrubroId,
  calidadId,
  rubroNombre,
  subrubroNombre,
  pendingId,
  onElegir,
}: Props) {
  const titulo = [rubroNombre, subrubroNombre].filter((parte) => parte.trim()).join(" · ");
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <AppModal
        title="Agregar ítem"
        size="lg"
        bodyClassName="flex flex-col min-h-0 max-h-[min(28rem,62vh)]"
        scrollBody={false}
        actions={
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Volver
          </Button>
        }
      >
        <div className="flex min-h-0 flex-1 flex-col">
          <p className="px-1 pb-2 text-center text-sm font-semibold uppercase tracking-wide text-foreground">
            {titulo}
          </p>
          {open ? (
            <ListaItems
              rubroId={rubroId}
              subrubroId={subrubroId}
              calidadId={calidadId}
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
  rubroId,
  subrubroId,
  calidadId,
  pendingId,
  onElegir,
}: {
  rubroId: string;
  subrubroId: string;
  calidadId: string;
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
      rubroId,
      subrubroId,
      calidadId,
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
      <div className="shrink-0 pb-2">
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
      <div className="shrink-0 pb-2">
        <FiltroBusquedaInput
          id="analisis-cat-buscar-item-compra"
          placeholder="DESCRIPCION..."
          value={q}
          onChange={handleQChange}
          isDebouncing={isDebouncing}
          inputRef={ref}
        />
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {cargando ? (
          <p className="flex items-center gap-2 px-1 py-4 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" aria-hidden />
            Buscando ítems…
          </p>
        ) : !consulto ? (
          <p className="px-1 py-4 text-sm text-muted-foreground">
            Elegí proveedor o marca, o escribí al menos 2 letras.
          </p>
        ) : items.length === 0 ? (
          <p className="px-1 py-4 text-sm text-muted-foreground">Ningún ítem coincide.</p>
        ) : (
          <ul className="flex flex-col">
            {items.map((item) => (
              <li key={item.id} className="border-b border-border">
                <Button
                  type="button"
                  variant="ghost"
                  className="h-auto w-full justify-start rounded-none px-2 py-2 text-left font-normal"
                  disabled={pendingId != null}
                  onClick={() => onElegir(item.id)}
                >
                  <span className="block min-w-0">
                    <span className="block truncate">{item.descripcion || item.id}</span>
                    <span className="block truncate text-xs text-muted-foreground">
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
