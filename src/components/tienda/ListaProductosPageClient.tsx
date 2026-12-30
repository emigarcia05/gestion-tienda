"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { Boxes, FolderTree, ListChecks, Palette, Plus, Ruler, Tags } from "lucide-react";
import { Button } from "@/components/ui/button";
import ClassicFilteredTableLayout from "@/components/shared/ClassicFilteredTableLayout";
import PaginacionTabla from "@/components/shared/PaginacionTabla";
import FiltrosTienda from "@/components/tienda/FiltrosTienda";
import TablaTienda from "@/components/tienda/TablaTienda";
import AgregarProductoTiendaModal from "@/components/tienda/AgregarProductoTiendaModal";
import EdicionMasivaListaProductosModal from "@/components/tienda/EdicionMasivaListaProductosModal";
import GestionarFamiliasModal from "@/components/tienda/GestionarFamiliasModal";
import GestionarCatalogosProductoTienda, {
  type CatalogoProductoTienda,
} from "@/components/tienda/GestionarCatalogosProductoTienda";
import type { ItemTiendaParaTabla } from "@/actions/tienda";
import { GP_ROUTES } from "@/lib/gestionProductosRoutes";
import { PAGE_SIZE } from "@/lib/pagination";
import { PERMISOS, puede, type Rol } from "@/lib/permisos";
import {
  AREA_PAGE_SHELL_GRIS_CLASS,
  CONTENEDOR_TABLA_NO_SCROLL_X_MIN_H_0_FLEX_1_CLASS,
  FLEX_H_FULL_MIN_H_0_COL_GAP_05_CLASS,
  FLEX_SHRINK_0_JUSTIFY_END_PT_2_CLASS,
} from "@/lib/ui-classes";

export type FiltrosListaProductosUrl = {
  q: string;
  rubro: string;
  subRubro: string;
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
  subRubros: string[];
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
  subRubros,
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
  const [edicionMasivaAbierta, setEdicionMasivaAbierta] = useState(false);
  const [familiasAbiertas, setFamiliasAbiertas] = useState(false);
  const [gestionando, setGestionando] = useState<CatalogoProductoTienda | null>(null);
  const puedeEditarCxProd = puede(rol, PERMISOS.cxPxTienda.acceso);
  const cerrarGestion = useCallback(() => setGestionando(null), []);

  const refrescar = () => router.refresh();

  const actions = (
    <>
      {esEditor ? (
        <Button type="button" size="sm" onClick={() => setAgregarAbierto(true)}>
          <Plus className="h-4 w-4" aria-hidden />
          Nuevo Item
        </Button>
      ) : null}
      <Button type="button" size="sm" variant="outline" onClick={() => setGestionando("rubros")}>
        <FolderTree className="h-4 w-4" aria-hidden />
        Gestionar Rubros & Subrubros
      </Button>
      <Button type="button" size="sm" variant="outline" onClick={() => setGestionando("marcas")}>
        <Tags className="h-4 w-4" aria-hidden />
        Gestionar Marcas & Lineas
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
      {esEditor ? (
        <Button type="button" size="sm" variant="outline" onClick={() => setEdicionMasivaAbierta(true)}>
          <ListChecks className="h-4 w-4" aria-hidden />
          Edicion Masiva
        </Button>
      ) : null}
    </>
  );

  return (
    <div className={AREA_PAGE_SHELL_GRIS_CLASS}>
      <ClassicFilteredTableLayout
        title="Lista Productos"
        actions={actions}
        filters={
          <FiltrosTienda
            marcas={marcas}
            rubros={rubros}
            subRubros={subRubros}
            lineas={lineas}
            colores={colores}
            presentaciones={presentaciones}
            qActual={filtros.q}
            marcaActual={filtros.marca}
            rubroActual={filtros.rubro}
            subRubroActual={filtros.subRubro}
            lineaActual={filtros.linea}
            colorActual={filtros.color}
            presentacionActual={filtros.presentacion}
            vinculadoActual={filtros.vinculado}
          />
        }
      >
        <div className={FLEX_H_FULL_MIN_H_0_COL_GAP_05_CLASS}>
          <div className={CONTENEDOR_TABLA_NO_SCROLL_X_MIN_H_0_FLEX_1_CLASS}>
            <TablaTienda items={items} rol={rol} puedeEditarCxProd={puedeEditarCxProd} esEditor={esEditor} />
          </div>
          {totalPaginas > 1 ? (
            <div className={FLEX_SHRINK_0_JUSTIFY_END_PT_2_CLASS}>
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
      <EdicionMasivaListaProductosModal
        open={edicionMasivaAbierta}
        onOpenChange={setEdicionMasivaAbierta}
        filtros={filtros}
        total={total}
        onGuardado={refrescar}
      />
      <GestionarCatalogosProductoTienda
        abierto={gestionando}
        onClose={cerrarGestion}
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
