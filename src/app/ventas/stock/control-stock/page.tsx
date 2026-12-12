import { redirect } from "next/navigation";
import { GP_ROUTES } from "@/lib/gestionProductosRoutes";
import { getRol } from "@/lib/sesion";
import { PERMISOS, puede } from "@/lib/permisos";
import { getControlStock, type Sucursal } from "@/actions/stock";
import StockPageWithActions from "@/components/stock/StockPageWithActions";
import { getProveedoresMercaderia } from "@/actions/proveedores";

export const dynamic = "force-dynamic";

interface Props {
  searchParams: Promise<{
    sucursal?: string;
    q?: string;
    rubro?: string;
    subRubro?: string;
    marca?: string;
    linea?: string;
    color?: string;
    soloNegativo?: string;
    pagina?: string;
  }>;
}

export default async function StockPage({ searchParams }: Props) {
  const rol = await getRol();
  if (!puede(rol, PERMISOS.stock.acceso)) redirect(GP_ROUTES.analisisPrecios.listaProveedores.listaPrecios);
  const esEditor = rol === "editor";

  const {
    sucursal,
    q = "",
    rubro = "",
    subRubro = "",
    marca = "",
    linea = "",
    color = "",
    soloNegativo = "",
    pagina = "1",
  } = await searchParams;

  const sucursalValida: Sucursal | null =
    sucursal === "guaymallen" || sucursal === "maipu" ? sucursal : null;

  const soloNegativoBool = soloNegativo === "true";

  const paginaNum = Math.max(1, parseInt(pagina, 10) || 1);
  const data = sucursalValida
    ? await getControlStock(sucursalValida, {
        q,
        rubro,
        subRubro,
        marca,
        linea,
        color,
        soloNegativo: soloNegativoBool,
        pagina: paginaNum,
      })
    : {
        items: [],
        total: 0,
        totalPaginas: 0,
        rubros: [],
        subRubros: [],
        marcas: [],
        lineas: [],
        colores: [],
      };
  const proveedores = esEditor ? await getProveedoresMercaderia() : [];

  return (
    <StockPageWithActions
      data={data}
      esEditor={esEditor}
      proveedores={proveedores}
      sucursalValida={sucursalValida}
      q={q}
      rubro={rubro}
      subRubro={subRubro}
      marca={marca}
      linea={linea}
      color={color}
      soloNegativo={soloNegativoBool}
      paginaNum={paginaNum}
      paramsPagina={{
        sucursal: sucursalValida ?? "",
        q,
        rubro,
        subRubro,
        marca,
        linea,
        color,
        soloNegativo,
      }}
    />
  );
}
