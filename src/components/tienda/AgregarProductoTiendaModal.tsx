"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link2, Plus, X } from "lucide-react";
import { toast } from "sonner";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import AppModal from "@/components/shared/AppModal";
import ModalSiNoChoice from "@/components/shared/ModalSiNoChoice";
import SeleccionarProductoModal, {
  type ProductoConProveedor,
} from "@/components/tienda/SeleccionarProductoModal";
import PxListasItemEnProducto, {
  type PxVentaItemHandle,
} from "@/components/tienda/PxListasItemEnProducto";
import ProductoTiendaCampos, {
  CAMPOS_PRODUCTO_TIENDA_VACIOS,
  PRODUCTO_TIENDA_GRID_CLASS,
  SIN_VALOR_PRODUCTO_TIENDA,
  camposConCatalogoCreado,
  camposProductoTiendaCompletos,
  camposProductoTiendaParaAction,
  type CamposProductoTiendaForm,
} from "@/components/tienda/ProductoTiendaCampos";
import GestionarCatalogosProductoTienda, {
  type CatalogoProductoTienda,
} from "@/components/tienda/GestionarCatalogosProductoTienda";
import SeleccionarComponenteCompuestoModal from "@/components/tienda/SeleccionarComponenteCompuestoModal";
import TablaComponentesCompuesto, {
  aFilaComponente,
  type FilaComponente,
} from "@/components/tienda/TablaComponentesCompuesto";
import { crearProductosTiendaLoteAction } from "@/actions/listaProductos";
import {
  aplicarSugerenciaEnCampos,
  type CampoSugeridoProducto,
  type CatalogosSugerenciaProducto,
} from "@/lib/sugerirCatalogoProducto";
import {
  costoProductoCompuesto,
  parseCantidadComponente,
  type ComponenteCandidatoItem,
} from "@/lib/productoCompuesto";
import {
  useCatalogosProductoTienda,
  type CatalogosProductoTienda,
} from "@/lib/hooks/useCatalogosProductoTienda";
import type { CrearProductoTiendaItemInput } from "@/lib/validations/listaProductos";
import {
  FLEX_COL_GAP_4_CLASS,
  FLEX_W_FULL_FLEX_WRAP_JUSTIFY_END_GAP_2_CLASS,
  H_10_W_10_CLASS,
  H_9_PY_0_CLASS,
  INVISIBLE_POINTER_EVENTS_NONE_CLASS,
  MODAL_SECCION_FORM_GAP_3_CLASS,
  MODAL_SECCION_TITULO_CLASS,
} from "@/lib/ui-classes";
import { cn } from "@/lib/utils";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreado: (codTiendas: string[]) => void;
}

function etiquetaVinculo(p: ProductoConProveedor): string {
  return `[${p.proveedor.prefijo}] ${p.descripcion}`;
}

function catalogosParaSugerir(catalogos: CatalogosProductoTienda): CatalogosSugerenciaProducto {
  return {
    rubros: catalogos.rubros,
    marcas: catalogos.lineas,
    colores: catalogos.colores,
    presentaciones: catalogos.presentaciones,
  };
}

/** Un Select elegido a mano no vuelve a pisarse. Cambiar rubro o marca libera al hijo. */
function registrarEleccionManual(
  patch: Partial<CamposProductoTiendaForm>,
  manuales: Set<CampoSugeridoProducto>
): void {
  if ("idRubro" in patch) {
    manuales.add("idRubro");
    manuales.delete("idSubRubro");
  }
  if ("idSubRubro" in patch && !("idRubro" in patch)) manuales.add("idSubRubro");
  if ("idMarca" in patch) {
    manuales.add("idMarca");
    manuales.delete("idMarcaLinea");
  }
  if ("idMarcaLinea" in patch && !("idMarca" in patch)) manuales.add("idMarcaLinea");
  if ("idColor" in patch) manuales.add("idColor");
  if ("idPresentacion" in patch) manuales.add("idPresentacion");
  if ("terminacion" in patch) manuales.add("terminacion");
}

