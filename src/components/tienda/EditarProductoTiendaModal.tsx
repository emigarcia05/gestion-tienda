"use client";

import { useCallback, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import AppModal from "@/components/shared/AppModal";
import ModalSiNoChoice from "@/components/shared/ModalSiNoChoice";
import PxListasItemEnProducto, {
  type PxVentaItemHandle,
} from "@/components/tienda/PxListasItemEnProducto";
import ProductoTiendaCampos, {
  SIN_VALOR_PRODUCTO_TIENDA,
  camposConCatalogoCreado,
  camposProductoTiendaCompletos,
  camposProductoTiendaParaAction,
  type CamposProductoTiendaForm,
} from "@/components/tienda/ProductoTiendaCampos";
import VinculosCostoProductoTienda from "@/components/tienda/VinculosCostoProductoTienda";
import GestionarCatalogosProductoTienda, {
  type CatalogoProductoTienda,
} from "@/components/tienda/GestionarCatalogosProductoTienda";
import { editarProductoTiendaAction } from "@/actions/listaProductos";
import type { ItemTiendaParaTabla } from "@/actions/tienda";
import { useCatalogosProductoTienda } from "@/lib/hooks/useCatalogosProductoTienda";
import {
  FLEX_COL_GAP_4_CLASS,
  H_9_PY_0_CLASS,
  MODAL_FOOTER_ACTIONS_CLASS,
  MODAL_SECCION_FORM_GAP_3_CLASS,
  MODAL_SECCION_TITULO_CLASS,
} from "@/lib/ui-classes";

/** Montar con `key={item.codItem}`: el estado inicial sale del ítem. */
export default function EditarProductoTiendaModal({
  item,
  puedeVincular,
  puedeEditarCosto,
  onClose,
}: {
  item: ItemTiendaParaTabla;
  puedeVincular: boolean;
  puedeEditarCosto: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const pxVentaRef = useRef<PxVentaItemHandle>(null);
  const catalogos = useCatalogosProductoTienda(true);
  const [campos, setCampos] = useState<CamposProductoTiendaForm>({
    descripcion: item.descripcion,
    idRubro: item.idRubro ?? "",
    idSubRubro: item.idSubRubro ?? SIN_VALOR_PRODUCTO_TIENDA,
    idMarca: item.idMarca ?? "",
    idMarcaLinea: item.idMarcaLinea ?? SIN_VALOR_PRODUCTO_TIENDA,
    idPresentacion: item.idPresentacion ?? SIN_VALOR_PRODUCTO_TIENDA,
    idColor: item.idColor ?? SIN_VALOR_PRODUCTO_TIENDA,
    terminacion: item.terminacion ?? SIN_VALOR_PRODUCTO_TIENDA,
    bulto: item.bulto != null ? String(item.bulto) : "",
    precioEditable: item.precioEditable,
  });
  const [pending, setPending] = useState(false);
  const [gestionando, setGestionando] = useState<CatalogoProductoTienda | null>(null);
  const { recargar } = catalogos;
  const cerrarGestion = useCallback(() => {
    setGestionando(null);
    recargar();
  }, [recargar]);

  const puedeGuardar = camposProductoTiendaCompletos(campos) && !pending;

  async function guardar() {
    if (!puedeGuardar) return;
    setPending(true);
    try {
      const res = await editarProductoTiendaAction({
        ...camposProductoTiendaParaAction(campos),
        codTienda: item.codItem,
      });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      const px = await pxVentaRef.current?.guardar(item.codItem);
      if (px && !px.ok) {
        toast.error(px.error);
        return;
      }
      toast.success("Producto actualizado.");
      onClose();
      router.refresh();
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog open onOpenChange={(next) => !next && !pending && onClose()}>
      <AppModal
        title="EDITAR PRODUCTO"
        size="xl"
        className="max-w-[56rem]"
        actions={
          <div className={MODAL_FOOTER_ACTIONS_CLASS}>
            <Button type="button" variant="outline" disabled={pending} onClick={onClose}>
              Cancelar
            </Button>
            <Button type="button" disabled={!puedeGuardar} onClick={() => void guardar()}>
              Guardar
            </Button>
          </div>
        }
      >
        <div className={FLEX_COL_GAP_4_CLASS}>
          <section className={MODAL_SECCION_FORM_GAP_3_CLASS}>
            <h3 className={MODAL_SECCION_TITULO_CLASS}>DATOS DEL PRODUCTO</h3>
            <ProductoTiendaCampos
              campos={campos}
              onChange={(patch) => setCampos((prev) => ({ ...prev, ...patch }))}
              catalogos={catalogos}
              disabled={pending}
              onGestionar={setGestionando}
            />
          </section>
          <section className={MODAL_SECCION_FORM_GAP_3_CLASS}>
            <h3 className={MODAL_SECCION_TITULO_CLASS}>Tipo & Costo</h3>
            <VinculosCostoProductoTienda
              codTienda={item.codItem}
              descripcion={item.descripcion}
              marca={item.marca}
              rubro={item.rubro}
              subRubro={item.subRubro}
              prefijoProveedor={item.proveedorDux}
              esProductoPropioInicial={item.esProductoPropio}
              esProductoCompuestoInicial={item.esProductoCompuesto}
              puedeVincular={puedeVincular}
              puedeEditarCosto={puedeEditarCosto}
            />
          </section>
          <section className={MODAL_SECCION_FORM_GAP_3_CLASS}>
            <h3 className={MODAL_SECCION_TITULO_CLASS}>Px Venta</h3>
            <PxListasItemEnProducto
              ref={pxVentaRef}
              codTienda={item.codItem}
              disabled={pending}
            />
            <ModalSiNoChoice
              label="PX. EDITABLE"
              value={campos.precioEditable}
              onChange={(precioEditable) => setCampos((prev) => ({ ...prev, precioEditable }))}
              disabled={pending}
              className={H_9_PY_0_CLASS}
            />
          </section>
        </div>
      </AppModal>
      <GestionarCatalogosProductoTienda
        abierto={gestionando}
        onClose={cerrarGestion}
        esEditor
        altaDirecta
        rubroPadre={catalogos.rubros.find((r) => r.id === campos.idRubro) ?? null}
        marcaPadre={catalogos.marcas.find((m) => m.id === campos.idMarca) ?? null}
        onCreado={(catalogo, id) => setCampos((prev) => camposConCatalogoCreado(prev, catalogo, id))}
        onCatalogoChanged={recargar}
      />
    </Dialog>
  );
}
