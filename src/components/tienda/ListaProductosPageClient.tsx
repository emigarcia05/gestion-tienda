"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { Boxes, FolderTree, Layers, Palette, Plus, RefreshCw, Ruler, Tags } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import AppModal from "@/components/shared/AppModal";
import ClassicFilteredTableLayout from "@/components/shared/ClassicFilteredTableLayout";
import PaginacionTabla from "@/components/shared/PaginacionTabla";
import ToolbarActionButton from "@/components/shared/ToolbarActionButton";
import FiltrosTienda from "@/components/tienda/FiltrosTienda";
import TablaTienda from "@/components/tienda/TablaTienda";
import AgregarProductoTiendaModal from "@/components/tienda/AgregarProductoTiendaModal";
import GestionarFamiliasModal from "@/components/tienda/GestionarFamiliasModal";
import GestionarLineasMarcaModal from "@/components/tienda/GestionarLineasMarcaModal";
import GestionarCatalogosProductoTienda, {
  type CatalogoProductoTienda,
} from "@/components/tienda/GestionarCatalogosProductoTienda";
import { actualizarValoresDesdeDescripcionAction } from "@/actions/listaProductos";
import type { ItemTiendaParaTabla } from "@/actions/tienda";
import { GP_ROUTES } from "@/lib/gestionProductosRoutes";
import { PAGE_SIZE } from "@/lib/pagination";
import { PERMISOS, puede, type Rol } from "@/lib/permisos";

export type FiltrosListaProductosUrl = {
  q: string;
  rubro: string;
  marca: string;
  linea: string;
  color: string;
  presentacion: string;
  vinculado: string;
};

interface Props {
  items: ItemTiendaParaTabla[];
  total: number;
  totalPaginas: number;
  marcas: string[];
  rubros: string[];
  lineas: string[];
  colores: string[];
  presentaciones: string[];
  rol: Rol;
  esEditor: boolean;
  filtros: FiltrosListaProductosUrl;
  paginaNum: number;
}