function campoDeAlta(catalogo: CatalogoProductoTienda): CampoSugeridoProducto | null {
  if (catalogo === "rubros") return "idRubro";
  if (catalogo === "subRubros") return "idSubRubro";
  if (catalogo === "marcas") return "idMarca";
  if (catalogo === "lineas") return "idMarcaLinea";
  if (catalogo === "colores") return "idColor";
  if (catalogo === "presentacion") return "idPresentacion";
  return null;
}

export default function AgregarProductoTiendaModal({ open, onOpenChange, onCreado }: Props) {
  const catalogos = useCatalogosProductoTienda(open);
  const pxVentaRef = useRef<PxVentaItemHandle>(null);
  const [campos, setCampos] = useState<CamposProductoTiendaForm>(CAMPOS_PRODUCTO_TIENDA_VACIOS);
  const [vinculo, setVinculo] = useState<ProductoConProveedor | null>(null);
  const [esPropio, setEsPropio] = useState(false);
  const [esCompuesto, setEsCompuesto] = useState(false);
  const [componentes, setComponentes] = useState<FilaComponente[]>([]);
  const [selectorComponenteAbierto, setSelectorComponenteAbierto] = useState(false);
  const [selectorAbierto, setSelectorAbierto] = useState(false);
  const [pending, setPending] = useState(false);
  const [gestionando, setGestionando] = useState<CatalogoProductoTienda | null>(null);
  const manualesRef = useRef<Set<CampoSugeridoProducto>>(new Set());
  const { recargar, rubros, lineas, colores, presentaciones } = catalogos;
  const cerrarGestion = useCallback(() => {
    setGestionando(null);
    recargar();
  }, [recargar]);

  useEffect(() => {
    if (!open) return;
    manualesRef.current.clear();
    setCampos(CAMPOS_PRODUCTO_TIENDA_VACIOS);
    setVinculo(null);
    setEsPropio(false);
    setEsCompuesto(false);
    setComponentes([]);
  }, [open]);

  useEffect(() => {
    const entrada: CatalogosSugerenciaProducto = {
      rubros,
      marcas: lineas,
      colores,
      presentaciones,
    };
    setCampos((prev) =>
      aplicarSugerenciaEnCampos(prev, entrada, manualesRef.current, SIN_VALOR_PRODUCTO_TIENDA)
    );
  }, [rubros, lineas, colores, presentaciones]);

  function cambiarCampos(patch: Partial<CamposProductoTiendaForm>) {
    if (!("descripcion" in patch) || Object.keys(patch).some((clave) => clave !== "descripcion")) {
      registrarEleccionManual(patch, manualesRef.current);
    }
    setCampos((prev) =>
      aplicarSugerenciaEnCampos(
        { ...prev, ...patch },
        catalogosParaSugerir(catalogos),
        manualesRef.current,
        SIN_VALOR_PRODUCTO_TIENDA
      )
    );
  }

  const componentesValidos =
    componentes.length > 0 && componentes.every((c) => parseCantidadComponente(c.cantidadInput) != null);
  const puedeAgregar =
    camposProductoTiendaCompletos(campos) &&
    (esPropio || !!vinculo) &&
    (!esCompuesto || componentesValidos) &&
    !pending;

  const costoElegido = useMemo(() => {
    if (esPropio && esCompuesto) {
      const costo = costoProductoCompuesto(
        componentes.map((c) => ({
          cantidad: parseCantidadComponente(c.cantidadInput) ?? 0,
          costoUnitario: c.costoUnitario,
        }))
      );
      return costo > 0 ? costo : null;
    }
    if (!esPropio && vinculo != null && vinculo.costoCompra > 0) return vinculo.costoCompra;
    return null;
  }, [esPropio, esCompuesto, componentes, vinculo]);

  const rubroSel = catalogos.rubros.find((r) => r.id === campos.idRubro);
  const rubroNombre = rubroSel?.nombre ?? null;
  const subRubroNombre = rubroSel?.subRubros.find((s) => s.id === campos.idSubRubro)?.nombre ?? null;
  const marcaNombre = catalogos.marcas.find((m) => m.id === campos.idMarca)?.nombre ?? null;

  function cambiarPropio(siguiente: boolean) {
    setEsPropio(siguiente);
    if (siguiente) setVinculo(null);
    else cambiarCompuesto(false);
  }

  function cambiarCompuesto(siguiente: boolean) {
    setEsCompuesto(siguiente);
    if (!siguiente) setComponentes([]);
  }

  function agregarComponente(item: ComponenteCandidatoItem) {
    setSelectorComponenteAbierto(false);
    setComponentes((prev) => [...prev, aFilaComponente({ ...item, cantidad: 1 })]);
  }

  function editarCantidadComponente(codTienda: string, valor: string) {
    setComponentes((prev) => prev.map((c) => (c.codTienda === codTienda ? { ...c, cantidadInput: valor } : c)));
  }

  function elegirVinculo(productos: ProductoConProveedor[]) {
    const producto = productos[0];
    if (!producto || productos.length !== 1) {
      toast.error("Elegí una sola línea de proveedor.");
      return;
    }
    setVinculo(producto);
    setSelectorAbierto(false);
  }

  function itemActual(): CrearProductoTiendaItemInput | null {
    if (!puedeAgregar) return null;
    const base = camposProductoTiendaParaAction(campos);
    return {
      ...base,
      descripcion: base.descripcion.trim().replace(/\s+/g, " ").toLocaleUpperCase("es-AR"),
      esProductoPropio: esPropio,
      codExtVinculo: esPropio ? null : (vinculo?.codigoExterno ?? null),
      esProductoCompuesto: esPropio && esCompuesto,
      componentes:
        esPropio && esCompuesto
          ? componentes.map((c) => ({
              codTienda: c.codTienda,
              cantidad: parseCantidadComponente(c.cantidadInput) ?? c.cantidad,
            }))
          : [],
    };
  }

  async function guardar(mantenerAbierto: boolean) {
    const item = itemActual();
    if (!item || pending) return;
    setPending(true);
    try {
      const res = await crearProductosTiendaLoteAction({ items: [item] });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      const codigo = res.data.codTiendas[0];
      if (codigo) {
        const px = await pxVentaRef.current?.guardar(codigo);
        if (px && !px.ok) toast.error(px.error);
      }
      toast.success(
        mantenerAbierto
          ? `Producto creado con código ${codigo}. El formulario sigue con los mismos datos.`
          : `Producto creado con código ${codigo}.`
      );
      onCreado(res.data.codTiendas);
      if (!mantenerAbierto) onOpenChange(false);
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !pending && onOpenChange(next)}>
      <AppModal
        title="NUEVO ITEM"
        size="xl"
        className="max-w-[56rem]"
        actions={
          <div className={FLEX_W_FULL_FLEX_WRAP_JUSTIFY_END_GAP_2_CLASS}>
            <Button type="button" variant="outline" disabled={pending} onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="button" disabled={!puedeAgregar} onClick={() => void guardar(false)}>
              Guardar
            </Button>
            <Button type="button" disabled={!puedeAgregar} onClick={() => void guardar(true)}>
              Guardar y crear similar
            </Button>
          </div>
        }
      >
        <div className={FLEX_COL_GAP_4_CLASS}>
          <section className={MODAL_SECCION_FORM_GAP_3_CLASS}>
            <h3 className={MODAL_SECCION_TITULO_CLASS}>DESCRIPCIÓN Y DATOS</h3>
            <ProductoTiendaCampos
              campos={campos}
              onChange={cambiarCampos}
              catalogos={catalogos}
              disabled={pending}
              autoFocus
              onGestionar={setGestionando}
            />
          </section>
          <section className={MODAL_SECCION_FORM_GAP_3_CLASS}>
            <h3 className={MODAL_SECCION_TITULO_CLASS}>Tipo & Costo</h3>
            <div className={cn(PRODUCTO_TIENDA_GRID_CLASS, "items-end")}>
              <ModalSiNoChoice label="PROD. PROPIO" value={esPropio} onChange={cambiarPropio} disabled={pending} />
              {esPropio ? (
                <ModalSiNoChoice
                  label="PROD. COMPUESTO"
                  value={esCompuesto}
                  onChange={cambiarCompuesto}
                  disabled={pending}
                />
              ) : (
                <div className={INVISIBLE_POINTER_EVENTS_NONE_CLASS} aria-hidden>
                  <ModalSiNoChoice
                    label="PROD. COMPUESTO"
                    value={false}
                    onChange={() => undefined}
                    disabled
                  />
                </div>
              )}
            </div>
            <div className="flex min-h-10 gap-2">
                {!esPropio ? (
                  <>
                    <Button
                      type="button"
                      variant="default"
                      className="h-10 min-w-0 flex-1 gap-2"
                      disabled={pending}
                      onClick={() => setSelectorAbierto(true)}
                    >
                      <Link2 className="shrink-0" aria-hidden />
                      <span
                        className={cn("truncate", vinculo && "uppercase")}
                        title={vinculo ? etiquetaVinculo(vinculo) : undefined}
                      >
                        {vinculo ? etiquetaVinculo(vinculo) : "VINCULAR PROD. PROVEEDOR"}
                      </span>
                    </Button>
                    {vinculo ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className={H_10_W_10_CLASS}
                        aria-label="Quitar CX. VINC."
                        disabled={pending}
                        onClick={() => setVinculo(null)}
                      >
                        <X />
                      </Button>
                    ) : null}
                  </>
                ) : esCompuesto ? (
                  <Button
                    type="button"
                    variant="default"
                    className="h-10 min-w-0 flex-1 gap-2"
                    disabled={pending}
                    onClick={() => setSelectorComponenteAbierto(true)}
                  >
                    <Plus className="shrink-0" aria-hidden />
                    Agregar Componente
                  </Button>
                ) : (
                  <div className="h-10 min-w-0 flex-1" aria-hidden />
                )}
            </div>
            {esPropio && esCompuesto ? (
              <TablaComponentesCompuesto
                filas={componentes}
                bloqueado={pending}
                onCantidadChange={editarCantidadComponente}
                onQuitar={(cod) => setComponentes((prev) => prev.filter((c) => c.codTienda !== cod))}
              />
            ) : null}
          </section>
          <section className={MODAL_SECCION_FORM_GAP_3_CLASS}>
            <h3 className={MODAL_SECCION_TITULO_CLASS}>Px Venta</h3>
            <PxListasItemEnProducto
              ref={pxVentaRef}
              codTienda={null}
              costoCompra={costoElegido}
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
      <SeleccionarProductoModal
        open={selectorAbierto}
        onClose={() => setSelectorAbierto(false)}
        onSeleccionar={elegirVinculo}
        seleccionMultiple={false}
        excluirItemTiendaId=""
        itemDescripcion={campos.descripcion.trim().toLocaleUpperCase("es-AR") || "NUEVO PRODUCTO"}
        marca={marcaNombre}
        rubro={rubroNombre}
        subRubro={subRubroNombre}
      />
      {selectorComponenteAbierto ? (
        <SeleccionarComponenteCompuestoModal
          codTienda={null}
          excluir={componentes.map((c) => c.codTienda)}
          onSeleccionar={agregarComponente}
          onClose={() => setSelectorComponenteAbierto(false)}
        />
      ) : null}
      <GestionarCatalogosProductoTienda
        abierto={gestionando}
        onClose={cerrarGestion}
        esEditor
        altaDirecta
        rubroPadre={rubroSel ?? null}
        marcaPadre={catalogos.marcas.find((m) => m.id === campos.idMarca) ?? null}
        onCreado={(catalogo, id) => {
          const campo = campoDeAlta(catalogo);
          if (campo) manualesRef.current.add(campo);
          if (catalogo === "rubros") manualesRef.current.delete("idSubRubro");
          if (catalogo === "marcas") manualesRef.current.delete("idMarcaLinea");
          setCampos((prev) =>
            aplicarSugerenciaEnCampos(
              camposConCatalogoCreado(prev, catalogo, id),
              catalogosParaSugerir(catalogos),
              manualesRef.current,
              SIN_VALOR_PRODUCTO_TIENDA
            )
          );
        }}
        onCatalogoChanged={recargar}
      />
    </Dialog>
  );
}