export default function ListaProductosPageClient({
  items,
  total,
  totalPaginas,
  marcas,
  rubros,
  lineas,
  colores,
  presentaciones,
  rol,
  esEditor,
  filtros,
  paginaNum,
}: Props) {
  const router = useRouter();
  const [agregarAbierto, setAgregarAbierto] = useState(false);
  const [confirmarValores, setConfirmarValores] = useState(false);
  const [actualizandoValores, setActualizandoValores] = useState(false);
  const [familiasAbiertas, setFamiliasAbiertas] = useState(false);
  const [lineasAbiertas, setLineasAbiertas] = useState(false);
  const [gestionando, setGestionando] = useState<CatalogoProductoTienda | null>(null);
  const puedeEditarCxProd = puede(rol, PERMISOS.cxPxTienda.acceso);
  const cerrarGestion = useCallback(() => setGestionando(null), []);

  const refrescar = () => router.refresh();

  async function actualizarValoresDescripcion() {
    setActualizandoValores(true);
    try {
      const res = await actualizarValoresDesdeDescripcionAction();
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success(
        res.data.actualizados === 0
          ? "No había valores para cambiar."
          : `Se actualizaron ${res.data.actualizados} productos.`
      );
      setConfirmarValores(false);
      refrescar();
    } finally {
      setActualizandoValores(false);
    }
  }

  const actions = (
    <>
      {esEditor ? (
        <Button type="button" size="sm" onClick={() => setAgregarAbierto(true)}>
          <Plus className="h-4 w-4" aria-hidden />
          Nuevo Item
        </Button>
      ) : null}
      {esEditor ? (
        <ToolbarActionButton
          type="button"
          size="sm"
          variant="outline"
          label="Act. Valores Descripción"
          icon={<RefreshCw />}
          onClick={() => setConfirmarValores(true)}
        />
      ) : null}
      <Button type="button" size="sm" variant="outline" onClick={() => setGestionando("marcas")}>
        <Tags className="h-4 w-4" aria-hidden />
        Gestionar Marcas
      </Button>
      <Button type="button" size="sm" variant="outline" onClick={() => setLineasAbiertas(true)}>
        <Layers className="h-4 w-4" aria-hidden />
        Gestionar Líneas
      </Button>
      <Button type="button" size="sm" variant="outline" onClick={() => setGestionando("rubros")}>
        <FolderTree className="h-4 w-4" aria-hidden />
        Gestionar Rubros
      </Button>
      <Button type="button" size="sm" variant="outline" onClick={() => setGestionando("colores")}>
        <Palette className="h-4 w-4" aria-hidden />
        Gestionar Colores
      </Button>
      <Button type="button" size="sm" variant="outline" onClick={() => setGestionando("presentacion")}>
        <Ruler className="h-4 w-4" aria-hidden />
        Gestionar Presentación
      </Button>
      <Button type="button" size="sm" variant="outline" onClick={() => setFamiliasAbiertas(true)}>
        <Boxes className="h-4 w-4" aria-hidden />
        Gestionar Familias
      </Button>
    </>
  );

  return (
    <div className="area-page-shell bg-gris">
      <ClassicFilteredTableLayout
        title="Lista Productos"
        actions={actions}
        filters={
          <FiltrosTienda
            marcas={marcas}
            rubros={rubros}
            lineas={lineas}
            colores={colores}
            presentaciones={presentaciones}
            qActual={filtros.q}
            marcaActual={filtros.marca}
            rubroActual={filtros.rubro}
            lineaActual={filtros.linea}
            colorActual={filtros.color}
            presentacionActual={filtros.presentacion}
            vinculadoActual={filtros.vinculado}
          />
        }
      >
        <div className="flex h-full min-h-0 flex-col gap-0.5">
          <div className="contenedor-tabla-gestion no-scroll-x flex-1 min-h-0">
            <TablaTienda items={items} rol={rol} puedeEditarCxProd={puedeEditarCxProd} esEditor={esEditor} />
          </div>
          {totalPaginas > 1 ? (
            <div className="flex shrink-0 justify-end pt-2">
              <PaginacionTabla
                basePath={GP_ROUTES.analisisPrecios.listaPropia.listaProductos}
                params={filtros}
                paginaActual={paginaNum}
                totalPaginas={totalPaginas}
                total={total}
                pageSize={PAGE_SIZE}
              />
            </div>
          ) : null}
        </div>
      </ClassicFilteredTableLayout>

      <AgregarProductoTiendaModal
        open={agregarAbierto}
        onOpenChange={setAgregarAbierto}
        onCreado={refrescar}
      />
      <Dialog
        open={confirmarValores}
        onOpenChange={(next) => !actualizandoValores && setConfirmarValores(next)}
      >
        <AppModal
          title="ACT. VALORES DESCRIPCIÓN"
          size="sm"
          actions={
            <>
              <Button
                type="button"
                variant="outline"
                disabled={actualizandoValores}
                onClick={() => setConfirmarValores(false)}
              >
                Cancelar
              </Button>
              <Button
                type="button"
                disabled={actualizandoValores}
                onClick={() => void actualizarValoresDescripcion()}
              >
                {actualizandoValores ? "Actualizando…" : "Actualizar"}
              </Button>
            </>
          }
        >
          <p className="text-sm text-foreground">
            Se revisan todos los productos. Si la descripción nombra un rubro, sub-rubro, marca,
            línea, color o presentación, se guarda ese valor. Si el texto no lo nombra, el dato
            actual queda.
          </p>
        </AppModal>
      </Dialog>
      <GestionarCatalogosProductoTienda
        abierto={gestionando}
        onClose={cerrarGestion}
        esEditor={esEditor}
        onCatalogoChanged={refrescar}
      />
      <GestionarLineasMarcaModal
        open={lineasAbiertas}
        onOpenChange={setLineasAbiertas}
        esEditor={esEditor}
        onCatalogoChanged={refrescar}
      />
      <GestionarFamiliasModal
        open={familiasAbiertas}
        onOpenChange={setFamiliasAbiertas}
        esEditor={esEditor}
        onCatalogoChanged={refrescar}
      />
    </div>
  );
}
